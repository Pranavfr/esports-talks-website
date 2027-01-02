import { NextRequest, NextResponse } from 'next/server'
import { desc, sql } from 'drizzle-orm'
import {
  auditLogs,
  getDb,
  hasPermission,
  isDatabaseConfigured,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasPermission(actor, 'view_audit')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const offset = Math.max(0, Number(req.nextUrl.searchParams.get('offset') ?? 0) || 0)
  const limit = Math.min(100, Math.max(10, Number(req.nextUrl.searchParams.get('limit') ?? 50) || 50))

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ logs: [], totalCount: 0, hasMore: false })
  }

  const db = getDb()
  const [rows, [countRow]] = await Promise.all([
    db
      .select({
        id: auditLogs.id,
        actorEmail: auditLogs.actorEmail,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ cnt: sql<number>`count(*)` }).from(auditLogs),
  ])

  const totalCount = Number(countRow?.cnt) || 0
  return NextResponse.json({
    logs: rows.map((r) => ({
      ...r,
      createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
    })),
    totalCount,
    hasMore: offset + rows.length < totalCount,
  })
}
