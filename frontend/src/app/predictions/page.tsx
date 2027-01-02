import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { loadPredictionArenaServer } from '@/lib/predictions-server'
import { FantasyLobbyClient } from '@/components/predictions/FantasyLobbyClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildPageMetadata({
  title: 'Predictions & Fantasy Arena',
  description: 'Live multi-game esports predictions, free ET Coins earning, Jackpot pools, leaderboards, and rewards store.',
  path: '/predictions',
})

export default async function PredictionsPage({
  searchParams,
}: {
  searchParams: Promise<{ game?: string }>
}) {
  const { game } = await searchParams
  const initialData = await loadPredictionArenaServer()
  return <FantasyLobbyClient initialData={initialData} initialGame={game ?? 'all'} />
}
