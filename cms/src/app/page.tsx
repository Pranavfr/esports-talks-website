import { redirect } from 'next/navigation'
import {
  getPublishedArticles,
  getTeamActivitySummary,
  hasPermission,
  listGamesAll,
  listMediaAssets,
  listOrgsWithDetails,
  listPlayersFull,
  listTournamentsFull,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { DashboardWorkspace } from '@/components/dashboard-workspace'

export const dynamic = 'force-dynamic'

export default async function CmsDashboardPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const [articles, tournaments, games, orgs, players, media, activity] =
    await Promise.all([
      getPublishedArticles(),
      listTournamentsFull(),
      listGamesAll(),
      listOrgsWithDetails(),
      listPlayersFull(),
      listMediaAssets(),
      getTeamActivitySummary(7),
    ])

  return (
    <>
      <DashboardWorkspace
        articles={articles}
        games={games}
        counts={{
          games: games.length,
          orgs: orgs.length,
          players: players.length,
          tournaments: tournaments.length,
          articles: articles.length,
          media: media.length,
          pendingReviews: activity.pendingReviews,
        }}
        canReview={hasPermission(actor, 'review_queue')}
        contributors={activity.contributors.map((c) => ({
          email: c.email,
          actions: c.actions,
        }))}
      />
    </>
  )
}
