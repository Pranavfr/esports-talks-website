import { NextRequest, NextResponse } from 'next/server'
import { upsertGame, triggerFrontendRevalidate } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const saved = await upsertGame(actor, body)
    await triggerFrontendRevalidate(['/', `/${saved?.slug ?? ''}`])
    return NextResponse.json({ ok: true, game: saved })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Validation failed' },
      { status: 400 }
    )
  }
}
