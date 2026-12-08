import { NextRequest, NextResponse } from 'next/server'
import { upsertOrg, triggerFrontendRevalidate } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const saved = await upsertOrg(actor, body)
    await triggerFrontendRevalidate(['/'])
    return NextResponse.json({ ok: true, org: saved })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Validation failed' },
      { status: 400 }
    )
  }
}
