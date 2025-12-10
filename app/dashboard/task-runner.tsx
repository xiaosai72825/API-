'use client'

import { useEffect, useState } from 'react'
import { Zap, ZapOff } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function TaskRunner() {
  const [isRunning, setIsRunning] = useState(true)
  const [lastRun, setLastRun] = useState<string>('')
  const [stats, setStats] = useState<string>('Idle')

  useEffect(() => {
    if (!isRunning) return

    const interval = setInterval(async () => {
      try {
        setStats('Running...')
        const res = await fetch('/api/cron/process-tasks', { cache: 'no-store' })
        const data = await res.json()
        setLastRun(new Date().toLocaleTimeString())
        if (data.message === 'No tasks to process') {
          setStats('Idle')
        } else {
          setStats(data.message || 'Processed')
        }
      } catch (e) {
        console.error('Auto-runner error', e)
        setStats('Error')
      }
    }, 10000) // Run every 10 seconds to strictly avoid race conditions and save resources

    return () => clearInterval(interval)
  }, [isRunning])

  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-muted/50 rounded-lg border text-xs">
      <Button
        variant="ghost"
        size="icon"
        className={`h-6 w-6 ${isRunning ? 'text-green-500 animate-pulse' : 'text-muted-foreground'}`}
        onClick={() => setIsRunning(!isRunning)}
        title={isRunning ? 'Auto-processing active' : 'Auto-processing paused'}
      >
        {isRunning ? <Zap className="h-4 w-4" /> : <ZapOff className="h-4 w-4" />}
      </Button>
      
      <div className="flex flex-col">
        <span className="font-semibold text-muted-foreground">Task Engine</span>
        <span className="text-[10px] opacity-70">
          {isRunning ? stats : 'Paused'} 
          {lastRun && <span className="ml-1 text-[9px] text-muted-foreground/50">({lastRun})</span>}
        </span>
      </div>
    </div>
  )
}
