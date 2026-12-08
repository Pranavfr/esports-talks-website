import { NextRequest, NextResponse } from 'next/server'
import {
  recalculateTournamentStandingsFromMatches,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = (await request.json()) as { tournamentId?: string }
    if (!body.tournamentId) {
      return NextResponse.json(
        { error: 'tournamentId is required' },
        { status: 400 }
      )
    }
    const res = await recalculateTournamentStandingsFromMatches(
      actor,
      body.tournamentId
    )
    await triggerFrontendRevalidate(['/'])
    return NextResponse.json(res)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to recalculate standings'
    return NextResponse.json(
      { error: msg },
      { status: msg.includes('Permission denied') || msg.includes('locked') ? 403 : 400 }
    )
  }
}
