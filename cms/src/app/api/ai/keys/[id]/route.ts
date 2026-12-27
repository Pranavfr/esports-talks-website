import { NextRequest, NextResponse } from 'next/server'
import { revokeAiApiKey } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const { id } = await context.params
    await revokeAiApiKey(actor, id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to revoke key'
    const status = /forbidden/i.test(msg) ? 403 : 400
    return NextResponse.json({ error: msg }, { status })
  }
}
