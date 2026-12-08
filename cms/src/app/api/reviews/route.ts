import { NextRequest, NextResponse } from 'next/server'
import {
  listReviewQueue,
  processReviewQueueItem,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function GET() {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const items = await listReviewQueue(actor)
    return NextResponse.json({ items })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Forbidden' },
      { status: 403 }
    )
  }
}

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const updated = await processReviewQueueItem(actor, body)
    await triggerFrontendRevalidate(['/', '/news'])
    return NextResponse.json({ ok: true, item: updated })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to review item'
    return NextResponse.json(
      { error: msg },
      { status: msg.includes('Permission denied') ? 403 : 400 }
    )
  }
}
