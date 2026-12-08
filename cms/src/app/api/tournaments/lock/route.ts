import { NextRequest, NextResponse } from 'next/server'
import { toggleTournamentLock } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = (await request.json()) as {
      tournamentId: string
      locked: boolean
    }
    const updated = await toggleTournamentLock(
      actor,
      body.tournamentId,
      body.locked
    )
    return NextResponse.json({ ok: true, tournament: updated })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to toggle lock' },
      { status: 403 }
    )
  }
}
