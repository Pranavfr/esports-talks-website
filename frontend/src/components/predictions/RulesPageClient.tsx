'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, FileText, Mail, ShieldCheck } from 'lucide-react'
import { PredictionShell } from './PredictionShell'
import { SponsorSlot } from './SponsorSlot'
import type { PredictionArenaPayload } from './types'

const RULES_SECTIONS = [
  {
    num: '01',
    title: '100% Free to Play — Zero Real Money Required',
    items: [
      'EsportsTalks Predictions is strictly free to play. We NEVER charge entry fees, accept real-money deposits, sell coins, or run real-money gambling or betting.',
      'All new Predictor IDs start with 0 ET Coins. ET Coins are non-transferable, non-purchasable virtual loyalty points with zero cash value outside voluntary promotional redemptions offered by EsportsTalks.',
      'Any "Jackpot" or "Stake" market uses exclusively free virtual ET Coins earned inside the platform — never real money.',
    ],
  },
  {
    num: '02',
    title: 'Eligibility & Fair-Play Account Rules',
    items: [
      'Strictly ONE (1) Predictor ID is permitted per person. Creating duplicate/alt accounts, using disposable emails, bots, scripts, VPN farming, or coordinated abuse is strictly prohibited.',
      'Participation is void where prohibited by local laws or regulations. Users claiming rewards must comply with applicable age and regional eligibility requirements (parental/guardian consent is required for minors where applicable).',
      'EsportsTalks may freeze, ban, or restrict any account and forfeit all ET Coins or pending claims if unfair play, bug exploitation, or suspicious activity is detected.',
    ],
  },
  {
    num: '03',
    title: 'Reward Claims, Limits & Verification',
    items: [
      'Promotional rewards (such as Google Play vouchers, in-game passes/items, merch, or optional UPI payouts) are offered purely at EsportsTalks’ discretion and are subject to stock availability, minimum ET Coin thresholds, and manual team verification.',
      'Redeeming coins submits a claim request — it does not guarantee instant payout. Standard verification and fulfillment typically takes 3–7 business days (or longer during major tournament peaks).',
      'Users are solely responsible for providing accurate delivery details (Gmail, UPI ID, or Game UID). EsportsTalks is not responsible for rewards sent to incorrect details entered by the user.',
      'EsportsTalks may cap maximum claims per user/month, substitute any unavailable reward with an item of comparable value, or cancel a claim and refund virtual ET Coins if a reward becomes unavailable.',
      'Users are solely responsible for any applicable local taxes or platform fees associated with receiving a promotional reward.',
    ],
  },
  {
    num: '04',
    title: 'Live Match Errors, Delays & Voided Markets',
    items: [
      'Live esports broadcasts are subject to delays, remakes, server crashes, technical timeouts, disqualifications, and post-match official ruling changes.',
      'EsportsTalks reserves the right to lock, reopen, reschedule, correct, or void any prediction market at any time if an error, incorrect listing, stream delay, or official dispute occurs.',
      'If a market is voided, any virtual ET Coins staked on that market are returned to your wallet. No additional compensation or guaranteed payout is owed.',
    ],
  },
  {
    num: '05',
    title: 'Full Platform Discretion & Reservation of Rights',
    items: [
      'EsportsTalks reserves the sole, absolute, and final right to interpret these rules, resolve disputes, determine winning outcomes, adjust ET Coin earn rates/multipliers/reward costs, reverse coins credited due to technical bugs or typos, approve or deny any reward claim, and pause, modify, or discontinue any reward or the entire Predictions program at any time without prior notice or liability.',
      'All decisions made by the EsportsTalks team regarding markets, rankings, eligibility, anti-cheat enforcement, and reward claims are final and binding.',
      'This platform is provided "as is" without warranties of uninterrupted availability, error-free scoring, or permanent continuation of any specific reward.',
    ],
  },
  {
    num: '06',
    title: 'Non-Affiliation & Trademark Notice',
    items: [
      'EsportsTalks Predictions is an independent esports community engagement feature. It is NOT affiliated with, sponsored by, endorsed by, or administered by KRAFTON (BGMI), Riot Games (Valorant), Activision, Garena, Google LLC (Google Play), or any featured esports organizations or players unless expressly stated as an official partner.',
    ],
  },
] as const

export function RulesPageClient({
  initialData,
}: {
  initialData?: PredictionArenaPayload
}) {
  const [arena, setArena] = useState<Pick<PredictionArenaPayload, 'games' | 'profile'>>(
    initialData ?? { games: [], profile: null }
  )

  async function refresh() {
    const res = await fetch('/api/pickem/arena', { cache: 'no-store' })
    if (res.ok) setArena((await res.json()) as PredictionArenaPayload)
  }

  return (
    <PredictionShell
      games={arena.games}
      profile={arena.profile}
      onAuthChanged={refresh}
    >
      {/* CLEAR 100% FREE TO PLAY BANNER */}
      <section className="rounded-xl border border-emerald-500/35 bg-gradient-to-br from-emerald-500/12 via-[#11131C] to-[#0D0F17] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/20 text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="font-mono text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                100% Free to Play · Zero Real-Money Entry
              </p>
              <h1 className="mt-0.5 font-heading text-2xl font-extrabold text-white">
                Official Rules, Eligibility &amp; Reward Claim Policy
              </h1>
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-white/75 sm:text-sm">
                EsportsTalks does <strong>not</strong> charge real money, accept deposits, or run real-money betting. All predictions use free participation and virtual ET Coins earned exclusively inside the platform.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-3 py-1.5 font-mono text-[10px] font-bold text-emerald-200 uppercase">
            <FileText className="h-3.5 w-3.5" />
            Binding Terms
          </span>
        </div>
      </section>

      <div className="space-y-3">
        {RULES_SECTIONS.map((sec) => (
          <section
            key={sec.num}
            className="rounded-xl border border-white/[0.08] bg-[#11131C] p-4 sm:p-5"
          >
            <div className="flex items-center gap-2.5">
              <span className="rounded bg-violet-600/30 px-2 py-0.5 font-mono text-[11px] font-extrabold text-violet-300">
                {sec.num}
              </span>
              <h2 className="font-heading text-base font-extrabold text-white sm:text-lg">
                {sec.title}
              </h2>
            </div>
            <ul className="mt-3 space-y-2">
              {sec.items.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-white/75 sm:text-sm"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400/80" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <SponsorSlot variant="inline" />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#11131C] p-4">
        <div className="flex items-center gap-2 text-xs text-white/75">
          <Mail className="h-4 w-4 text-violet-400" />
          <span>
            Questions or claim support:{' '}
            <a
              href="mailto:esportstalkks@gmail.com"
              className="font-mono font-bold text-violet-300 hover:underline"
            >
              esportstalkks@gmail.com
            </a>
          </span>
        </div>
        <div className="flex gap-2">
          <Link
            href="/privacy"
            className="rounded-lg border border-white/[0.08] bg-white/5 px-3 py-1.5 font-mono text-[11px] font-bold text-white/80 hover:text-white"
          >
            Privacy Policy
          </Link>
          <Link
            href="/predictions"
            className="rounded-lg bg-violet-600 px-3 py-1.5 font-mono text-[11px] font-bold text-white hover:bg-violet-500"
          >
            Back to Arena →
          </Link>
        </div>
      </div>
    </PredictionShell>
  )
}
