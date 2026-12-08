import { NextRequest, NextResponse } from 'next/server'
import {
  deleteTournamentStage,
  triggerFrontendRevalidate,
  upsertTournamentStage,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const stage = await upsertTournamentStage(actor, body)
    await triggerFrontendRevalidate(['/'])
    return NextResponse.json({ ok: true, stage })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save stage'
    return NextResponse.json(
      { error: msg },
      { status: msg.includes('Permission denied') || msg.includes('locked') ? 403 : 400 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = request.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Stage id required' }, { status: 400 })

  try {
    const res = await deleteTournamentStage(actor, id)
    await triggerFrontendRevalidate(['/'])
    return NextResponse.json(res)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to delete stage'
    return NextResponse.json(
      { error: msg },
      { status: msg.includes('Permission denied') || msg.includes('locked') ? 403 : 400 }
    )
  }
}
