import { NextRequest, NextResponse } from 'next/server'
import { revokeAiApiKey, updateAiKeyRateLimit } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const { id } = await context.params
    const body = (await req.json().catch(() => ({}))) as {
      rateLimitPerMin?: number | null
    }
    const rawLimit = body.rateLimitPerMin
    const normalized =
      rawLimit === null || rawLimit === undefined || String(rawLimit) === ''
        ? null
        : Number(rawLimit)
    const updated = await updateAiKeyRateLimit(actor, id, normalized)
    return NextResponse.json(updated)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to update rate limit'
    const status = /forbidden/i.test(msg) ? 403 : 400
    return NextResponse.json({ error: msg }, { status })
  }
}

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
