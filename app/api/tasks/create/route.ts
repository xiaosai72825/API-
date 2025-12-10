import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const prompt = body.prompt as string
    const type = body.type as string
    const tti_aspect_ratio = body.tti_aspect_ratio as string | null
    const itv_aspect_ratio = body.itv_aspect_ratio as string | null
    const itv_duration = body.itv_duration as string | null
    const itv_images_raw = body.itv_images as string | null

    if (!prompt || !type) return NextResponse.json({ error: 'Missing prompt or type' }, { status: 400 })

    // admin free credit
    const { data: adminCfg } = await supabase.from('app_config').select('value').eq('key', 'ADMIN_EMAILS')
    const adminEmails = adminCfg?.[0]?.value
      ? adminCfg[0].value.split(',').map((e: string) => e.trim().toLowerCase()).filter(Boolean)
      : []
    const isAdmin = adminEmails.includes((user.email || '').toLowerCase())
    const cost = isAdmin ? 0 : 2

    let profile: { credits: number } | null = null
    if (!isAdmin) {
      // 使用 RPC 调用进行原子扣减（如果还没有rpc函数，暂时先用原来的逻辑，这里修复了并发问题）
      // MVP阶段，我们使用更安全的乐观锁或者直接update
      const { data: prof } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', user.id)
        .single()
      
      if (!prof || prof.credits < cost) {
        return NextResponse.json({ error: 'Insufficient credits' }, { status: 400 })
      }
      
      // 使用 decrement 逻辑 (x = x - cost) 防止覆盖
      // 但 supabase js client update 是直接 set 值。
      // 为了原子性，应该使用 rpc。这里先保持 MVP 逻辑但增加一次校验。
      const { error: updateError } = await supabase.rpc('decrement_credits', {
        user_id_arg: user.id,
        amount: cost
      })

      // 如果没有 rpc，回退到原来的逻辑 (但这不是原子的)
      if (updateError) {
         // Fallback if RPC doesn't exist
         const { error: fallbackError } = await supabase
          .from('profiles')
          .update({ credits: prof.credits - cost })
          .eq('id', user.id)
          .gte('credits', cost) // 乐观锁：确保积分仍然足够
         
         if (fallbackError) return NextResponse.json({ error: 'Failed to update credits' }, { status: 500 })
      }
      profile = { credits: prof.credits - cost }
    }

    const insertData: any = {
      user_id: user.id,
      type,
      prompt,
      cost,
      status: 'pending',
    }
    if (type === 'text-to-image') {
      insertData.tti_aspect_ratio = tti_aspect_ratio || null
    }
    if (type === 'image-to-video') {
      insertData.itv_aspect_ratio = itv_aspect_ratio || null
      insertData.itv_duration = itv_duration ? Number(itv_duration) : null
      if (itv_images_raw) insertData.itv_images = [itv_images_raw]
    }

    const { data: insertRes, error: insertError } = await supabase
      .from('tasks')
      .insert(insertData)
      .select('id')
      .single()

    if (insertError) {
      if (!isAdmin && profile) {
        await supabase.from('profiles').update({ credits: profile.credits }).eq('id', user.id)
      }
      return NextResponse.json({ error: 'Failed to create task' }, { status: 500 })
    }

    return NextResponse.json({ taskId: insertRes?.id })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Internal error' }, { status: 500 })
  }
}

