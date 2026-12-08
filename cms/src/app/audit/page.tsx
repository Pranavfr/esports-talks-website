import { redirect } from 'next/navigation'
import { listAuditLogs, hasPermission } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'

export const dynamic = 'force-dynamic'

export default async function CmsAuditPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'view_audit')) {
    return (
      <CmsShell email={actor.email} role={actor.role}>
        <div className="rounded-2xl border border-rose-500/30 bg-rose-950/25 p-6 text-sm text-rose-200">
          Audit logs require Super Admin or Managing Editor access.
        </div>
      </CmsShell>
    )
  }

  const logs = await listAuditLogs(actor, 100)

  return (
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-white">Audit Logs</h1>
          <p className="text-xs text-purple-200/70">
            Every CMS create, edit, org switch, and stat verification is
            logged automatically.
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-purple-500/20 bg-[#100822]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-purple-500/20 bg-purple-950/35 text-[11px] font-bold uppercase text-purple-300">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-500/10">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-2.5 text-purple-300/70">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-white">
                    {log.actorEmail}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-purple-300">
                    {log.action}
                  </td>
                  <td className="px-4 py-2.5 text-purple-200/80">
                    {log.entityType}
                    {log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </CmsShell>
  )
}
