import { NextRequest, NextResponse } from 'next/server'
import {
  listLiveStreamsAdmin,
  upsertLiveStream,
  deleteLiveStream,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function GET() {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const streams = await listLiveStreamsAdmin()
  return NextResponse.json({ streams })
}

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const stream = await upsertLiveStream(actor, body)
    await triggerFrontendRevalidate()
    return NextResponse.json({ ok: true, stream })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save live stream' },
      { status: 400 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = request.nextUrl.searchParams.get('id')
  if (!id) {
    return NextResponse.json({ error: 'Stream id required' }, { status: 400 })
  }

  try {
    await deleteLiveStream(actor, id)
    await triggerFrontendRevalidate()
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete stream' },
      { status: 403 }
    )
  }
}
