import { redirect } from 'next/navigation'
import { listAuditLogs, hasPermission } from '@esportstalks/backend'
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

  const logs = await listAuditLogs(actor, 500)

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-6">
        <h1 className="font-display text-2xl font-bold text-[#F4F1FA]">
          Audit Logs
        </h1>
        <p className="mt-1 text-xs text-[#A79EC2]">
          Every CMS create, edit, org switch, and stat verification is logged
          automatically.
        </p>
      </div>

      <AuditLogsClient logs={logs} />
    </div>
  )
}
