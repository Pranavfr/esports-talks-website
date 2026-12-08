import { NextRequest, NextResponse } from 'next/server'
import {
  upsertNavigationItem,
  deleteNavigationItem,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const item = await upsertNavigationItem(actor, body)
    await triggerFrontendRevalidate()
    return NextResponse.json({ ok: true, item })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save navigation link' },
      { status: 400 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = request.nextUrl.searchParams.get('id')
  if (!id) {
    return NextResponse.json({ error: 'Nav item id required' }, { status: 400 })
  }

  try {
    await deleteNavigationItem(actor, id)
    await triggerFrontendRevalidate()
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete navigation link' },
      { status: 403 }
    )
  }
}
