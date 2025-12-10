'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

// 辅助函数：打印具体的错误信息
function logError(action: string, error: any) {
  console.error(`[Auth Error - ${action}]:`, error?.message || error)
}

export async function login(formData: FormData) {
  const supabase = await createClient()

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  // 1. 尝试登录
  const { error } = await supabase.auth.signInWithPassword(data)

  if (error) {
    logError('Login', error)
    // 抛出具体错误供前端捕获，而不是 redirect，因为 redirect 在 try-catch 中会被捕获为错误
    throw new Error(error.message)
  }

  // 2. 登录成功，刷新缓存并跳转
  revalidatePath('/', 'layout')
  redirect('/dashboard/create')
}

export async function signup(formData: FormData) {
  const supabase = await createClient()

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  // 1. 尝试注册
  // 注意：options.emailRedirectTo 对于本地开发很重要
  const { error } = await supabase.auth.signUp({
    ...data,
    options: {
      emailRedirectTo: 'http://localhost:3000/auth/callback',
    }
  })

  if (error) {
    logError('Signup', error)
    throw new Error(error.message)
  }

  // 2. 注册成功
  revalidatePath('/', 'layout')
  redirect('/dashboard/create')
}
