import { NextRequest, NextResponse } from 'next/server'
import {
  listRankingsAdmin,
  saveRankingSnapshot,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const gameId = request.nextUrl.searchParams.get('gameId') ?? undefined
  const rankings = await listRankingsAdmin(gameId)
  return NextResponse.json({ rankings })
}

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const snapshot = await saveRankingSnapshot(actor, body)
    await triggerFrontendRevalidate()
    return NextResponse.json({ ok: true, snapshot })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to publish ranking snapshot' },
      { status: 400 }
    )
  }
}
