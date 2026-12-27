import { NextRequest, NextResponse } from 'next/server'
import {
  applyAiImport,
  previewAiImport,
  type AiImportEntityType,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const body = (await req.json()) as {
      mode?: 'preview' | 'apply'
      entityType?: AiImportEntityType
      items?: Record<string, unknown>[]
    }
    const entityType = body.entityType
    if (!entityType || !['org', 'player', 'creator', 'team', 'tournament'].includes(entityType)) {
      return NextResponse.json(
        { error: 'Invalid entityType. Use org, player, creator, team, or tournament.' },
        { status: 400 }
      )
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: 'items must be a non-empty JSON array.' },
        { status: 400 }
      )
    }

    if (body.mode === 'apply') {
      const result = await applyAiImport(actor, entityType, body.items)
      return NextResponse.json({ ok: true, ...result })
    }

    const preview = await previewAiImport(actor, entityType, body.items)
    return NextResponse.json({ ok: true, ...preview })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'AI Import failed' },
      { status: 400 }
    )
  }
}
