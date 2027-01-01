import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import {
  articles,
  gameCodexCategories,
  gameCodexEntries,
  games,
  getDb,
  hasPermission,
  isDatabaseConfigured,
  liveStreams,
  orgCreators,
  orgs,
  players,
  teams,
  tournaments,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

function sanitizeRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) {
    if (v instanceof Date) {
      out[k] = v.toISOString()
    } else {
      out[k] = v
    }
  }
  return out
}

export async function GET(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (actor.role !== 'super_admin' && !hasPermission(actor, 'review_queue')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const entityType = (req.nextUrl.searchParams.get('entityType') ?? '').trim().toLowerCase()
  const entityId = (req.nextUrl.searchParams.get('entityId') ?? '').trim()

  if (!entityType || !entityId) {
    return NextResponse.json({ exists: false, current: null })
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ exists: false, current: null })
  }

  const db = getDb()
  let row: Record<string, unknown> | undefined

  try {
    switch (entityType) {
      case 'player': {
        const [r] = await db.select().from(players).where(eq(players.id, entityId)).limit(1)
        row = r as unknown as Record<string, unknown> | undefined
        break
      }
      case 'org': {
        const [r] = await db.select().from(orgs).where(eq(orgs.id, entityId)).limit(1)
        row = r as unknown as Record<string, unknown> | undefined
        break
      }
      case 'team': {
        const [r] = await db.select().from(teams).where(eq(teams.id, entityId)).limit(1)
        row = r as unknown as Record<string, unknown> | undefined
        break
      }
      case 'tournament': {
        const [r] = await db.select().from(tournaments).where(eq(tournaments.id, entityId)).limit(1)
        row = r as unknown as Record<string, unknown> | undefined
        break
      }
      case 'game': {
        const [r] = await db.select().from(games).where(eq(games.id, entityId)).limit(1)
        row = r as unknown as Record<string, unknown> | undefined
        break
      }
      case 'creator':
      case 'org_creator': {
        const [r] = await db.select().from(orgCreators).where(eq(orgCreators.id, entityId)).limit(1)
        row = r as unknown as Record<string, unknown> | undefined
        break
      }
      case 'article': {
        const [r] = await db.select().from(articles).where(eq(articles.id, entityId)).limit(1)
        row = r as unknown as Record<string, unknown> | undefined
        break
      }
      case 'live_stream':
      case 'stream': {
        const [r] = await db.select().from(liveStreams).where(eq(liveStreams.id, entityId)).limit(1)
        row = r as unknown as Record<string, unknown> | undefined
        break
      }
      case 'codex_entry': {
        const [r] = await db.select().from(gameCodexEntries).where(eq(gameCodexEntries.id, entityId)).limit(1)
        row = r as unknown as Record<string, unknown> | undefined
        break
      }
      case 'codex_category': {
        const [r] = await db.select().from(gameCodexCategories).where(eq(gameCodexCategories.id, entityId)).limit(1)
        row = r as unknown as Record<string, unknown> | undefined
        break
      }
      default:
        return NextResponse.json({ exists: false, current: null, unsupported: true })
    }
  } catch {
    return NextResponse.json({ exists: false, current: null })
  }

  if (!row) {
    return NextResponse.json({ exists: false, current: null })
  }

  return NextResponse.json({ exists: true, current: sanitizeRow(row) })
}
