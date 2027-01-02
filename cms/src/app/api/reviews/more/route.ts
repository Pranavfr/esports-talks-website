import { NextRequest, NextResponse } from 'next/server'
import { desc, eq, ne } from 'drizzle-orm'
import {
  canAccessGame,
  getDb,
  hasPermission,
  isDatabaseConfigured,
  isGameScopedRole,
  reviewQueue,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasPermission(actor, 'review_queue')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const bucket = req.nextUrl.searchParams.get('bucket') === 'resolved' ? 'resolved' : 'pending'
  const offset = Math.max(0, Number(req.nextUrl.searchParams.get('offset') ?? 0) || 0)
  const limit = Math.min(80, Math.max(10, Number(req.nextUrl.searchParams.get('limit') ?? 40) || 40))

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ items: [], hasMore: false })
  }

  const db = getDb()
  const rows = await db
    .select()
    .from(reviewQueue)
    .where(bucket === 'pending' ? eq(reviewQueue.status, 'pending') : ne(reviewQueue.status, 'pending'))
    .orderBy(desc(reviewQueue.createdAt))
    .limit(limit + 1)
    .offset(offset)

  const hasMore = rows.length > limit
  const sliced = hasMore ? rows.slice(0, limit) : rows

  const scoped =
    !isGameScopedRole(actor.role) || actor.allGamesAccess
      ? sliced
      : sliced.filter((item) => {
          const p = (item.payload ?? {}) as Record<string, unknown>
          const gid =
            (typeof p.gameId === 'string' && p.gameId) ||
            (typeof p.primaryGameId === 'string' && p.primaryGameId) ||
            null
          return canAccessGame(actor, gid)
        })

  return NextResponse.json({
    items: scoped.map((r) => ({
      ...r,
      createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
    })),
    hasMore,
  })
}
