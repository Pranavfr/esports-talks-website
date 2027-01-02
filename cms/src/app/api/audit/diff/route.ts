import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import {
  auditLogs,
  getDb,
  hasPermission,
  isDatabaseConfigured,
  reviewQueue,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = req.nextUrl.searchParams.get('id')?.trim()
  if (!id) {
    return NextResponse.json({ error: 'Audit log id is required' }, { status: 400 })
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 500 })
  }

  const db = getDb()
  const [row] = await db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.id, id))
    .limit(1)

  if (!row) {
    return NextResponse.json({ error: 'Audit log entry not found' }, { status: 404 })
  }

  const canViewAll =
    actor.role === 'super_admin' ||
    hasPermission(actor, 'view_audit') ||
    hasPermission(actor, 'view_team_analytics')
  const isOwner =
    row.actorEmail.toLowerCase() === actor.email.toLowerCase() ||
    (actor.id && row.actorId === actor.id)

  if (!canViewAll && !isOwner) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let afterData = (row.afterData ?? null) as Record<string, unknown> | null

  if (row.entityType === 'review_queue' && row.entityId) {
    const [rev] = await db
      .select({
        status: reviewQueue.status,
        sourceUrl: reviewQueue.sourceUrl,
        payload: reviewQueue.payload,
      })
      .from(reviewQueue)
      .where(eq(reviewQueue.id, row.entityId))
      .limit(1)
    if (rev) {
      afterData = {
        ...(afterData ?? {}),
        reviewStatus: rev.status,
        sourceUrl: rev.sourceUrl,
        payload: afterData?.payload ?? rev.payload,
      }
    }
  }

  return NextResponse.json({
    log: {
      id: row.id,
      actorEmail: row.actorEmail,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      beforeData: row.beforeData ?? null,
      afterData,
      details: row.details ?? {},
      createdAt:
        row.createdAt instanceof Date
          ? row.createdAt.toISOString()
          : String(row.createdAt),
      canRevert:
        Boolean(row.beforeData) &&
        Boolean(row.entityId) &&
        ['admin_user', 'player', 'org', 'team', 'tournament', 'game'].includes(
          row.entityType
        ),
    },
  })
}
