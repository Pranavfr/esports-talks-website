import { redirect } from 'next/navigation'
import { and, desc, eq, gte, inArray } from 'drizzle-orm'
import {
  adminUsers,
  auditLogs,
  cmsNotifications,
  contributorApplications,
  games,
  getCmsDashboardSummary,
  getDb,
  getEffectivePermissions,
  hasPermission,
  isDatabaseConfigured,
  isGameScopedRole,
  reviewQueue,
  ROLE_DESCRIPTIONS,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { DashboardWorkspace } from '@/components/dashboard-workspace'
import { RoleDashboard } from '@/components/role-dashboard'

export const dynamic = 'force-dynamic'

export default async function CmsDashboardPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const canReview = hasPermission(actor, 'review_queue')
  const permissions = getEffectivePermissions(actor)
  const summary = await getCmsDashboardSummary()

  // Non-super-admin roles get a tailored, permission-aware "Focus Next" dashboard
  if (actor.role !== 'super_admin') {
    const email = actor.email.toLowerCase()
    const since7d = new Date(Date.now() - 7 * 86400_000)

    let totpEnabled = false
    let assignedGames: { id: string; name: string; shortName: string }[] = []
    let myStats = { pending: 0, approved: 0, returned: 0, unreadNotifications: 0, edits7d: 0 }
    let queueCounts = { pendingReviews: 0, pendingApplications: 0 }
    let displayName = actor.displayName

    if (isDatabaseConfigured()) {
      const db = getDb()
      const [[uRow], myQueue, myAudits, unreadRows, assignedRows, allPendingQ, pendingApps] =
        await Promise.all([
          db
            .select({ publicName: adminUsers.publicName, totpEnabled: adminUsers.totpEnabled })
            .from(adminUsers)
            .where(eq(adminUsers.email, email))
            .limit(1),
          db
            .select({ status: reviewQueue.status })
            .from(reviewQueue)
            .where(eq(reviewQueue.submittedByEmail, email)),
          db
            .select({ id: auditLogs.id })
            .from(auditLogs)
            .where(and(eq(auditLogs.actorEmail, email), gte(auditLogs.createdAt, since7d))),
          db
            .select({ id: cmsNotifications.id })
            .from(cmsNotifications)
            .where(and(eq(cmsNotifications.recipientEmail, email), eq(cmsNotifications.isRead, false))),
          actor.assignedGameIds.length > 0
            ? db
                .select({ id: games.id, name: games.name, shortName: games.shortName })
                .from(games)
                .where(inArray(games.id, actor.assignedGameIds))
            : Promise.resolve([]),
          canReview
            ? db
                .select({ id: reviewQueue.id })
                .from(reviewQueue)
                .where(eq(reviewQueue.status, 'pending'))
                .orderBy(desc(reviewQueue.createdAt))
            : Promise.resolve([]),
          hasPermission(actor, 'manage_applications')
            ? db
                .select({ id: contributorApplications.id })
                .from(contributorApplications)
                .where(eq(contributorApplications.status, 'pending'))
            : Promise.resolve([]),
        ])

      displayName = uRow?.publicName || actor.displayName
      totpEnabled = Boolean(uRow?.totpEnabled)
      assignedGames = assignedRows
      myStats = {
        pending: myQueue.filter((q) => q.status === 'pending').length,
        approved: myQueue.filter((q) => q.status === 'approved').length,
        returned: myQueue.filter((q) => q.status === 'returned').length,
        unreadNotifications: unreadRows.length,
        edits7d: myAudits.length,
      }
      queueCounts = {
        pendingReviews: allPendingQ.length,
        pendingApplications: pendingApps.length,
      }
    }

    const roleMeta = ROLE_DESCRIPTIONS[actor.role] ?? {
      label: actor.role.replace(/_/g, ' '),
      summary: 'Manage esports data for your assigned scope.',
    }

    return (
      <RoleDashboard
        name={displayName}
        email={actor.email}
        roleLabel={roleMeta.label}
        roleSummary={roleMeta.summary}
        requireApproval={Boolean(actor.requireApproval)}
        canPublishDirectly={actor.canPublishDirectly}
        totpEnabled={totpEnabled}
        allGamesAccess={Boolean(actor.allGamesAccess)}
        isGameScoped={isGameScopedRole(actor.role)}
        assignedGames={assignedGames}
        permissions={permissions}
        myStats={myStats}
        queueCounts={queueCounts}
        liveTournaments={summary.tournaments.slice(0, 6).map((t) => ({
          id: t.id,
          name: t.name,
          status: t.status,
          gameName: t.gameName,
        }))}
        recentTransfers={summary.transfers.slice(0, 5).map((tr) => ({
          id: tr.id,
          playerIgn: tr.playerIgn,
          gameName: tr.gameName,
          fromLabel: tr.fromLabel,
          toLabel: tr.toLabel,
        }))}
      />
    )
  }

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
      permissions={permissions}
      contributors={summary.activity.contributors.map((c) => ({
        email: c.email,
        actions: c.actions,
      }))}
    />
  )
}
