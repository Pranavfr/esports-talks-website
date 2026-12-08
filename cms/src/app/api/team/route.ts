import { NextRequest, NextResponse } from 'next/server'
import { upsertAdminUser, deleteAdminUser } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const member = await upsertAdminUser(actor, body)
    return NextResponse.json({ ok: true, member })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save team member' },
      { status: 403 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = request.nextUrl.searchParams.get('id')
  if (!id) {
    return NextResponse.json({ error: 'Member id required' }, { status: 400 })
  }

  try {
    await deleteAdminUser(actor, id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to remove team member' },
      { status: 403 }
    )
  }
}
