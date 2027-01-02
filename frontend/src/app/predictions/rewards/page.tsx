import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { loadPredictionArenaServer } from '@/lib/predictions-server'
import { RewardsStoreClient } from '@/components/predictions/RewardsStoreClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildPageMetadata({
  title: 'ET Coins Rewards Store',
  description: 'Redeem earned ET Coins for Google Play vouchers, BGMI Royal Pass, UPI payouts, and sponsor drops.',
  path: '/predictions/rewards',
})

export default async function PredictionsRewardsPage() {
  const initialData = await loadPredictionArenaServer()
  return <RewardsStoreClient initialData={initialData} />
}
