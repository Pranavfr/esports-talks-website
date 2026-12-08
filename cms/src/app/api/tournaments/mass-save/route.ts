import { NextRequest, NextResponse } from 'next/server'
import {
  massSaveTournamentDesk,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const result = await massSaveTournamentDesk(actor, body)
    await triggerFrontendRevalidate(['/'])
    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Mass save failed' },
      { status: 400 }
    )
  }
}
