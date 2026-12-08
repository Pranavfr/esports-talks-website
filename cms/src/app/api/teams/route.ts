import { NextRequest, NextResponse } from 'next/server'
import {
  deleteTeam,
  triggerFrontendRevalidate,
  upsertTeam,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const saved = await upsertTeam(actor, body)
    await triggerFrontendRevalidate(['/'])
    return NextResponse.json({ ok: true, team: saved })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Validation failed' },
      { status: 400 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = (await request.json().catch(() => null)) as { id?: string } | null
    if (!body?.id) {
      return NextResponse.json({ error: 'Team id is required' }, { status: 400 })
    }
    const res = await deleteTeam(actor, body.id)
    await triggerFrontendRevalidate(['/'])
    return NextResponse.json(res)
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Delete failed' },
      { status: 400 }
    )
  }
}
