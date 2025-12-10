'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function finalizeTransaction(transactionId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Unauthorized' }
  }

  // Use the secure RPC to complete transaction and add credits atomically
  // This bypasses RLS issues because the RPC is SECURITY DEFINER
  const { data: result, error: rpcError } = await supabase.rpc('complete_transaction', {
    transaction_id_arg: transactionId,
    user_id_arg: user.id
  })

  if (rpcError) {
    console.error('RPC Error:', rpcError)
    return { error: 'Transaction processing failed: ' + rpcError.message }
  }

  // Result is a JSON object from our RPC
  if (result?.error) {
    return { error: result.error }
  }

  if (result?.success) {
    return { success: true, credits: result.credits }
  }

  return { error: 'Unknown result state' }
}
