'use client'

import { createTask, deleteTask, retryTask } from '../actions'
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Send, Image as ImageIcon, Trash2, RefreshCw, Maximize2, Download } from 'lucide-react'
import { useRef, useState, useMemo, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
} from "@/components/ui/dialog"

import { createClient } from '@/lib/supabase/client'

type Message = {
  role: 'user' | 'system'
  text: string
  previewUrl?: string
  mediaType?: 'image' | 'video'
  taskType?: string
  taskId?: string // For retry/delete
  isError?: boolean
}

function PendingProgress({ taskType }: { taskType?: string }) {
  const [progress, setProgress] = useState(0)
  
  useEffect(() => {
    const duration = taskType === 'image-to-video' ? 60000 : 15000
    const start = Date.now()
    const timer = setInterval(() => {
       // Slow down as we get closer to 100%
       const elapsed = Date.now() - start
       let p = (elapsed / duration) * 100
       if (p > 95) p = 95 + (1 - Math.exp(-(elapsed - duration) / 10000)) // Asymptotic to 100
       if (p > 99) p = 99
       setProgress(p)
    }, 200)
    return () => clearInterval(timer)
  }, [taskType])
  
  return (
    <div className="w-full max-w-[240px] mt-2 select-none">
      <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
        <span>Generating...</span>
        <span>{Math.floor(progress)}%</span>
      </div>
      <div className="h-1 bg-secondary rounded-full overflow-hidden">
        <div className="h-full bg-primary transition-all duration-300 ease-out" style={{ width: `${progress}%` }} />
      </div>
    </div>
  )
}

