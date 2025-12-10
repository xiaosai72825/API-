import { NextResponse } from 'next/server'

// Placeholder: no verification yet
export async function POST(req: Request) {
  try {
    const body = await req.json()
    console.log('Creem webhook placeholder received:', body)
    // TODO: add signature verification & credit handling when secret is provided
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'error' }, { status: 500 })
  }
}

