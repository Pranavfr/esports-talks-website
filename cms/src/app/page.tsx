import { redirect } from 'next/navigation'
import {
  getCmsDashboardSummary,
  getEffectivePermissions,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { DashboardWorkspace } from '@/components/dashboard-workspace'

export const dynamic = 'force-dynamic'

export default async function CmsDashboardPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const canReview = hasPermission(actor, 'review_queue')
  const summary = await getCmsDashboardSummary()

  return (
    <DashboardWorkspace
      actor={{
        displayName: actor.displayName,
        email: actor.email,
        role: actor.role,
      }}
      articles={summary.articles}
      games={summary.games}
      tournaments={summary.tournaments}
      transfers={summary.transfers.slice(0, 5).map((tr) => ({
        id: tr.id,
        playerIgn: tr.playerIgn,
        gameName: tr.gameName,
        fromOrgName: tr.fromLabel,
        toOrgName: tr.toLabel,
        transferType: tr.transferType,
        announcedAt: tr.announcedAt
          ? new Date(tr.announcedAt).toISOString()
          : null,
      }))}
      liveStreams={summary.liveStreams.slice(0, 4).map((s) => ({
        id: s.id,
        title: s.title,
        platform: s.platform,
        isLive: s.isLive,
        tournamentName: s.tournamentName,
      }))}
      counts={summary.counts}
      canReview={canReview}
      permissions={getEffectivePermissions(actor)}
      contributors={summary.activity.contributors.map((c) => ({
        email: c.email,
        actions: c.actions,
      }))}
    />
  )
}
