'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export async function createTask(formData: FormData) {
  const supabase = await createClient()
  
  const prompt = formData.get('prompt') as string
  const type = formData.get('type') as string
  const tti_aspect_ratio = formData.get('tti_aspect_ratio') as string | null
  const itv_aspect_ratio = formData.get('itv_aspect_ratio') as string | null
  const itv_duration = formData.get('itv_duration') as string | null
  const itv_images_raw = formData.get('itv_images') as string | null
  let cost = 2 // default cost

  if (!prompt || !type) {
    return { error: 'Missing required fields' }
  }

  // Get current user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // check admin list to skip credits
  const { data: adminCfg } = await supabase.from('app_config').select('value').eq('key', 'ADMIN_EMAILS')
  const adminEmails = adminCfg?.[0]?.value
    ? adminCfg[0].value.split(',').map((e: string) => e.trim()).filter(Boolean)
    : []
  const isAdmin = adminEmails.includes(user.email || '')
  if (isAdmin) {
    cost = 0
  }

  // Check credits (skip for admin)
  let profile
  if (!isAdmin) {
    const { data: prof } = await supabase
      .from('profiles')
      .select('credits')
      .eq('id', user.id)
      .single()
    profile = prof
    if (!profile || profile.credits < cost) {
      return { error: 'Insufficient credits' }
    }
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ credits: profile.credits - cost })
      .eq('id', user.id)
    if (updateError) return { error: 'Failed to update credits' }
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
    if (itv_images_raw) {
      insertData.itv_images = [itv_images_raw]
    }
  }

  // Create task
  const { data: insertRes, error: insertError } = await supabase
    .from('tasks')
    .insert(insertData)
    .select('id')
    .single()

  if (insertError) {
    // Rollback credits (basic implementation)
    if (!isAdmin && profile) {
      await supabase
        .from('profiles')
        .update({ credits: profile.credits })
        .eq('id', user.id)
    }
    return { error: 'Failed to create task' }
  }

  return { taskId: insertRes?.id }
}

export async function retryTask(formData: FormData) {
  const taskId = formData.get('taskId') as string
  if (!taskId) return { error: 'Missing task id' }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  // Load original task
  const { data: task, error: taskError } = await supabase
    .from('tasks')
    .select('*')
    .eq('id', taskId)
    .eq('user_id', user.id)
    .single()

  if (taskError || !task) return { error: 'Task not found' }
  if (task.status !== 'failed') return { error: 'Only failed tasks can be retried' }

  // Reuse original cost, but不二次扣费（已扣过）
  const insertData: any = {
    user_id: user.id,
    type: task.type,
    prompt: task.prompt,
    cost: task.cost ?? 2,
    status: 'pending',
    tti_aspect_ratio: task.tti_aspect_ratio ?? null,
    itv_aspect_ratio: task.itv_aspect_ratio ?? null,
    itv_duration: task.itv_duration ?? null,
    itv_images: task.itv_images ?? null,
  }

  const { data: insertRes, error: insertError } = await supabase
    .from('tasks')
    .insert(insertData)
    .select('id')
    .single()

  if (insertError) return { error: insertError.message }

  revalidatePath('/dashboard/gallery')
  revalidatePath('/dashboard/create')
  return { taskId: insertRes?.id }
}

export async function deleteTask(formData: FormData) {
  const taskId = formData.get('taskId') as string
  if (!taskId) return { error: 'Missing task id' }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)
    .eq('user_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/dashboard/gallery')
  revalidatePath('/dashboard/create')
  return { success: true }
}

