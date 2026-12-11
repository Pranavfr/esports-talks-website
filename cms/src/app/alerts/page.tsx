import { redirect } from 'next/navigation'
import { getAlertsAdminDashboard } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { AlertsManager } from '@/components/alerts-manager'

export const dynamic = 'force-dynamic'

export default async function CmsAlertsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (actor.role !== 'super_admin') {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
        Super Admin access required to broadcast CMS alerts or configure
        automated notification rules.
      </div>
    )
  }

  const dashboard = await getAlertsAdminDashboard(actor)

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-4 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2] sm:text-xs">
          Super Admin Control / Communications
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold leading-tight text-[#F4F1FA] sm:text-[32px]">
          Alerts &amp; Automated Notifications
        </h1>
        <p className="mt-1.5 text-xs text-[#A79EC2] sm:text-sm">
          Send announcements or reminders to specific CMS users, role groups, or
          the entire team, and toggle automated alert triggers.
        </p>
      </div>

      <AlertsManager
        initialRules={dashboard.rules}
        initialCampaigns={dashboard.campaigns}
        recipients={dashboard.recipients}
      />
    </div>
  )
}
