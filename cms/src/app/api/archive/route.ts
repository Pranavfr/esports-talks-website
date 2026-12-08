import { NextRequest, NextResponse } from 'next/server'
import { archiveEntity, triggerFrontendRevalidate } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const result = await archiveEntity(actor, body)
    await triggerFrontendRevalidate()
    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update archive state' },
      { status: 403 }
    )
  }
}
