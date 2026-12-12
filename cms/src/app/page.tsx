import { redirect } from 'next/navigation'
import {
  getEffectivePermissions,
  getTeamActivitySummary,
  hasPermission,
  listArticlesAll,
  listCreatorsAll,
  listGamesAll,
  listLiveStreamsAdmin,
  listMediaAssets,
  listOrgsWithDetails,
  listPlayersFull,
  listTournamentsFull,
  listTransfersFull,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { DashboardWorkspace } from '@/components/dashboard-workspace'

export const dynamic = 'force-dynamic'

export default async function CmsDashboardPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const canReview = hasPermission(actor, 'review_queue')

  const [
    articles,
    tournaments,
    games,
    orgs,
    players,
    creators,
    media,
    transfers,
    liveStreams,
    activity,
  ] = await Promise.all([
    listArticlesAll(),
    listTournamentsFull(),
    listGamesAll(),
    listOrgsWithDetails(),
    listPlayersFull(),
    listCreatorsAll(),
    listMediaAssets(),
    listTransfersFull(6),
    listLiveStreamsAdmin(),
    getTeamActivitySummary(7),
  ])

  const sortedTournaments = [...tournaments].sort((a, b) => {
    const rank = (s: string) =>
      s === 'live' ? 0 : s === 'upcoming' ? 1 : s === 'draft' ? 2 : 3
    return rank(a.status) - rank(b.status)
  })

  return (
    <DashboardWorkspace
      actor={{
        displayName: actor.displayName,
        email: actor.email,
        role: actor.role,
      }}
      articles={articles}
      games={games}
      tournaments={sortedTournaments.slice(0, 5).map((t) => ({
        id: t.id,
        name: t.name,
        status: t.status,
        gameName: t.gameName,
        participantCount: t.participantCount,
        startsAt: t.startsAt ? new Date(t.startsAt).toISOString() : null,
      }))}
      transfers={transfers.slice(0, 5).map((tr) => ({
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
      liveStreams={liveStreams.slice(0, 4).map((s) => ({
        id: s.id,
        title: s.title,
        platform: s.platform,
        isLive: s.isLive,
        tournamentName: s.tournamentName,
      }))}
      counts={{
        games: games.length,
        orgs: orgs.length,
        players: players.length,
        creators: creators.length,
        tournaments: tournaments.length,
        articles: articles.length,
        media: media.length,
        pendingReviews: activity.pendingReviews,
      }}
      canReview={canReview}
      permissions={getEffectivePermissions(actor)}
      contributors={activity.contributors.map((c) => ({
        email: c.email,
        actions: c.actions,
      }))}
    />
  )
}
