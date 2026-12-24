import { NextRequest, NextResponse } from 'next/server'
import {
  checkDuplicateEntities,
  createCommunitySubmission,
  getSubmissionByTrackingCode,
} from '@esportstalks/backend'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Honeypot check: bots filling hidden websiteTrap field get silent 201
    if (body && typeof body.websiteTrap === 'string' && body.websiteTrap.trim().length > 0) {
      return NextResponse.json({ ok: true, submission: { trackingCode: 'ET-000000' } }, { status: 201 })
    }

    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      null

    const created = await createCommunitySubmission(body, ip)
    return NextResponse.json({ ok: true, submission: created }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid submission payload' },
      { status: 400 }
    )
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  if (code) {
    const item = await getSubmissionByTrackingCode(code)
    if (!item) {
      return NextResponse.json({ error: 'Tracking code not found' }, { status: 404 })
    }
    return NextResponse.json({ submission: item })
  }

  const dupType = searchParams.get('dupType') as
    | 'player'
    | 'org'
    | 'team'
    | 'tournament'
    | null
  const q = searchParams.get('q') ?? ''
  if (dupType && ['player', 'org', 'team', 'tournament'].includes(dupType)) {
    const matches = await checkDuplicateEntities(dupType, q)
    return NextResponse.json({ matches })
  }

  return NextResponse.json({ error: 'Missing query' }, { status: 400 })
}
