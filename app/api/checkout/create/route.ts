import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      console.error('Auth Error:', authError)
      return NextResponse.json({ error: 'Unauthorized: ' + (authError?.message || 'No user') }, { status: 401 })
    }

    const body = await req.json()
    const { packId } = body
    
    const packs: Record<string, { amount: number, credits: number }> = {
      'starter': { amount: 10, credits: 50 },
      'pro': { amount: 20, credits: 110 },
      'enterprise': { amount: 50, credits: 300 }
    }

    const pack = packs[packId]
    if (!pack) {
      return NextResponse.json({ error: 'Invalid pack' }, { status: 400 })
    }

    // DEBUG: Print what we are trying to insert
    const insertPayload = {
        user_id: user.id,
        amount: pack.amount,
        credits: pack.credits,
        status: 'pending',
        provider: 'simulation',
        description: `Purchase ${packId} pack`
    }
    console.log('Attempting insert:', insertPayload)

    const { data: transaction, error } = await supabase
      .from('transactions')
      .insert(insertPayload)
      .select('id')
      .single()

    if (error) {
      // Return specific DB error to frontend for debugging
      console.error('Transaction creation failed:', error)
      return NextResponse.json({ error: 'DB Error: ' + error.message + ' (Code: ' + error.code + ')' }, { status: 500 })
    }

    const successUrl = `/checkout/success?transaction_id=${transaction.id}`
    return NextResponse.json({ url: successUrl })
  } catch (e: any) {
    console.error('Checkout error:', e)
    return NextResponse.json({ error: e.message || 'Internal Error' }, { status: 500 })
  }
}
