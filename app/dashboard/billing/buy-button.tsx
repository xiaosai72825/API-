'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { CreditCard, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
// import { toast } from 'sonner' // Removed to fix build error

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
