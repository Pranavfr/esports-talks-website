import { NextRequest, NextResponse } from 'next/server'

const ALLOWED_HOST = 'cdn.esportstalks.com'

export async function GET(req: NextRequest) {
  const urlParam = req.nextUrl.searchParams.get('url') ?? ''
  let parsed: URL
  try {
    parsed = new URL(urlParam)
  } catch {
    return NextResponse.json({ error: 'Invalid URL' }, { status: 400 })
  }

  if (parsed.protocol !== 'https:' || parsed.hostname !== ALLOWED_HOST) {
    return NextResponse.json({ error: 'Forbidden host' }, { status: 403 })
  }

  const upstream = await fetch(parsed.toString(), {
    headers: { Accept: 'image/webp,image/png,image/jpeg,image/*;q=0.8' },
  })
  if (!upstream.ok) {
    return NextResponse.json({ error: 'Upstream fetch failed' }, { status: upstream.status })
  }

  const body = await upstream.arrayBuffer()
  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': upstream.headers.get('content-type') || 'image/webp',
      'Cache-Control': 'public, max-age=86400, immutable',
    },
  })
}
