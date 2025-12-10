import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BuyButton } from "./buy-button"
import { BillingHistory } from "./billing-history"

export default function BillingPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Billing & Credits</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Starter Pack</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-3xl font-bold">$10 <span className="text-sm font-normal text-muted-foreground">/ 50 Credits</span></div>
            <BuyButton packId="starter" price={10} credits={50} variant="outline" />
          </CardContent>
        </Card>
        
        <Card className="border-primary relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-xs px-2 py-1 rounded-bl">POPULAR</div>
          <CardHeader>
            <CardTitle>Pro Pack</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-3xl font-bold text-primary">$20 <span className="text-sm font-normal text-muted-foreground">/ 110 Credits</span></div>
            <BuyButton packId="pro" price={20} credits={110} variant="default" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Enterprise</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-3xl font-bold">$50 <span className="text-sm font-normal text-muted-foreground">/ 300 Credits</span></div>
            <BuyButton packId="enterprise" price={50} credits={300} variant="outline" />
          </CardContent>
        </Card>
      </div>
      
      <p className="mt-8 text-sm text-muted-foreground text-center mb-12">
        * Currently in <strong>Simulation Mode</strong>. No actual charge will be made.
      </p>

      {/* Transaction History Section */}
      <BillingHistory />
    </div>
  )
}
