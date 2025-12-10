import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

type TaskRow = {
  id: string
  user_id: string
  type: string
  prompt: string | null
  status: string
  upstream_id: string | null
  result_url: string | null
  cost: number
  tti_aspect_ratio?: string | null
  itv_images?: any
  itv_duration?: number | null
  itv_aspect_ratio?: string | null
}

type FeatureConfig = {
  label: string
  apiKey: string
  appId: string
  baseUrl: string
  submitUrl: string
  pollUrl: string
  model: string
}

function resolveUrl(base: string, path: string) {
  if (!path) return base
  if (path.startsWith('http')) return path
  try {
    return new URL(path, base).toString()
  } catch {
    return path
  }
}

async function getConfig(supabase: SupabaseClient) {
  const { data, error } = await supabase.from('app_config').select('*')
  if (error || !data) throw new Error('Failed to load app_config')
  const get = (k: string, fallback = '') => data.find((c) => c.key === k)?.value || fallback
  
  // Global API Key fallback
  const globalApiKey = get('GLOBAL_API_KEY', '')

  const defaults = {
    base: 'https://ai.t8star.cn',
    submitImg: '/v1/images/generations',
    pollImg: '/v1/images/tasks/{task_id}',
    submitVideo: '/v2/videos/generations',
    pollVideo: '/v2/videos/generations/{task_id}',
  }

  const f1: FeatureConfig = {
    label: get('FEATURE_1_LABEL', '文生图'),
    apiKey: get('FEATURE_1_API_KEY', globalApiKey),
    appId: get('FEATURE_1_APP_ID', ''),
    baseUrl: get('FEATURE_1_BASE_URL', defaults.base),
    submitUrl: resolveUrl(get('FEATURE_1_BASE_URL', defaults.base), get('FEATURE_1_SUBMIT_URL', defaults.submitImg)),
    pollUrl: resolveUrl(get('FEATURE_1_BASE_URL', defaults.base), get('FEATURE_1_POLL_URL', defaults.pollImg)),
    model: get('FEATURE_1_MODEL', 'nano-banana'),
  }
  const f2: FeatureConfig = {
    label: get('FEATURE_2_LABEL', '图生视频'),
    apiKey: get('FEATURE_2_API_KEY', globalApiKey),
    appId: get('FEATURE_2_APP_ID', ''),
    baseUrl: get('FEATURE_2_BASE_URL', defaults.base),
    // 修正：确保路径以 / 开头，并且不重复 base url (因为 resolveUrl 会处理)
    // 根据文档 curl 示例：POST /v2/videos/generations
    submitUrl: resolveUrl(get('FEATURE_2_BASE_URL', defaults.base), get('FEATURE_2_SUBMIT_URL', '/v2/videos/generations')),
    // 修正 pollUrl 为 T8 新规范: /v2/videos/generations/{task_id} 或者 /v1/videos/{task_id}
    pollUrl: resolveUrl(get('FEATURE_2_BASE_URL', defaults.base), get('FEATURE_2_POLL_URL', '/v2/videos/generations/{task_id}')),
    model: get('FEATURE_2_MODEL', 'sora-2'),
  }
  const f3: FeatureConfig = {
    label: get('FEATURE_3_LABEL', '对话'),
    apiKey: get('FEATURE_3_API_KEY', globalApiKey),
    appId: get('FEATURE_3_APP_ID', ''),
    baseUrl: get('FEATURE_3_BASE_URL', defaults.base),
    submitUrl: resolveUrl(get('FEATURE_3_BASE_URL', defaults.base), get('FEATURE_3_SUBMIT_URL', defaults.submitImg)),
    pollUrl: resolveUrl(get('FEATURE_3_BASE_URL', defaults.base), get('FEATURE_3_POLL_URL', defaults.pollImg)),
    model: get('FEATURE_3_MODEL', 'Gemini3'),
  }

  const features: Record<string, FeatureConfig> = {
    'text-to-image': f1,
    'image-to-video': f2,
    'llm-chat': f3,
    'product-enhancer': f3,
  }
  return { features }
}

