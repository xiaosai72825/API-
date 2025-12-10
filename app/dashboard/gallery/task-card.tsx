'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertCircle, Film, Image as ImageIcon, Download, Maximize2, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { retryTask, deleteTask } from '@/app/dashboard/actions'
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
} from "@/components/ui/dialog"
import { VisuallyHidden } from "@radix-ui/react-visually-hidden"

interface Task {
  id: string
  type: string
  status: string
  prompt: string
  result_url: string | null
  created_at: string
  upstream_result_json?: any
}

export function TaskCard({ task: initialTask }: { task: Task }) {
  const [task, setTask] = useState(initialTask)
  const isPending = task.status === 'pending' || task.status === 'processing'
  const isFailed = task.status === 'failed'
  const isCompleted = task.status === 'completed'
  const [isActionLoading, setIsActionLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [progress, setProgress] = useState(0)
  const pollTimerRef = useRef<NodeJS.Timeout | null>(null)

  // Polling effect
  useEffect(() => {
    if (!isPending) return

    // Fake progress logic
    setProgress(0)
    const duration = task.type === 'image-to-video' ? 60000 : 15000 // 60s for video, 15s for image
    const intervalTime = 200
    const step = 100 / (duration / intervalTime)
    
    const progressTimer = setInterval(() => {
      setProgress((prev: number) => {
        if (prev >= 95) return prev // cap at 95% until actually done
        return prev + step
      })
    }, intervalTime)

    const poll = async () => {
      try {
        const res = await fetch(`/api/tasks/status?id=${task.id}`)
        if (!res.ok) return
        const data = await res.json()
        
        // Only update if status changed
        if (data.status !== task.status || data.result_url !== task.result_url) {
          setTask(prev => ({ ...prev, ...data }))
        }

        if (data.status === 'completed' || data.status === 'failed') {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current)
          clearInterval(progressTimer)
          if (data.status === 'completed') setProgress(100)
        }
      } catch (e) {
        console.error('Poll failed', e)
      }
    }

    // Poll every 3 seconds
    pollTimerRef.current = setInterval(poll, 3000)

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current)
      clearInterval(progressTimer)
    }
  }, [task.id, isPending, task.status, task.result_url, task.type])

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(task.prompt)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy', err)
    }
  }

  const handleRetry = async (formData: FormData) => {
    if (isActionLoading) return
    setIsActionLoading(true)
    // Add client-side debounce by preventing multi-click
    // The actual form submission is handled by server action,
    // but the state update here prevents rapid-fire clicks locally
    try {
      await retryTask(formData)
    } finally {
      // Keep disabled for a moment to prevent accidental double-tap
      setTimeout(() => setIsActionLoading(false), 2000)
    }
  }

  const handleDelete = async (formData: FormData) => {
    if (isActionLoading) return
    setIsActionLoading(true)
    try {
      await deleteTask(formData)
    } finally {
      setIsActionLoading(false)
    }
  }

  return (
    <Card className="overflow-hidden group hover:border-primary/50 transition-colors">
      <div className="aspect-video relative bg-muted flex items-center justify-center">
        {isPending && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/95 backdrop-blur-sm z-10 px-6 text-center">
            <Skeleton className="h-12 w-12 rounded-full mb-4 bg-primary/20 animate-spin" />
            <p className="text-sm font-medium text-foreground mb-2">
              {progress < 30 ? 'Starting...' : progress < 70 ? 'Generating...' : 'Finalizing...'}
            </p>
            <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-200 ease-out" 
                style={{ width: `${Math.min(progress, 98)}%` }} 
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">{Math.floor(progress)}%</p>
          </div>
        )}

        {isFailed && (
          <div className="flex flex-col items-center text-destructive p-4 text-center">
            <AlertCircle className="w-8 h-8 mb-2" />
            <span className="text-sm font-medium">Generation Failed</span>
            {task.upstream_result_json?.error && (
               <span className="text-xs mt-1 opacity-80 break-all max-h-[60px] overflow-y-auto">
                 {typeof task.upstream_result_json.error === 'string' 
                   ? task.upstream_result_json.error 
                   : JSON.stringify(task.upstream_result_json.error)}
               </span>
            )}
          </div>
        )}

        {isCompleted && task.result_url && (
          task.type === 'text-to-image' ? (
            <Dialog>
              <DialogTrigger asChild>
                <div className="relative w-full h-full cursor-zoom-in group/image">
                  <Image 
                    src={task.result_url} 
                    alt={task.prompt} 
                    fill 
                    className="object-cover transition-transform duration-300 group-hover/image:scale-105"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover/image:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover/image:opacity-100">
                    <Maximize2 className="text-white drop-shadow-md w-8 h-8" />
                  </div>
                </div>
              </DialogTrigger>
              <DialogContent className="max-w-5xl w-full h-[80vh] flex flex-col p-0 border-none bg-transparent shadow-none items-center justify-center">
                 <DialogTitle className="sr-only">Image Preview</DialogTitle>
                 <div className="relative w-full h-full flex items-center justify-center">
                   {/* eslint-disable-next-line @next/next/no-img-element */}
                   <img 
                     src={task.result_url} 
                     alt={task.prompt}
                     className="max-w-full max-h-full object-contain rounded-md shadow-2xl"
                   />
                 </div>
                 <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                    <Button variant="secondary" size="sm" asChild className="opacity-90 hover:opacity-100 shadow-lg backdrop-blur-md bg-background/80">
                      <a href={task.result_url} download target="_blank" rel="noreferrer">
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </a>
                    </Button>
                 </div>
              </DialogContent>
            </Dialog>
          ) : (
            <Dialog>
               <DialogTrigger asChild>
                <div className="relative w-full cursor-pointer group/video bg-black/80 rounded-md overflow-hidden">
                  <video 
                    src={task.result_url} 
                    className="w-full h-40 object-contain"
                    muted
                    loop
                    onMouseOver={e => e.currentTarget.play()}
                    onMouseOut={e => e.currentTarget.pause()}
                  />
                  <div className="absolute inset-0 bg-black/40 group-hover/video:bg-black/50 transition-colors flex items-center justify-center opacity-100 group-hover/video:opacity-100">
                    <span className="text-xs text-white/80 bg-black/50 px-2 py-1 rounded-full border border-white/10">点击放大预览</span>
                  </div>
                </div>
               </DialogTrigger>
               <DialogContent className="w-[92vw] max-w-3xl p-0 border-none bg-black/95 text-white overflow-hidden shadow-2xl rounded-xl">
                  <DialogTitle className="sr-only">Video Preview</DialogTitle>
                  <div className="relative w-full flex flex-col items-center justify-center bg-zinc-950">
                     <div className="w-full bg-black">
                       <video 
                          src={task.result_url} 
                          controls 
                          autoPlay
                          className="w-full max-h-[70vh] mx-auto object-contain"
                        />
                     </div>
                      <div className="w-full p-4 bg-zinc-900/50 backdrop-blur flex gap-4 items-center justify-between border-t border-white/10">
                        <span className="text-sm text-zinc-300 line-clamp-1 flex-1" title={task.prompt}>{task.prompt}</span>
                        <Button variant="secondary" size="sm" asChild className="shrink-0">
                          <a href={task.result_url} download target="_blank" rel="noreferrer">
                            <Download className="w-4 h-4 mr-2" />
                            Download
                          </a>
                        </Button>
                      </div>
                  </div>
               </DialogContent>
            </Dialog>
          )
        )}
        
        {!isCompleted && !isFailed && !isPending && (
            // Fallback for unknown state or missing URL
            <div className="flex flex-col items-center text-muted-foreground">
             {task.type === 'text-to-image' ? <ImageIcon className="w-8 h-8"/> : <Film className="w-8 h-8"/>}
            </div>
        )}
      </div>
      
      <CardFooter className="p-3">
        <div className="w-full space-y-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm text-muted-foreground line-clamp-2 flex-1" title={task.prompt}>
              {task.prompt}
            </p>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-6 w-6 shrink-0" 
              onClick={handleCopyPrompt}
              title="Copy Prompt"
            >
              {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
            </Button>
          </div>

          {isFailed && (
            <div className="flex gap-2">
              <form action={handleRetry} className="w-full">
                <input type="hidden" name="taskId" value={task.id} />
                <Button type="submit" size="sm" className="w-full" variant="secondary" disabled={isActionLoading}>
                  {isActionLoading ? '...' : '重试'}
                </Button>
              </form>
              <form action={handleDelete} className="w-full">
                <input type="hidden" name="taskId" value={task.id} />
                <Button type="submit" size="sm" variant="destructive" className="w-full" disabled={isActionLoading}>
                  删除
                </Button>
              </form>
            </div>
          )}
        </div>
      </CardFooter>
    </Card>
  )
}

