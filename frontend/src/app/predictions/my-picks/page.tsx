import type { Metadata } from 'next'
import { loadPredictionArenaServer } from '@/lib/predictions-server'
import { MyPicksClient } from '@/components/predictions/MyPicksClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'My Picks & ET Coins Wallet',
  description: 'Track your active predictions, settled win history, and full ET Coins ledger.',
}

export default async function PredictionsMyPicksPage() {
  const initialData = await loadPredictionArenaServer()
  return <MyPicksClient initialData={initialData} />
}
