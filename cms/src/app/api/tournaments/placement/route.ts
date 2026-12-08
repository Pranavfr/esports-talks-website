import { NextRequest, NextResponse } from 'next/server'
import {
  upsertTournamentParticipantPlacement,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const placement = await upsertTournamentParticipantPlacement(actor, body)
    await triggerFrontendRevalidate(['/'])
    return NextResponse.json({ ok: true, placement })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save placement' },
      { status: 400 }
    )
  }
}
