import { NextRequest, NextResponse } from 'next/server'
import {
  listCreatorsAll,
  upsertCreator,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const orgId = request.nextUrl.searchParams.get('orgId') ?? undefined
  const creators = await listCreatorsAll(orgId)
  return NextResponse.json({ creators })
}

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const creator = await upsertCreator(actor, body)
    await triggerFrontendRevalidate()
    return NextResponse.json({ ok: true, creator })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save creator' },
      { status: 400 }
    )
  }
}
