'use client'

import { Button } from "@/components/ui/button"
import { Play } from "lucide-react"
import { useState } from "react"
import { useRouter } from "next/navigation"

export function DevProcessButton() {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleProcess = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/cron/process-tasks')
      const data = await res.json()
      console.log('Process result:', data)
      router.refresh()
    } catch (error) {
      console.error('Failed to process:', error)
    } finally {
      setLoading(false)
    }
  }

  // Only show in development
  if (process.env.NODE_ENV !== 'development') return null

  return (
    <Button 
      variant="destructive" 
      size="sm" 
      onClick={handleProcess} 
      disabled={loading}
      className="w-full justify-start gap-2 mt-4"
    >
      <Play className="w-4 h-4" />
      {loading ? 'Processing...' : 'Process Pending (Dev)'}
    </Button>
  )
}

