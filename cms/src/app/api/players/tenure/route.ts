import { NextRequest, NextResponse } from 'next/server'
import { addManualTenure } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const tenure = await addManualTenure(actor, body)
    return NextResponse.json({ ok: true, tenure })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to add history' },
      { status: 400 }
    )
  }
}
