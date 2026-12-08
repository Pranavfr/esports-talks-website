import { NextRequest, NextResponse } from 'next/server'
import { upsertTeam, triggerFrontendRevalidate } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const saved = await upsertTeam(actor, body)
    await triggerFrontendRevalidate(['/'])
    return NextResponse.json({ ok: true, team: saved })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Validation failed' },
      { status: 400 }
    )
  }
}
