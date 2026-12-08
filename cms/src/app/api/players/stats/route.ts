import { NextRequest, NextResponse } from 'next/server'
import {
  addPlayerTournamentStat,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const stat = await addPlayerTournamentStat(actor, body)
    await triggerFrontendRevalidate(['/'])
    return NextResponse.json({ ok: true, stat })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save stat' },
      { status: 400 }
    )
  }
}
