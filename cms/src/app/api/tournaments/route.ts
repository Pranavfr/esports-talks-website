import { NextRequest, NextResponse } from 'next/server'
import {
  upsertTournament,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const tournament = await upsertTournament(actor, body)
    await triggerFrontendRevalidate(['/'])
    return NextResponse.json({ ok: true, tournament })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save tournament' },
      { status: 400 }
    )
  }
}
