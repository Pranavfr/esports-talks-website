import { redirect } from 'next/navigation'
import { getAlertsAdminDashboard, hasPermission } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { AlertsPageTabs } from '@/components/alerts-page-tabs'

export const dynamic = 'force-dynamic'

export default async function CmsAlertsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  // Contributors & editors view their alerts directly inside My Activity
  if (actor.role !== 'super_admin' && !hasPermission(actor, 'send_alerts')) {
    redirect('/activity')
  }

  const dashboard = await getAlertsAdminDashboard(actor)

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8] sm:text-xs">
          Super Admin Control / Communications
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold leading-tight text-[#F4F1FA] sm:text-[32px]">
          Alerts &amp; Automated Notifications
        </h1>
        <p className="mt-1.5 text-xs text-[#9A96A8] sm:text-sm">
          Send announcements or reminders to specific CMS users, role groups, or
          the entire team, and toggle automated alert triggers.
        </p>
      </div>

      <AlertsPageTabs
        initialRules={dashboard.rules}
        initialCampaigns={dashboard.campaigns}
        recipients={dashboard.recipients}
        games={dashboard.games ?? []}
      />
    </div>
  )
}
