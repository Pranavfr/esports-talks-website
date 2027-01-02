import { NextResponse } from 'next/server'

const API_BASE =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'https://api.esportstalks.com'

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { question?: string }
    const question = String(body.question ?? '').trim().slice(0, 160)
    if (!question) {
      return NextResponse.json({ error: 'Question required' }, { status: 400 })
    }
    const upstream = await fetch(`${API_BASE.replace(/\/$/, '')}/api/v1/ai-search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    })
    const data = await upstream.json().catch(() => ({ error: 'Upstream error' }))
    return NextResponse.json(data, { status: upstream.status })
  } catch {
    return NextResponse.json({ error: 'AI search unavailable' }, { status: 502 })
  }
}
