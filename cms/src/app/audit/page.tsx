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
        <div className="rounded-xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
          Audit logs require Super Admin or Managing Editor access.
        </div>
      </>
    )
  }

  const logs = await listAuditLogs(actor, 100)

  return (
    <>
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

        <div className="overflow-x-auto rounded-xl border border-[#3B315E] bg-[#130F21]">
          <table className="w-full text-left text-xs">
            <thead className="border-b-2 border-[#3B315E] bg-[#1A142D] text-[11px] font-bold uppercase tracking-wider text-[#F4F1FA]">
              <tr>
                <th className="px-4 py-3.5">Timestamp</th>
                <th className="px-4 py-3.5">Actor</th>
                <th className="px-4 py-3.5">Action</th>
                <th className="px-4 py-3.5">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3B315E]">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#1E1734]">
                  <td className="px-4 py-3 font-mono text-[11px] text-[#A79EC2]">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#F4F1FA]">
                    {log.actorEmail}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded border border-[#6B2CD9] bg-[#1A142D] px-2 py-0.5 font-mono text-[11px] font-bold text-[#C4B5FD]">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#F4F1FA]">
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
