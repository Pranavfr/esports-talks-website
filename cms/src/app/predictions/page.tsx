import { redirect } from 'next/navigation'
import { getCmsPickemDashboard, hasPermission } from '@esportstalks/backend'
import { PredictionsManager } from '@/components/predictions-manager'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function CmsPredictionsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const canManage =
    hasPermission(actor, 'manage_tournaments') ||
    hasPermission(actor, 'manage_articles')

  if (!canManage) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
        Access denied: your role does not allow managing Predictions &amp; ET Coins.
      </div>
    )
  }

  const data = await getCmsPickemDashboard()
  return <PredictionsManager initialData={data} />
}
