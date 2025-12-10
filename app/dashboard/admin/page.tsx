import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { updateConfig, getAdminData } from './actions'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EditCreditsDialog } from './edit-credits-dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export default async function AdminPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/dashboard')
  }

  // Fetch config
  const { data: config } = await supabase.from('app_config').select('*')
  const get = (k: string, fallback = '') => config?.find((c) => c.key === k)?.value || fallback

  // Verify Admin
  const adminEmails = get('ADMIN_EMAILS', '')
  const adminList = adminEmails.split(',').map((e: string) => e.trim().toLowerCase()).filter(Boolean)
  if (!adminList.includes(user.email?.toLowerCase() || '')) {
    redirect('/dashboard')
  }

  // Fetch Data for Tabs
  const { users, transactions } = await getAdminData()

  // Feature Config Variables
  const f1_appId = get('FEATURE_1_APP_ID')
  const f1_apiKey = get('FEATURE_1_API_KEY')
  const f1_submit = get('FEATURE_1_SUBMIT_URL', 'https://ai.t8star.cn/v1/images/generations')
  const f1_poll = get('FEATURE_1_POLL_URL', 'https://ai.t8star.cn/v1/images/tasks/{task_id}')
  const f1_node = get('FEATURE_1_NODE_ID', '')
  const f1_field = get('FEATURE_1_FIELD_NAME', 'prompt')
  const f1_label = get('FEATURE_1_LABEL', '文生图 (Feature1)')
  const f1_base = get('FEATURE_1_BASE_URL', 'https://ai.t8star.cn')
  const f1_model = get('FEATURE_1_MODEL', 'nano-banana')

  const f2_appId = get('FEATURE_2_APP_ID')
  const f2_apiKey = get('FEATURE_2_API_KEY')
  const f2_submit = get('FEATURE_2_SUBMIT_URL', 'https://ai.t8star.cn/v2/videos/generations')
  const f2_poll = get('FEATURE_2_POLL_URL', 'https://ai.t8star.cn/v2/videos/generations/{task_id}')
  const f2_node = get('FEATURE_2_NODE_ID', '')
  const f2_field = get('FEATURE_2_FIELD_NAME', 'images')
  const f2_label = get('FEATURE_2_LABEL', '图生视频 (Feature2)')
  const f2_base = get('FEATURE_2_BASE_URL', 'https://ai.t8star.cn')
  const f2_model = get('FEATURE_2_MODEL', 'Sora2')

  const f3_appId = get('FEATURE_3_APP_ID')
  const f3_apiKey = get('FEATURE_3_API_KEY')
  const f3_submit = get('FEATURE_3_SUBMIT_URL', 'https://ai.t8star.cn/v1/images/generations')
  const f3_poll = get('FEATURE_3_POLL_URL', 'https://ai.t8star.cn/v1/images/tasks/{task_id}')
  const f3_node = get('FEATURE_3_NODE_ID', '')
  const f3_field = get('FEATURE_3_FIELD_NAME', 'prompt')
  const f3_label = get('FEATURE_3_LABEL', '产品图/其他 (Feature3)')
  const f3_base = get('FEATURE_3_BASE_URL', 'https://ai.t8star.cn')
  const f3_model = get('FEATURE_3_MODEL', 'Gemini3')

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
         <h1 className="text-3xl font-bold">Admin Dashboard</h1>
         <div className="text-sm text-muted-foreground">Logged in as {user.email}</div>
      </div>

      <Tabs defaultValue="users" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="users">User Management</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="config">System Config</TabsTrigger>
        </TabsList>
        
        {/* USERS TAB */}
        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Users ({users.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>User ID</TableHead>
                    <TableHead>Credits</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u: any) => (
                    <TableRow key={u.id}>
                      <TableCell>{u.email || 'N/A'}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{u.id}</TableCell>
                      <TableCell className="font-bold">{u.credits}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(u.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <EditCreditsDialog user={u} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TRANSACTIONS TAB */}
        <TabsContent value="transactions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Transactions ({transactions.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Credits</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((t: any) => (
                    <TableRow key={t.id}>
                      <TableCell className="text-xs">
                        {new Date(t.created_at).toLocaleString()}
                      </TableCell>
                      <TableCell>{t.user_email || t.user_id}</TableCell>
                      <TableCell>${t.amount}</TableCell>
                      <TableCell>{t.credits}</TableCell>
                      <TableCell>
                         <span className={`px-2 py-1 rounded-full text-xs ${
                            t.status === 'completed' ? 'bg-green-100 text-green-700' :
                            t.status === 'failed' ? 'bg-red-100 text-red-700' :
                            'bg-yellow-100 text-yellow-700'
                         }`}>
                           {t.status}
                         </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* CONFIG TAB */}
        <TabsContent value="config">
          <form id="config-form" action={updateConfig} className="space-y-6">
            <Card>
                <CardHeader>
                <CardTitle>Admin Access</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                <Label htmlFor="adminEmails">Admin Emails (comma-separated)</Label>
                <Input
                    id="adminEmails"
                    name="adminEmails"
                    defaultValue={adminEmails}
                    placeholder="admin@example.com,other@example.com"
                />
                </CardContent>
            </Card>

            {/* Global Config */}
            <Card>
                <CardHeader>
                <CardTitle>Global Configuration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <Label>Global API Key (Fallback)</Label>
                    <Input 
                        name="global_api_key" 
                        defaultValue={get('GLOBAL_API_KEY')} 
                        placeholder="T8 / Universal API Key" 
                        type="password"
                    />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                <CardTitle>Feature Slots</CardTitle>
                </CardHeader>
                <CardContent className="space-y-8">
                {/* Feature 1 */}
                <div className="space-y-3 border-b pb-6">
                    <h3 className="text-lg font-semibold text-primary">Feature 1 (Text-to-Image)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input name="f1_label" defaultValue={f1_label} placeholder="Label" />
                    <Input name="f1_appId" defaultValue={f1_appId} placeholder="App ID" />
                    <Input name="f1_apiKey" defaultValue={f1_apiKey} placeholder="API Key" type="password" />
                    <Input name="f1_model" defaultValue={f1_model} placeholder="Model" />
                    <div className="col-span-2 grid grid-cols-2 gap-4">
                        <Input name="f1_base" defaultValue={f1_base} placeholder="Base URL" />
                        <Input name="f1_submit" defaultValue={f1_submit} placeholder="Submit URL" />
                    </div>
                    </div>
                </div>

                {/* Feature 2 */}
                <div className="space-y-3 border-b pb-6">
                    <h3 className="text-lg font-semibold text-primary">Feature 2 (Image-to-Video)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input name="f2_label" defaultValue={f2_label} placeholder="Label" />
                    <Input name="f2_appId" defaultValue={f2_appId} placeholder="App ID" />
                    <Input name="f2_apiKey" defaultValue={f2_apiKey} placeholder="API Key" type="password" />
                    <Input name="f2_model" defaultValue={f2_model} placeholder="Model" />
                     <div className="col-span-2 grid grid-cols-2 gap-4">
                        <Input name="f2_base" defaultValue={f2_base} placeholder="Base URL" />
                        <Input name="f2_submit" defaultValue={f2_submit} placeholder="Submit URL" />
                    </div>
                    </div>
                </div>

                {/* Feature 3 */}
                <div className="space-y-3">
                    <h3 className="text-lg font-semibold text-primary">Feature 3 (Chat/Other)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input name="f3_label" defaultValue={f3_label} placeholder="Label" />
                    <Input name="f3_appId" defaultValue={f3_appId} placeholder="App ID" />
                    <Input name="f3_apiKey" defaultValue={f3_apiKey} placeholder="API Key" type="password" />
                    <Input name="f3_model" defaultValue={f3_model} placeholder="Model" />
                     <div className="col-span-2 grid grid-cols-2 gap-4">
                        <Input name="f3_base" defaultValue={f3_base} placeholder="Base URL" />
                        <Input name="f3_submit" defaultValue={f3_submit} placeholder="Submit URL" />
                    </div>
                    </div>
                </div>
                </CardContent>
            </Card>

            <Button type="submit" size="lg" className="w-full">Save All Configurations</Button>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  )
}
