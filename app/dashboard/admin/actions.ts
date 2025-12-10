'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

// Helper to check admin
async function checkAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: config } = await supabase.from('app_config').select('value').eq('key', 'ADMIN_EMAILS').single()
  const adminEmails = config?.value || ''
  const list = adminEmails.split(',').map((e: string) => e.trim().toLowerCase())
  
  if (!list.includes(user.email?.toLowerCase() || '')) {
     throw new Error('Unauthorized')
  }
  return supabase
}

export async function updateConfig(formData: FormData) {
  const supabase = await checkAdmin()
  
  const entries = Array.from(formData.entries())
  const updates: Record<string, string> = {}

  // Parse form data
  for (const [key, value] of entries) {
     // Skip system fields if any
     if (typeof value === 'string') {
        // We need to map form fields back to config keys
        // Logic from original page:
        // f1_appId -> FEATURE_1_APP_ID
        // ...
        // This is a bit tedious to map 1:1, let's just do direct mapping for known keys
        // Or we can just iterate.
        if (key === 'adminEmails') updates['ADMIN_EMAILS'] = value
        if (key === 'global_api_key') updates['GLOBAL_API_KEY'] = value
        
        if (key.startsWith('f1_')) updates['FEATURE_1_' + key.substring(3).toUpperCase()] = value
        if (key.startsWith('f2_')) updates['FEATURE_2_' + key.substring(3).toUpperCase()] = value
        if (key.startsWith('f3_')) updates['FEATURE_3_' + key.substring(3).toUpperCase()] = value
     }
  }

  // Batch update
  for (const [k, v] of Object.entries(updates)) {
     if (v !== undefined) {
         await supabase.from('app_config').upsert({ key: k, value: v }, { onConflict: 'key' })
     }
  }

  revalidatePath('/dashboard/admin')
}

export async function getAdminData() {
  const supabase = await checkAdmin()
  
  // Use RPCs to bypass RLS
  const { data: users } = await supabase.rpc('get_all_profiles')
  const { data: transactions } = await supabase.rpc('get_all_transactions')

  return { 
    users: users || [], 
    transactions: transactions || [] 
  }
}

export async function updateUserCredits(formData: FormData) {
  const supabase = await checkAdmin()
  
  const userId = formData.get('userId') as string
  const credits = Number(formData.get('credits'))
  
  if (!userId || isNaN(credits)) return { error: 'Invalid data' }

  const { error } = await supabase.rpc('admin_update_credits', {
    target_user_id: userId,
    new_credits: credits
  })
  
  if (error) return { error: error.message }
  revalidatePath('/dashboard/admin')
  return { success: true }
}