export default function CreatePage() {
  const [itvImage, setItvImage] = useState<string>('')
  const [fileName, setFileName] = useState<string>('')
  const [duration, setDuration] = useState<string>('10')
  const [ratio, setRatio] = useState<string>('16:9')
  const [type, setType] = useState<string>('text-to-image')
  const [messages, setMessages] = useState<Array<Message>>([])
  const [error, setError] = useState<string>('')
  const [promptValue, setPromptValue] = useState<string>('')
  const [polling, setPolling] = useState<boolean>(false)
  const [lastTaskId, setLastTaskId] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  
  const supabase = createClient()

  // Load history on mount
  useEffect(() => {
    async function loadHistory() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: tasks } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20)
      
      if (tasks) {
        // Reverse to show oldest first in chat flow? Or newest bottom?
        // Usually chat is chronological. Oldest top.
        // We fetched newest first (desc). So we reverse them for chat view.
        const history = tasks.reverse().flatMap(t => {
           const msgs: Message[] = []
           // User prompt
           if (t.prompt) {
             msgs.push({ role: 'user', text: t.prompt, taskType: t.type, taskId: t.id })
           }
           // System result
           if (t.status === 'completed') {
             const isVideo = t.type === 'image-to-video'
             msgs.push({ 
               role: 'system', 
               text: t.result_url ? '生成成功，点击预览/下载' : '生成成功',
               previewUrl: t.result_url || '',
               mediaType: isVideo ? 'video' : 'image',
               taskType: t.type,
               taskId: t.id
             })
           } else if (t.status === 'failed') {
             // Try to extract error message
             const errMsg = t.upstream_result_json?.error || '该任务生成失败，请检查参数或API配置'
             msgs.push({ 
               role: 'system', 
               text: `❌ ${errMsg}`, 
               taskType: t.type,
               taskId: t.id,
               isError: true
             })
           } else {
             msgs.push({ 
               role: 'system', 
               text: '任务处理中...', 
               taskType: t.type,
               taskId: t.id 
             })
           }
           return msgs
        })
        setMessages(history)
      }
    }
    loadHistory()
  }, [])

  const model = useMemo(() => {
    if (type === 'text-to-image') return 'nano-banana'
    if (type === 'image-to-video') return 'Sora2'
    return 'Gemini3'
  }, [type])

  const ratios = ['9:16', '16:9', '1:1', '4:3', '3:4', '2:1', '1:2']
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) {
      setItvImage('')
      setFileName('')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const base64 = typeof reader.result === 'string' ? reader.result : ''
      setItvImage(base64)
      setFileName(file.name)
    }
    reader.readAsDataURL(file)
  }

  const handleMessageDelete = async (taskId: string) => {
    if (!taskId) return
    if (!confirm('确定删除该任务记录吗？')) return

    // Optimistic update
    setMessages(prev => prev.filter(m => m.taskId !== taskId))
    
    // Call server action
    const formData = new FormData()
    formData.append('taskId', taskId)
    await deleteTask(formData)
  }

  const handleMessageRetry = async (taskId: string) => {
    if (!taskId || polling || isSubmitting) return

    setIsSubmitting(true)
    const formData = new FormData()
    formData.append('taskId', taskId)
    
    try {
      const res = await retryTask(formData)
      if (res.error) {
        setMessages(prev => [...prev, { role: 'system', text: `重试失败: ${res.error}` }])
      } else if (res.taskId) {
        setMessages(prev => [...prev, { role: 'system', text: '任务重试提交成功，生成中...', taskType: type }])
        setLastTaskId(res.taskId)
        setPolling(true)
      }
    } catch (e: any) {
      setMessages(prev => [...prev, { role: 'system', text: `重试出错: ${e.message}` }])
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleSubmit() {
    if (isSubmitting) return
    setError('')
    if (polling) return // Prevent multiple submissions if already polling a task

    if (type === 'image-to-video' && !itvImage) {
      setError('请上传一张图片（图生视频必填）')
      return
    }
    if (!promptValue.trim()) {
      setError('请输入提示词')
      return
    }
    const prompt = promptValue
    // Record taskType for the new message
    setMessages((prev) => [...prev, { role: 'user', text: prompt, taskType: type }])
    // build payload for API
    const payload: any = {
      prompt,
      type,
      model,
    }
    if (type === 'text-to-image') {
      payload.tti_aspect_ratio = ratio
    }
    if (type === 'image-to-video') {
      payload.itv_aspect_ratio = ratio
      payload.itv_duration = duration
      payload.itv_images = itvImage
    }

    try {
      setIsSubmitting(true)
      const res = await fetch('/api/tasks/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // ensure auth cookie is sent
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok || json.error) {
        setMessages((prev) => [...prev, { role: 'system', text: json.error || '提交失败' }])
        setIsSubmitting(false)
        return
      }
      if (json.taskId) {
        setMessages((prev) => {
          const newMsgs = [...prev]
          // Find the last user message and attach taskId
          // We search from end. The last message is 'user', unless polling added 'system' already?
          // Actually polling logic adds 'system' message via setMessages later.
          // But setMessages is async/batched.
          // However, we just added 'user' message above.
          // Let's iterate backwards and find the first user message without ID (the one we just added)
          for (let i = newMsgs.length - 1; i >= 0; i--) {
             if (newMsgs[i].role === 'user' && !newMsgs[i].taskId) {
                newMsgs[i].taskId = json.taskId
                break
             }
          }
          // Add system message
          newMsgs.push({ role: 'system', text: '任务已提交，生成中...', taskType: type, taskId: json.taskId })
          return newMsgs
        })
        setLastTaskId(json.taskId)
        setPolling(true)
        setPromptValue('')
        setItvImage('')
        setFileName('')
        setIsSubmitting(false)
      }
    } catch (e: any) {
      setMessages((prev) => [...prev, { role: 'system', text: e?.message || '提交失败' }])
      setIsSubmitting(false)
    }
  }

  // 轮询最新任务，展示结果
  useEffect(() => {
    if (!polling || !lastTaskId) return
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/tasks/status?id=${lastTaskId}`)
        if (!res.ok) return
        const data = await res.json()
        if (!data?.id) return
        if (data.status === 'completed') {
          const isVideo = type === 'image-to-video' // Current creating type
          setMessages((prev) => [
            ...prev,
            {
              role: 'system',
              text: data.result_url ? '生成成功，点击预览/下载' : '生成成功',
              previewUrl: data.result_url || '',
              mediaType: data.type === 'image-to-video' ? 'video' : 'image', // Use returned type if available, else infer
              taskType: type,
              taskId: data.id
            },
          ])
          setLastTaskId('')
          setPolling(false)
        }
        if (data.status === 'failed') {
          setMessages((prev) => [...prev, { role: 'system', text: '生成失败，请重试。', taskType: type, taskId: data.id, isError: true }])
          setLastTaskId('')
          setPolling(false)
        }
      } catch (e) {
        console.error(e)
      }
    }, 3000)
    return () => clearInterval(timer)
  }, [polling, lastTaskId])

  return (
    <div className="w-full min-h-screen px-6 py-6">
      <div className="grid grid-cols-1 xl:grid-cols-[260px_1fr_320px] gap-4">
        {/* 左侧功能选择 */}
        <Card>
          <CardHeader>
            <CardTitle>功能选择</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              variant={type === 'text-to-image' ? 'default' : 'outline'}
              className="w-full justify-start"
              onClick={() => setType('text-to-image')}
            >
              文生图（模型：nano-banana）
            </Button>
            <Button
              variant={type === 'image-to-video' ? 'default' : 'outline'}
              className="w-full justify-start"
              onClick={() => setType('image-to-video')}
            >
              图生视频（模型：Sora2）
            </Button>
            <Button
              variant={type === 'llm-chat' ? 'default' : 'outline'}
              className="w-full justify-start"
              onClick={() => setType('llm-chat')}
            >
              大模型对话（模型：Gemini3）
            </Button>
          </CardContent>
        </Card>

        {/* 中间聊天区 */}
        <Card className="flex flex-col h-[80vh]">
          <CardHeader>
            <CardTitle>对话</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col h-full">
            <div className="flex-1 space-y-3 overflow-y-auto pr-2">
              {messages.filter(m => !m.taskType || m.taskType === type).length === 0 && (
                <p className="text-sm text-muted-foreground">在下方输入提示词。文生图无需上传，图生视频需上传图片。</p>
              )}
              {messages.filter(m => !m.taskType || m.taskType === type).map((m, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-lg relative group ${m.role === 'user' ? 'bg-primary/10' : 'bg-muted'}`}
                >
                  <div className="flex justify-between items-start">
                    <div className="text-xs opacity-70 mb-1">{m.role === 'user' ? '你' : '系统'}</div>
                    {m.taskId && (
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                         {/* Retry Button - Only for system messages (failed or completed) */}
                         {m.role === 'system' && (m.isError || m.previewUrl) && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => handleMessageRetry(m.taskId!)}
                              title="重试任务"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </Button>
                         )}
                         {/* Delete Button - Available for both User and System messages */}
                         <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-destructive hover:text-destructive"
                            onClick={() => handleMessageDelete(m.taskId!)}
                            title="删除任务"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                      </div>
                    )}
                  </div>
                  <div className="whitespace-pre-wrap text-sm">{m.text}</div>
                  
                  {/* Progress Bar for pending system messages */}
                  {m.role === 'system' && !m.previewUrl && !m.isError && m.taskId && (
                     <PendingProgress taskType={m.taskType} />
                  )}

                  {m.previewUrl && (
                    <Dialog>
                      <DialogTrigger asChild>
                        <div className="mt-2 inline-flex flex-col gap-1 w-[200px]">
                          {m.mediaType === 'video' ? (
                            <div className="relative bg-black rounded-md overflow-hidden group/video shadow-sm">
                              <video 
                                src={m.previewUrl} 
                                className="w-full h-32 object-contain"
                                muted
                                loop
                                onMouseOver={e => e.currentTarget.play()}
                                onMouseOut={e => e.currentTarget.pause()}
                              />
                              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-100 group-hover/video:bg-black/50 transition-colors">
                                <span className="text-[10px] text-white/80 bg-black/60 px-2 py-1 rounded-full border border-white/10 flex items-center gap-1">
                                  <Maximize2 className="w-3 h-3" /> 点击放大预览
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="relative bg-black/5 rounded-md overflow-hidden group/image shadow-sm">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img 
                                src={m.previewUrl} 
                                alt="generated result" 
                                className="w-full h-32 object-contain bg-white"
                              />
                              <div className="absolute inset-0 bg-black/0 group-hover/image:bg-black/10 transition-colors flex items-center justify-center opacity-100">
                                <span className="text-[10px] text-white/80 bg-black/60 px-2 py-1 rounded-full border border-white/10 flex items-center gap-1">
                                  <Maximize2 className="w-3 h-3" /> 点击放大预览
                                </span>
                              </div>
                            </div>
                          )}
                          <span className="text-[11px] text-muted-foreground">点击放大预览</span>
                        </div>
                      </DialogTrigger>
                      <DialogContent className="w-[92vw] max-w-3xl p-0 border-none bg-black text-white overflow-hidden shadow-2xl rounded-xl">
                        <DialogTitle className="sr-only">Preview</DialogTitle>
                        <div className="relative w-full flex flex-col items-center justify-center bg-black">
                          {m.mediaType === 'video' ? (
                            <video 
                              src={m.previewUrl} 
                              controls 
                              autoPlay
                              className="w-full max-h-[70vh] object-contain"
                            />
                          ) : (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img 
                              src={m.previewUrl} 
                              alt="generated result" 
                              className="w-full max-h-[80vh] object-contain bg-black"
                            />
                          )}
                          <div className="w-full p-4 bg-zinc-900/60 backdrop-blur flex gap-4 items-center justify-between border-t border-white/10">
                            <span className="text-sm text-zinc-200 line-clamp-1 flex-1" title={m.text}>{m.text}</span>
                            <Button variant="secondary" size="sm" asChild className="shrink-0">
                              <a href={m.previewUrl} download target="_blank" rel="noreferrer">
                                <Download className="w-4 h-4 mr-2" />
                                Download
                              </a>
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              ))}
            </div>

            {/* 底部输入区 */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSubmit()
              }}
              className="mt-4 space-y-3"
            >
              <Textarea
                placeholder="输入提示词... (Enter 换行，Ctrl+Enter 发送)"
                value={promptValue}
                onChange={(e) => setPromptValue(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault()
                    handleSubmit()
                  }
                }}
                className="min-h-[100px] resize-none"
                name="prompt"
              />

              {/* 底部操作行 */}
              <div className="flex flex-wrap gap-2 items-center">
                {type !== 'llm-chat' && (
                  <Select name={type === 'image-to-video' ? 'itv_aspect_ratio' : 'tti_aspect_ratio'} defaultValue={ratio} onValueChange={setRatio}>
                    <SelectTrigger className="w-36">
                      <SelectValue placeholder="画幅" />
                    </SelectTrigger>
                    <SelectContent>
                      {ratios.map((r) => (
                        <SelectItem key={r} value={r}>{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {type === 'image-to-video' && (
                  <>
                    <Select name="itv_duration" defaultValue={duration} onValueChange={setDuration}>
                      <SelectTrigger className="w-32">
                        <SelectValue placeholder="时长" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10s</SelectItem>
                        <SelectItem value="15">15s</SelectItem>
                      </SelectContent>
                    </Select>

                    <Button
                      type="button"
                      variant="outline"
                      className="flex items-center gap-2"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <ImageIcon className="w-4 h-4" />
                      {fileName ? fileName : '上传图片'}
                    </Button>
                  </>
                )}

                <div className="ml-auto flex gap-2">
                  <Button type="submit" disabled={isSubmitting}>
                    <Send className="w-4 h-4 mr-1" />
                    {isSubmitting ? '提交中...' : '发送'}
                  </Button>
                </div>
              </div>

              {error && <p className="text-sm text-red-400">{error}</p>}

              {/* hidden file input */}
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
            </form>
          </CardContent>
        </Card>

        {/* 右侧信息 */}
        <div className="space-y-4">
          <Card className="min-h-[200px]">
            <CardHeader>
              <CardTitle>当前模式</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div>功能：{type === 'text-to-image' ? '文生图' : type === 'image-to-video' ? '图生视频' : '大模型对话'}</div>
              <div>模型：{model}</div>
              {type !== 'llm-chat' && <div>画幅：{ratio}</div>}
              {type === 'image-to-video' && <div>时长：{duration}s</div>}
              {fileName && type === 'image-to-video' && <div>已选图片：{fileName}</div>}
            </CardContent>
          </Card>
          <Card className="min-h-[200px]">
            <CardHeader>
              <CardTitle>提示</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-1">
              <div>文生图：提示词 + 画幅，模型 nano-banana。</div>
              <div>图生视频：上传图片 + 画幅 + 时长，模型 Sora2。</div>
              <div>大模型对话：纯文本，模型 Gemini3。</div>
            </CardContent>
          </Card>
          <Card className="min-h-[240px]">
            <CardHeader>
              <CardTitle>历史 / 占位</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-1">
              <div>这里可显示最近任务或示例卡片。</div>
              <div>当前为占位，后续可接 Gallery 数据。</div>
              <div className="mt-2 rounded-md bg-muted p-3 text-xs">
                示例：生成状态、结果预览、下载链接等。
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
