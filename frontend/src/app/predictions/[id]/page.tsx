import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { loadPredictionArenaServer } from '@/lib/predictions-server'
import { MarketDetailClient } from '@/components/predictions/MarketDetailClient'
import { buildPageMetadata } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildPageMetadata({
  title: 'Prediction Market',
  description:
    'Deep prediction market breakdown, community sentiment split, and ET Coins pick slip.',
  path: '/predictions',
})

export default async function PredictionMarketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const arena = await loadPredictionArenaServer()
  const contest = arena.contests.find((c) => c.id === id)
  if (!contest) notFound()

  const related = arena.contests
    .filter(
      (c) =>
        c.id !== contest.id &&
        (c.tournamentId && c.tournamentId === contest.tournamentId
          ? true
          : c.gameSlug === contest.gameSlug)
    )
    .slice(0, 4)

  return (
    <MarketDetailClient
      initialContest={contest}
      related={related}
      initialUserVote={arena.userVotes[contest.id] ?? null}
      games={arena.games}
      leaderboard={arena.leaderboard.slice(0, 5)}
      initialProfile={arena.profile}
    />
  )
}
