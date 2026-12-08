import { NextRequest, NextResponse } from 'next/server'
import { removeTournamentParticipant } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = (await request.json()) as {
      tournamentId: string
      teamId: string
    }
    const result = await removeTournamentParticipant(
      actor,
      body.tournamentId,
      body.teamId
    )
    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Remove failed' },
      { status: 400 }
    )
  }
}
