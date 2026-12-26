import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { Coins, Flame, Gift, Sparkles, Trophy } from 'lucide-react'
import {
  getPickemArenaData,
  getPredictorProfile,
  PREDICTOR_COOKIE_NAME,
  verifyPredictorToken,
} from '@esportstalks/backend'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { PickemArenaClient } from '@/components/pickem/PickemArenaClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Predictions & ET Coins Arena',
  description:
    'Predict live esports matches for free, earn ET Coins, stake on Jackpot calls, and redeem vouchers or Royal Pass rewards.',
}

export default async function PickemPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get(PREDICTOR_COOKIE_NAME)?.value
  const userId = verifyPredictorToken(token)

  const [arena, profile] = await Promise.all([
    getPickemArenaData(userId),
    userId ? getPredictorProfile(userId) : Promise.resolve(null),
  ])

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 pt-24 pb-12 sm:px-6">
      <PageBackdrop src="/Triumphant Purple Esports Arena.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Predictions' }]} />
      </div>

      {/* HERO */}
      <header className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
        />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Live Predictions &amp; ET Coins
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            EsportsTalks Prediction Arena
          </h1>
          <p className="mt-1.5 text-sm text-white/75 sm:text-base">
            Predict drop fights, Chicken Dinners, match MVPs, and tournament winners for free—earn ET Coins and redeem rewards.
          </p>
        </div>

        <div className="relative mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
              <Coins className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              1. Free Calls → Earn ET Coins
            </div>
            <p className="mt-1 text-xs text-white/65">
              Zero real-money deposits. Pick winners on live matchday questions to build your ET Coins wallet.
            </p>
          </div>
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
              <Flame className="h-4 w-4 text-amber-300" aria-hidden="true" />
              2. Stake on Jackpot Pools
            </div>
            <p className="mt-1 text-xs text-white/65">
              Bet your earned ET Coins on high-multiplier Jackpot predictions for 2x–5x coin payouts.
            </p>
          </div>
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
              <Gift className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              3. Redeem Rewards
            </div>
            <p className="mt-1 text-xs text-white/65">
              Exchange ET Coins for Google Play vouchers, BGMI Royal Pass, or UPI cashouts.
            </p>
          </div>
        </div>
      </header>

      <PickemArenaClient
        initialData={{
          ...arena,
          profile,
        }}
      />
    </div>
  )
}
