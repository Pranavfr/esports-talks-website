import { NextRequest, NextResponse } from 'next/server'
import { submitContributorApplication } from '@esportstalks/backend'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Honeypot check: bots filling hidden website field get silent 200
    if (body && typeof body.website === 'string' && body.website.trim().length > 0) {
      return NextResponse.json({ ok: true }, { status: 201 })
    }

    const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL
    if (backendUrl) {
      const target = `${backendUrl.replace(/\/$/, '')}/api/v1/contribute`
      const res = await fetch(target, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      return NextResponse.json(data, { status: res.status })
    }

    const created = await submitContributorApplication(body)
    return NextResponse.json({ ok: true, application: created }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid application payload' },
      { status: 400 }
    )
  }
}
