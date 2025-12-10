import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { 
  LayoutDashboard, 
  Image as ImageIcon, 
  CreditCard, 
  LogOut, 
  GalleryVerticalEnd,
  Settings
} from 'lucide-react'
import { signOut } from './actions'
import { DevProcessButton } from './dev-process-button'
import { TaskRunner } from './task-runner'

import { CreditsDisplay } from './credits-display'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  // fetch config for admin emails
  const { data: config } = await supabase.from('app_config').select('*')
  const adminEmails =
    config?.find((c) => c.key === 'ADMIN_EMAILS')?.value || 'fb07282535@gmail.com'
  const adminList = adminEmails.split(',').map((e: string) => e.trim()).filter(Boolean)
  const isAdmin = adminList.includes(user.email || '')

  const { data: profile } = await supabase
    .from('profiles')
    .select('credits')
    .eq('id', user.id)
    .single()

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-card flex flex-col">
        <div className="p-6 border-b">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <LayoutDashboard className="w-6 h-6" />
            AI Studio
          </h1>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <Link href="/dashboard/create">
            <Button variant="ghost" className="w-full justify-start gap-2">
            <ImageIcon className="w-4 h-4" />
              Create
            </Button>
          </Link>
          <Link href="/dashboard/gallery">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <GalleryVerticalEnd className="w-4 h-4" />
              Gallery
            </Button>
          </Link>
          <Link href="/dashboard/billing">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <CreditCard className="w-4 h-4" />
              Billing
            </Button>
          </Link>

          {/* Admin Link - Only visible to admin */}
          {isAdmin && (
            <Link href="/dashboard/admin">
              <Button variant="ghost" className="w-full justify-start gap-2 text-red-500 hover:text-red-600 hover:bg-red-50">
                <Settings className="w-4 h-4" />
                Admin Config
              </Button>
            </Link>
          )}
        </nav>

        <div className="p-4 border-t space-y-4">
          <CreditsDisplay initialCredits={profile?.credits ?? 0} userId={user.id} />
          
          <form action={signOut}>
            <Button variant="outline" className="w-full justify-start gap-2" type="submit">
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </form>

          {/* Auto Runner for Development/Demo */}
          <TaskRunner />
          
          <DevProcessButton />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-8">
        {children}
      </main>
    </div>
  )
}
