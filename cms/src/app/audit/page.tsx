import { redirect } from 'next/navigation'
import { desc, sql } from 'drizzle-orm'
import {
  auditLogs,
  getDb,
  hasPermission,
  isDatabaseConfigured,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { AuditLogsClient } from '@/components/audit-logs-client'

export const dynamic = 'force-dynamic'

export default async function CmsAuditPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'view_audit')) {
    return (
      <div className="rounded-xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
        Audit logs require Super Admin or Managing Editor access.
      </div>
    )
  }

  // Initial load: only 50 lightweight metadata rows — older rows load on scroll, diffs load on click
  let logs: {
    id: string
    actorEmail: string
    action: string
    entityType: string
    entityId: string | null
    createdAt: Date | string
  }[] = []
  let totalCount = 0

  if (isDatabaseConfigured()) {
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
        .limit(50),
      db.select({ cnt: sql<number>`count(*)` }).from(auditLogs),
    ])
    logs = rows
    totalCount = Number(countRow?.cnt) || rows.length
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-6">
        <h1 className="font-display text-2xl font-bold text-[#F4F1FA]">
          Audit Logs
        </h1>
        <p className="mt-1 text-xs text-[#9A96A8]">
          Showing the latest 50 events first ({totalCount.toLocaleString()} total in database). Older events load automatically as you scroll deeper, and Diff payloads load only on click.
        </p>
      </div>

      <AuditLogsClient logs={logs} initialTotalCount={totalCount} />
    </div>
  )
}
