import { NextResponse } from 'next/server'
import { desc } from 'drizzle-orm'
import {
  adminUsers,
  auditLogs,
  cmsAiKeys,
  getDb,
  hasPermission,
  isDatabaseConfigured,
  reviewQueue,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

function csvEscape(v: unknown): string {
  const s = String(v ?? '')
  return `"${s.replaceAll('"', '""')}"`
}

export async function GET() {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (
    actor.role !== 'super_admin' &&
    actor.role !== 'managing_editor' &&
    actor.role !== 'team_coordinator' &&
    !hasPermission(actor, 'view_team_analytics') &&
    !hasPermission(actor, 'manage_users')
  ) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'DB not configured' }, { status: 500 })

  const db = getDb()
  const now = Date.now()
  const ms7d = now - 7 * 86400_000
  const ms30d = now - 30 * 86400_000

  const [users, audits, queue, keys] = await Promise.all([
    db.select().from(adminUsers),
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(2000),
    db.select().from(reviewQueue).limit(2000),
    db.select().from(cmsAiKeys),
  ])

  const header = [
    'Name',
    'Username',
    'Email',
    'Role',
    'Active',
    'DirectPublish',
    'Edits7d',
    'Edits30d',
    'Approved',
    'Rejected',
    'Returned',
    'Pending',
    'ApprovalRate%',
    'MCPCalls',
    'LastLogin',
  ]

  const rows = users.map((u) => {
    const email = u.email.toLowerCase()
    const ua = audits.filter((a) => (a.actorEmail || '').toLowerCase() === email)
    const d7 = ua.filter((a) => new Date(a.createdAt).getTime() >= ms7d).length
    const d30 = ua.filter((a) => new Date(a.createdAt).getTime() >= ms30d).length
    const uq = queue.filter((q) => (q.submittedByEmail || '').toLowerCase() === email)
    const approved = uq.filter((q) => q.status === 'approved').length
    const rejected = uq.filter((q) => q.status === 'rejected').length
    const returned = uq.filter((q) => q.status === 'returned').length
    const pending = uq.filter((q) => q.status === 'pending').length
    const rev = approved + rejected + returned
    const rate = rev > 0 ? Math.round((approved / rev) * 100) : ''
    const mcpCalls = keys
      .filter((k) => (k.ownerEmail || '').toLowerCase() === email)
      .reduce((s, k) => s + (k.usageCount ?? 0), 0)

    return [
      u.publicName || u.displayName,
      u.displayName,
      u.email,
      u.role,
      u.isActive ? 'Yes' : 'No',
      u.canPublishDirectly && !u.requireApproval ? 'Yes' : 'No',
      d7,
      d30,
      approved,
      rejected,
      returned,
      pending,
      rate,
      mcpCalls,
      u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : '',
    ]
      .map(csvEscape)
      .join(',')
  })

  const csv = [header.join(','), ...rows].join('\r\n')
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="esportstalks-contributors-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  })
}
