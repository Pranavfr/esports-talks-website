import { redirect } from 'next/navigation'
import { listAuditLogs, hasPermission } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function CmsAuditPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'view_audit')) {
    return (
      <>
        <div className="rounded-xl border border-[#B3223A] bg-[#FBE0E4] p-6 text-sm font-semibold text-[#B3223A]">
          Audit logs require Super Admin or Managing Editor access.
        </div>
      </>
    )
  }

  const logs = await listAuditLogs(actor, 100)

  return (
    <>
      <div className="space-y-6">
        <div className="rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-6">
          <h1 className="font-display text-2xl font-bold text-[#1A1233]">
            Audit Logs
          </h1>
          <p className="mt-1 text-xs text-[#5C5575]">
            Every CMS create, edit, org switch, and stat verification is logged
            automatically.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#DCD6EC] bg-[#FFFFFF]">
          <table className="w-full text-left text-xs">
            <thead className="border-b-2 border-[#DCD6EC] bg-[#F5F3FA] text-[11px] font-bold uppercase tracking-wider text-[#1A1233]">
              <tr>
                <th className="px-4 py-3.5">Timestamp</th>
                <th className="px-4 py-3.5">Actor</th>
                <th className="px-4 py-3.5">Action</th>
                <th className="px-4 py-3.5">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCD6EC]">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#F5F3FA]">
                  <td className="px-4 py-3 font-mono text-[11px] text-[#5C5575]">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#1A1233]">
                    {log.actorEmail}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded border border-[#6B2CD9] bg-[#F5F3FA] px-2 py-0.5 font-mono text-[11px] font-bold text-[#6B2CD9]">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#1A1233]">
                    {log.entityType}
                    {log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
