'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Coins } from 'lucide-react'

export function CreditsDisplay({ initialCredits, userId }: { initialCredits: number, userId: string }) {
  const [credits, setCredits] = useState(initialCredits)
  const supabase = createClient()

  useEffect(() => {
    // Sync initial prop if it changes (e.g. server re-render)
    setCredits(initialCredits)
  }, [initialCredits])

  useEffect(() => {
    if (!userId) return

    const channel = supabase
      .channel('realtime-credits')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${userId}`,
        },
        (payload) => {
          const newCredits = (payload.new as any).credits
          if (typeof newCredits === 'number') {
            setCredits(newCredits)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, userId])

  return (
    <div className="bg-muted p-3 rounded-lg flex flex-col gap-1">
      <p className="text-sm font-medium flex items-center gap-2">
        <Coins className="w-4 h-4 text-yellow-500" />
        Credits Balance
      </p>
      <p className="text-2xl font-bold text-primary animate-in fade-in slide-in-from-bottom-2 duration-300 key-{credits}">
        {credits}
      </p>
    </div>
  )
}

