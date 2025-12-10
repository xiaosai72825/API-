import { createClient } from '@/lib/supabase/server'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Clock, CheckCircle2, XCircle } from 'lucide-react'

export async function BillingHistory() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // Fetch user transactions
  const { data: transactions } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10)

  if (!transactions || transactions.length === 0) {
    return null
  }

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle className="text-xl">Transaction History</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Credits</TableHead>
              <TableHead className="text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="text-muted-foreground text-sm">
                  {new Date(t.created_at).toLocaleDateString()}
                </TableCell>
                <TableCell>{t.description || 'Credits Purchase'}</TableCell>
                <TableCell>${t.amount}</TableCell>
                <TableCell>+{t.credits}</TableCell>
                <TableCell className="text-right flex justify-end">
                   {t.status === 'completed' && (
                     <span className="flex items-center text-green-600 text-xs bg-green-100 px-2 py-1 rounded-full">
                       <CheckCircle2 className="w-3 h-3 mr-1" /> Success
                     </span>
                   )}
                   {t.status === 'pending' && (
                     <span className="flex items-center text-yellow-600 text-xs bg-yellow-100 px-2 py-1 rounded-full">
                       <Clock className="w-3 h-3 mr-1" /> Pending
                     </span>
                   )}
                   {t.status === 'failed' && (
                     <span className="flex items-center text-red-600 text-xs bg-red-100 px-2 py-1 rounded-full">
                       <XCircle className="w-3 h-3 mr-1" /> Failed
                     </span>
                   )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

