'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { finalizeTransaction } from '../actions'
import { Loader2, CheckCircle2, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'

function SuccessContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const transactionId = searchParams.get('transaction_id')
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!transactionId) {
      setStatus('error')
      setMessage('Missing transaction ID')
      return
    }

    // Prevent double-calling in Strict Mode by checking a ref if needed, 
    // but useEffect dependency array is robust enough here for MVP.
    let mounted = true

    async function process() {
      try {
        const res = await finalizeTransaction(transactionId!)
        if (!mounted) return

        if (res.success) {
          setStatus('success')
          // Auto redirect after 3s
          setTimeout(() => {
            if (mounted) router.push('/dashboard/billing')
          }, 3000)
        } else {
          setStatus('error')
          setMessage(res.error || 'Payment verification failed')
        }
      } catch (e) {
        if (mounted) {
          setStatus('error')
          setMessage('An unexpected error occurred')
        }
      }
    }

    process()

    return () => { mounted = false }
  }, [transactionId, router])

  return (
    <div className="max-w-md w-full bg-card p-8 rounded-xl shadow-lg border text-center space-y-6">
      {status === 'processing' && (
        <>
          <Loader2 className="w-16 h-16 text-primary animate-spin mx-auto" />
          <h2 className="text-2xl font-bold">Processing Payment...</h2>
          <p className="text-muted-foreground">Please wait while we confirm your transaction.</p>
        </>
      )}

      {status === 'success' && (
        <>
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-green-600">Payment Successful!</h2>
          <p className="text-muted-foreground">Credits have been added to your account.</p>
          <p className="text-sm text-muted-foreground">Redirecting back to dashboard...</p>
          <Button onClick={() => router.push('/dashboard/billing')} className="mt-4">
            Return to Dashboard
          </Button>
        </>
      )}

      {status === 'error' && (
        <>
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircle className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-red-600">Payment Failed</h2>
          <p className="text-muted-foreground">{message}</p>
          <Button variant="outline" onClick={() => router.push('/dashboard/billing')} className="mt-4">
            Return to Billing
          </Button>
        </>
      )}
    </div>
  )
}

export default function SuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Suspense fallback={<div>Loading...</div>}>
            <SuccessContent />
        </Suspense>
    </div>
  )
}
