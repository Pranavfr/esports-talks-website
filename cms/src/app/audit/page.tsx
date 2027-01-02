import { redirect } from 'next/navigation'
import { desc } from 'drizzle-orm'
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

  // Lightweight metadata only — beforeData/afterData/payload are fetched on demand when clicking Diff
  const logs = isDatabaseConfigured()
    ? await getDb()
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
        .limit(250)
    : []

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-6">
        <h1 className="font-display text-2xl font-bold text-[#F4F1FA]">
          Audit Logs
        </h1>
        <p className="mt-1 text-xs text-[#9A96A8]">
          Every CMS create, edit, MCP command, org switch, and stat verification is logged. Field diffs load on demand when you click Diff.
        </p>
      </div>

      <AuditLogsClient logs={logs} />
    </div>
  )
}