async function submitTask(
  supabase: SupabaseClient,
  task: TaskRow,
  config: { features: Record<string, FeatureConfig> }
) {
  const feature = config.features[task.type] || config.features['text-to-image']

  const isVideo = task.type === 'image-to-video'
  const images = isVideo ? task.itv_images : null

  if (isVideo && (!images || (Array.isArray(images) && images.length === 0))) {
    throw new Error('image-to-video requires images')
  }

  const payload: any = {
    model: feature.model || undefined,
    prompt: task.prompt || '',
  }

  // Images: accept string or array; send as array
  if (images) {
    if (Array.isArray(images)) {
      payload.images = images
    } else {
      payload.images = [images]
    }
  }

  if (isVideo) {
    // API expects string for duration (e.g. "10", "15")
    if (task.itv_duration) payload.duration = String(task.itv_duration)
    if (task.itv_aspect_ratio) payload.aspect_ratio = task.itv_aspect_ratio
    // Hardcoded defaults per docs example if not provided
    payload.hd = true
    payload.watermark = true
    payload.private = true
  } else {
    if (task.tti_aspect_ratio) payload.aspect_ratio = task.tti_aspect_ratio
  }

  const bodyToSend = {
    model: feature.model ? feature.model.toLowerCase() : undefined, // Force lower case for sora-2 safety
    ...payload,
  }

  const submitUrl = resolveUrl(feature.baseUrl, feature.submitUrl)

  // STRICT implementation of docs: Authorization: Bearer {KEY}
  const headers: Record<string, string> = { 
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${feature.apiKey}` 
  }

  // FORCE LOGGING FOR DEBUGGING
  console.log('--- DEBUG SUBMIT START ---')
  console.log('Target URL:', submitUrl)
  console.log('Headers:', JSON.stringify(headers)) // Caution: logs API key
  console.log('Body:', JSON.stringify(bodyToSend))
  console.log('--- DEBUG SUBMIT END ---')

  const res = await fetch(submitUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify(bodyToSend),
  })

  if (!res.ok) {
    const text = await res.text()
    console.error(`[Submit] Failed: ${res.status} ${text}`)
    throw new Error(`Submit failed: ${res.status} ${text}`)
  }

  const json = await res.json()
  console.log(`[Submit] Response:`, JSON.stringify(json))

  // Check for synchronous success (OpenAI DALL-E style)
  const syncUrl = json?.data?.[0]?.url || json?.output?.url
  if (syncUrl) {
    // Immediate success
    await supabase
      .from('tasks')
      .update({
        status: 'completed',
        result_url: syncUrl,
        upstream_result_json: json,
        upstream_id: json.id || 'sync-response', // Fallback ID
      })
      .eq('id', task.id)
    return json.id || 'sync-response'
  }

  const taskId = json?.data?.taskId || json?.taskId || json?.task_id
  if (!taskId) {
    throw new Error(`Submit response missing taskId: ${JSON.stringify(json)}`)
  }

  // 标记为 processing，记录 upstream_id
  const { error: updErr } = await supabase
    .from('tasks')
    .update({ status: 'processing', upstream_id: taskId })
    .eq('id', task.id)

  if (updErr) throw updErr

  return taskId
}

async function pollTask(
  supabase: SupabaseClient,
  task: TaskRow,
  config: { features: Record<string, FeatureConfig> }
) {
  if (!task.upstream_id || task.upstream_id === 'locking') return { status: 'processing' as const }

  const feature = config.features[task.type] || config.features['text-to-image']
  const pollUrl = resolveUrl(feature.baseUrl, feature.pollUrl.replace('{task_id}', task.upstream_id))

  // STRICT implementation of docs: Authorization: Bearer {KEY}
  const headers: Record<string, string> = { 
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${feature.apiKey}` 
  }

  // T8 docs discrepancy handling:
  // Image Poll: POST /v1/images/tasks/{id} with body { task_id: "..." }
  // Video Poll (Sora2): GET /v2/videos/generations/{id}
  
  let method = 'POST'
  let body: string | undefined = JSON.stringify({ task_id: task.upstream_id })

  // Switch to GET for video if using new T8 API
  if (task.type === 'image-to-video') {
    method = 'GET'
    body = undefined
  }

  const res = await fetch(pollUrl, {
    method,
    headers,
    body,
  })

  if (!res.ok) {
    const text = await res.text()
    // 404 might mean task not found or not ready?
    console.warn(`Poll failed ${res.status}: ${text}`)
    // Don't throw, just return processing to retry later
    return { status: 'processing' as const }
  }

  const json = await res.json()
  // console.log(`[Poll] Task ${task.id} Response:`, JSON.stringify(json))

  const msg = json?.msg || json?.message
  // T8 format: { data: { task_status: 'SUCCEED', results: [...] } } or flat
  // Also check top-level data field which might be an object, not array
  const dataObj = json?.data
  
  let statusStr = ''
  let resultUrl = null
  let videoUrl = null

  // PARSE RESPONSE BASED ON SCREENSHOTS
  
  if (task.type === 'image-to-video') {
     // Check top level first (Screenshot 2 style)
     statusStr = json.status || json.task_status || ''
     videoUrl = json.video_url || json.url || json.output || json.data?.output
     
     // Check nested data (Screenshot 1 style / Old style)
     if (!videoUrl && dataObj) {
         if (Array.isArray(dataObj)) {
             statusStr = statusStr || dataObj[0]?.status || ''
             videoUrl = dataObj[0]?.url || dataObj[0]?.resultUrl || dataObj[0]?.output
         } else {
             statusStr = statusStr || dataObj.task_status || dataObj.status || ''
             videoUrl = dataObj.video_url || dataObj.url || dataObj.output
             if (!videoUrl && dataObj.results && Array.isArray(dataObj.results)) {
                 videoUrl = dataObj.results[0]?.url
             }
         }
     }
  } else {
      // Text to Image (Keep existing logic)
      if (dataObj) {
        if (Array.isArray(dataObj)) {
            statusStr = dataObj[0]?.status || dataObj[0]?.taskStatus || ''
            resultUrl = dataObj[0]?.url || dataObj[0]?.resultUrl
        } else {
            statusStr = dataObj.task_status || dataObj.status || ''
            if (dataObj.results && Array.isArray(dataObj.results) && dataObj.results.length > 0) {
                resultUrl = dataObj.results[0].url
            }
        }
    }
  }
  
  // Fallback
  if (!statusStr) statusStr = json?.status || msg || ''
  
  // Normalize Status
  const upperStatus = statusStr?.toUpperCase() || ''

  if (upperStatus.includes('SUCCEED') || upperStatus.includes('SUCCESS') || upperStatus === 'COMPLETED') {
    // 成功
    const finalUrl = videoUrl || resultUrl
    
    if (!finalUrl) {
        // Status success but no URL? Maybe still processing or url in weird place.
        console.warn('Task success but no URL found:', JSON.stringify(json))
        return { status: 'processing' as const }
    }

    await supabase
      .from('tasks')
      .update({
        status: 'completed',
        result_url: finalUrl,
        upstream_result_json: json,
      })
      .eq('id', task.id)
    return { status: 'completed' as const }
  }

  if (upperStatus.includes('FAIL')) {
    // 失败：回滚积分
    await supabase.from('tasks').update({ status: 'failed', upstream_result_json: json }).eq('id', task.id)
    const { data: profile } = await supabase
      .from('profiles')
      .select('credits')
      .eq('id', task.user_id)
      .single()
    if (profile) {
      await supabase
        .from('profiles')
        .update({ credits: profile.credits + task.cost })
        .eq('id', task.user_id)
    }
    return { status: 'failed' as const }
  }

  // 仍在排队/运行
  await supabase
    .from('tasks')
    .update({ status: 'processing', upstream_result_json: json })
    .eq('id', task.id)

  return { status: 'processing' as const }
}

