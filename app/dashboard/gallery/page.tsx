import { createClient } from '@/lib/supabase/server'
import { TaskCard } from './task-card'
import { RefreshButton } from './refresh-button'
import { redirect } from 'next/navigation'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const supabase = await createClient()
  const resolvedSearchParams = await searchParams
  const page = Number(resolvedSearchParams.page) || 1
  const pageSize = 12
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Get total count first (optional for simple MVP but good for UX)
  // We can just fetch count and data together if needed, but count is separate query usually
  const { count } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
  
  const totalPages = count ? Math.ceil(count / pageSize) : 1

  const { data: tasks, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) {
    console.error('Error fetching tasks:', error)
    return <div>Error loading gallery.</div>
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">My Creations</h1>
        <RefreshButton />
      </div>

      {tasks && tasks.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
          
          {/* Pagination Controls */}
          <div className="flex justify-center items-center gap-4 mt-12">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              asChild={page > 1}
            >
              {page > 1 ? (
                <Link href={`/dashboard/gallery?page=${page - 1}`}>
                  <ChevronLeft className="w-4 h-4 mr-2" /> Previous
                </Link>
              ) : (
                <span className="flex items-center"><ChevronLeft className="w-4 h-4 mr-2" /> Previous</span>
              )}
            </Button>
            
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              asChild={page < totalPages}
            >
               {page < totalPages ? (
                <Link href={`/dashboard/gallery?page=${page + 1}`}>
                  Next <ChevronRight className="w-4 h-4 ml-2" />
                </Link>
              ) : (
                <span className="flex items-center">Next <ChevronRight className="w-4 h-4 ml-2" /></span>
              )}
            </Button>
          </div>
        </>
      ) : (
        <div className="text-center py-20 border-2 border-dashed rounded-xl bg-muted/30">
          <h3 className="text-xl font-semibold mb-2">No creations yet</h3>
          <p className="text-muted-foreground mb-6">
            Start creating your first masterpiece in the studio.
          </p>
          <a 
            href="/dashboard/create" 
            className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
          >
            Create New
          </a>
        </div>
      )}
    </div>
  )
}

