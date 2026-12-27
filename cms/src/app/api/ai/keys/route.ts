import { NextRequest, NextResponse } from 'next/server'
import { createAiApiKey, listAiApiKeys } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const keys = await listAiApiKeys(actor)
    return NextResponse.json({ ok: true, keys })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to list keys' },
      { status: 400 }
    )
  }
}

export async function POST(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const body = (await req.json().catch(() => ({}))) as { label?: string }
    const created = await createAiApiKey(actor, body.label || 'Personal AI Key')
    return NextResponse.json({ ok: true, ...created })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create key' },
      { status: 400 }
    )
  }
}