export async function GET() {
  const supabase = await createClient()

  try {
    const config = await getConfig(supabase)

    // 优先提交 pending 任务
    const { data: pending } = await supabase
      .from('tasks')
      .select('*')
      .eq('status', 'pending')
      .limit(5)

    if (pending && pending.length > 0) {
      // 1. Lock tasks immediately to prevent race conditions
      // We perform a "select for update" equivalent by updating where status is still pending
      // And we rely on Supabase returning the modified rows to know which ones WE locked.
      const taskIds = pending.map(t => t.id)
      
      const { data: lockedTasks, error: lockError } = await supabase
        .from('tasks')
        .update({ status: 'processing', upstream_id: 'locking' })
        .in('id', taskIds)
        .eq('status', 'pending') // Critical: Only update if still pending
        .select() // Return modified rows
      
      if (lockError) {
        console.error('Failed to lock tasks', lockError)
        return NextResponse.json({ message: 'Locking failed, skipping' })
      }

      if (!lockedTasks || lockedTasks.length === 0) {
        // This means another worker beat us to it.
        return NextResponse.json({ message: 'Tasks already processed by another worker' })
      }

      // 2. Process ONLY the tasks we successfully locked
      const results = await Promise.all(lockedTasks.map(async (task: any) => {
        try {
          // Pass task but we know it's locked now.
          const res = await submitTask(supabase, task as TaskRow, config)
          return { id: task.id, status: 'submitted', result: res }
        } catch (e: any) {
          console.error(`Task ${task.id} submit failed:`, e)
          // Write error to DB so user can see it
          await supabase.from('tasks').update({ 
            status: 'failed',
            result_url: null, 
            upstream_result_json: { error: e.message || String(e) }
          }).eq('id', task.id)
          return { id: task.id, status: 'failed', error: e.message }
        }
      }))
      return NextResponse.json({ message: `Submitted ${lockedTasks.length} tasks`, results })
    }

    // 没有 pending，则轮询 processing 任务
    const { data: processing } = await supabase
      .from('tasks')
      .select('*')
      .eq('status', 'processing')
      .limit(5)

    if (processing && processing.length > 0) {
       // Process in parallel
      const results = await Promise.all(processing.map(task => pollTask(supabase, task as TaskRow, config)))
      return NextResponse.json({ message: `Polled ${processing.length} tasks`, statuses: results.map(r => r.status) })
    }

    return NextResponse.json({ message: 'No tasks to process' })
  } catch (error: any) {
    console.error('Processing error:', error)
    return NextResponse.json({ error: error.message || 'Internal Error' }, { status: 500 })
  }
}
