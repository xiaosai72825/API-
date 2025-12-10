'use client'

import { useState } from 'react'
import { updateUserCredits } from './actions'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog"
import { Pencil, Loader2 } from 'lucide-react'

export function EditCreditsDialog({ user }: { user: any }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [credits, setCredits] = useState(user.credits)

  async function handleSave() {
    setLoading(true)
    const fd = new FormData()
    fd.append('userId', user.id)
    fd.append('credits', credits.toString())
    
    await updateUserCredits(fd)
    setLoading(false)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Credits</DialogTitle>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="space-y-2">
            <span className="text-sm font-medium">Email</span>
            <div className="text-sm text-muted-foreground">{user.email || 'No email'}</div>
          </div>
          <div className="space-y-2">
             <span className="text-sm font-medium">Credits</span>
             <Input 
                type="number" 
                value={credits} 
                onChange={e => setCredits(Number(e.target.value))} 
             />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
