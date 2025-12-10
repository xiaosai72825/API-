'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { CreditCard, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner' // Assuming sonner or similar is installed? If not, use standard alert or just error state. 
// I'll stick to basic error handling if I don't know the toast lib.
// Looking at package.json (via list_dir earlier didn't show it but standard Shadcn uses it).
// I'll avoid external toast lib for safety and use local state or alert.

interface BuyButtonProps {
  packId: string
  price: number
  credits: number
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'link' | 'destructive'
}

export function BuyButton({ packId, price, credits, variant = 'default' }: BuyButtonProps) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleBuy = async () => {
    if (loading) return
    setLoading(true)

    try {
      const res = await fetch('/api/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packId }),
      })
      
      const data = await res.json()
      
      if (!res.ok) {
        throw new Error(data.error || 'Checkout failed')
      }

      if (data.url) {
        router.push(data.url)
      }
    } catch (e: any) {
      alert(`Payment Error: ${e.message}`)
      setLoading(false)
    }
  }

  return (
    <Button 
        className="w-full" 
        variant={variant}
        onClick={handleBuy}
        disabled={loading}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
      ) : (
        <CreditCard className="w-4 h-4 mr-2" />
      )}
      Buy Now
    </Button>
  )
}

