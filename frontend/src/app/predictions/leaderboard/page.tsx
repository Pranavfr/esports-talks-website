import type { Metadata } from 'next'
import { loadPredictionArenaServer } from '@/lib/predictions-server'
import { LeaderboardPageClient } from '@/components/predictions/LeaderboardPageClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Predictor Leaderboard',
  description: 'Top esports predictors ranked by ET Coins earned, accuracy, and win streak.',
}

export default async function PredictionsLeaderboardPage() {
  const initialData = await loadPredictionArenaServer()
  return <LeaderboardPageClient initialData={initialData} />
}
