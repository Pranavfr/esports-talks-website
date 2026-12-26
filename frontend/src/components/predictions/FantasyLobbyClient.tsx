'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Crown,
  Flame,
  Gamepad2,
  Gift,
  Lock,
  RefreshCw,
  Search,
  Shield,
  Ticket,
  Trophy,
  X,
} from 'lucide-react'
import { PredictionShell } from './PredictionShell'
import { SponsorSlot } from './SponsorSlot'
import {
  formatLockLabel,
  formatQuestionType,
  type PickemContestItem,
  type PickemOptionItem,
  type PredictionArenaPayload,
} from './types'

interface QueuedPick {
  contest: PickemContestItem
  option: PickemOptionItem
}

const MARKET_TYPES = [
  { id: 'all', label: 'All Types' },
  { id: 'drop_fight', label: 'Drop Fight' },
  { id: 'match_winner', label: 'WWCD' },
  { id: 'table_topper', label: 'Table #1' },
  { id: 'match_mvp', label: 'Match MVP' },
  { id: 'day_mvp', label: 'Day MVP' },
  { id: 'tournament_winner', label: 'Champion' },
] as const

const MULTI_GAME_FORMAT_PREVIEW = [
  {
    game: 'BGMI',
    title: 'Hot-Drop Fight Winner · Erangel Pochinki',
    mode: 'FREE · +150 COINS',
    accent: '#F59E0B',
  },
  {
    game: 'BGMI',
    title: 'Match Winner Chicken Dinner (WWCD)',
    mode: 'JACKPOT · 3X POT',
    accent: '#10B981',
  },
  {
    game: 'Valorant',
    title: 'Map 1 Winner & Opening Pistol Round',
    mode: 'FREE · +120 COINS',
    accent: '#F43F5E',
  },
  {
    game: 'CODM',
    title: 'Grand Finals MVP Fragger Call',
    mode: 'JACKPOT · 2X POT',
    accent: '#38BDF8',
  },
]

function formatInrCompact(inr: number, usd: number) {
  if (inr > 0) {
    if (inr >= 10_000_000) return `₹${(inr / 10_000_000).toFixed(1)}Cr`
    if (inr >= 100_000) return `₹${(inr / 100_000).toFixed(1)}L`
    return `₹${inr.toLocaleString('en-IN')}`
  }
  if (usd > 0) return `$${usd.toLocaleString('en-US')}`
  return 'TBA'
}

export function FantasyLobbyClient({
  initialData,
  initialGame = 'all',
}: {
  initialData: PredictionArenaPayload
  initialGame?: string
}) {
  const [arena, setArena] = useState<PredictionArenaPayload>(initialData)
  const [gameSlug, setGameSlug] = useState<string>(initialGame || 'all')
  const [statusTab, setStatusTab] = useState<'active' | 'free' | 'jackpot' | 'settled'>('active')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [syncing, setSyncing] = useState(false)

  // Persistent Pick Slip state
  const [queued, setQueued] = useState<QueuedPick | null>(null)
  const [stakeInput, setStakeInput] = useState<number>(50)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)

  // Auth modal control passed into shell
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register')

  const user = arena.profile?.user ?? null

  function notify(text: string, error = false) {
    setToast({ text, error })
    setTimeout(() => setToast(null), 4000)
  }

  async function refreshArena() {
    setSyncing(true)
    try {
      const res = await fetch('/api/pickem/arena', { cache: 'no-store' })
      if (res.ok) {
        const json = (await res.json()) as PredictionArenaPayload
        setArena(json)
      }
    } finally {
      setSyncing(false)
    }
  }

  function handleSelectOption(contest: PickemContestItem, option: PickemOptionItem) {
    if (contest.status !== 'open') return
    const existingStake = arena.userVotes[contest.id]?.stakeCoins
    setQueued({ contest, option })
    setStakeInput(
      contest.mode === 'jackpot'
        ? existingStake && existingStake >= contest.minStake
          ? existingStake
          : contest.minStake
        : 0
    )
  }

  async function handleConfirmPick() {
    if (!queued) return
    if (!user) {
      setAuthMode('register')
      setAuthOpen(true)
      return
    }
    const { contest, option } = queued
    const stakeCoins = contest.mode === 'jackpot' ? stakeInput : 0
    setSubmitting(true)
    try {
      const res = await fetch('/api/pickem/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contestId: contest.id,
          optionId: option.id,
          stakeCoins,
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Could not confirm pick')
      await refreshArena()
      setQueued(null)
      notify(
        contest.mode === 'jackpot'
          ? `Locked ${option.label} with ${stakeCoins} ET Coins!`
          : `Locked ${option.label} for free (+${contest.rewardCoins} ET Coins on win)`
      )
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to lock pick', true)
    } finally {
      setSubmitting(false)
    }
  }

  const filteredContests = useMemo(() => {
    const q = search.trim().toLowerCase()
    return arena.contests.filter((c) => {
      if (gameSlug !== 'all' && c.gameSlug !== gameSlug) return false
      if (statusTab === 'active' && c.status !== 'open' && c.status !== 'locked') return false
      if (statusTab === 'free' && (c.mode !== 'standard' || (c.status !== 'open' && c.status !== 'locked'))) return false
      if (statusTab === 'jackpot' && (c.mode !== 'jackpot' || (c.status !== 'open' && c.status !== 'locked'))) return false
      if (statusTab === 'settled' && c.status !== 'settled' && c.status !== 'void') return false
      if (typeFilter !== 'all' && c.questionType !== typeFilter) return false
      if (q) {
        const hay = `${c.title} ${c.tournamentName ?? ''} ${c.matchLabel ?? ''} ${c.gameName} ${c.options.map((o) => o.label).join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [arena.contests, gameSlug, statusTab, typeFilter, search])

  const openTotal = arena.contests.filter((c) => c.status === 'open').length
  const jackpotOpen = arena.contests.filter((c) => c.mode === 'jackpot' && c.status === 'open').length
  const myActiveCount = Object.values(arena.userVotes).filter((v) => v.status === 'pending').length

  const featuredContest =
    statusTab === 'active' && typeFilter === 'all' && !search.trim()
      ? filteredContests.find((c) => c.status === 'open' && c.mode === 'jackpot') ??
        filteredContests.find((c) => c.status === 'open') ??
        null
      : null

  const gridContests = featuredContest
    ? filteredContests.filter((c) => c.id !== featuredContest.id)
    : filteredContests

  // Split grid so we can drop a native inline sponsor slot mid-feed
  const topContests = gridContests.slice(0, 4)
  const restContests = gridContests.slice(4)

  const potentialWin = queued
    ? queued.contest.mode === 'jackpot'
      ? stakeInput * queued.contest.multiplier
      : queued.contest.rewardCoins
    : 0

  const renderSlipCard = (isMobileSheet = false) => (
    <div className={isMobileSheet ? '' : 'rounded-xl border border-white/[0.08] bg-[#11131C] p-3.5'}>
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
        <div className="flex items-center gap-2">
          <Ticket className="h-4 w-4 text-violet-400" aria-hidden="true" />
          <span className="font-heading text-sm font-extrabold text-white">Pick Slip</span>
          {queued && (
            <span className="rounded bg-violet-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
              1
            </span>
          )}
        </div>
        {queued && (
          <button
            type="button"
            onClick={() => setQueued(null)}
            className="font-mono text-[10px] font-bold text-white/45 hover:text-white"
          >
            Clear
          </button>
        )}
      </div>

      {!queued ? (
        <div className="py-5 text-center">
          <p className="text-xs font-bold text-white/80">Your slip is empty</p>
          <p className="mt-1 text-[11px] leading-relaxed text-white/45">
            Tap any team or player option in the live markets to queue your prediction here.
          </p>
          {myActiveCount > 0 && (
            <Link
              href="/predictions/my-picks"
              className="mt-3 inline-flex items-center gap-1 rounded-lg bg-white/[0.06] px-3 py-1.5 font-mono text-[11px] font-bold text-violet-300 hover:bg-violet-600 hover:text-white"
            >
              View {myActiveCount} Active Picks
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <div className="rounded-lg border border-white/[0.08] bg-[#090A0F] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold text-violet-300 uppercase">
                {queued.contest.gameTag} · {formatQuestionType(queued.contest.questionType)}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase ${
                  queued.contest.mode === 'jackpot'
                    ? 'bg-amber-400 text-[#090A0F]'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {queued.contest.mode === 'jackpot'
                  ? `Jackpot ${queued.contest.multiplier}x`
                  : 'Free Entry'}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-xs font-semibold text-white/75">
              {queued.contest.title}
            </p>
            <div className="mt-2.5 flex items-center gap-2.5 border-t border-white/[0.07] pt-2.5">
              {queued.option.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={queued.option.logoUrl}
                  alt=""
                  className="h-8 w-8 rounded-lg border border-white/10 bg-[#171A26] object-contain p-0.5"
                />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600/20 text-violet-300">
                  <Shield className="h-4 w-4" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-heading text-sm font-extrabold text-white">
                  {queued.option.label}
                </p>
                <p className="font-mono text-[10px] text-white/45">
                  {queued.option.communityPct}% community backed
                </p>
              </div>
            </div>
          </div>

          {queued.contest.mode === 'jackpot' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                <span className="text-amber-300 uppercase">Stake ET Coins</span>
                <span className="text-white/50">
                  {queued.contest.minStake}–{queued.contest.maxStake}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  queued.contest.minStake,
                  Math.min(
                    queued.contest.maxStake,
                    Math.round((queued.contest.minStake + queued.contest.maxStake) / 2)
                  ),
                  queued.contest.maxStake,
                ]
                  .filter((v, i, a) => a.indexOf(v) === i)
                  .map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setStakeInput(amt)}
                      className={`rounded-lg border py-1.5 font-mono text-[11px] font-bold transition ${
                        stakeInput === amt
                          ? 'border-amber-400 bg-amber-400 text-[#090A0F]'
                          : 'border-white/10 bg-[#090A0F] text-white/80 hover:border-amber-400/50'
                      }`}
                    >
                      {amt}
                    </button>
                  ))}
              </div>
              <input
                type="number"
                min={queued.contest.minStake}
                max={queued.contest.maxStake}
                value={stakeInput}
                onChange={(e) => setStakeInput(Number(e.target.value))}
                className="w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 font-mono text-xs font-bold text-amber-300 focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center justify-between rounded-lg bg-[#090A0F] px-3 py-2 text-xs">
            <span className="text-white/55">
              {queued.contest.mode === 'jackpot' ? 'Potential Payout' : 'Reward on Win'}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-sm font-extrabold text-emerald-400 tabular-nums">
              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
              +{potentialWin} ET
            </span>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirmPick}
            className={`w-full rounded-xl py-3 text-xs font-extrabold tracking-wide uppercase transition disabled:opacity-50 ${
              queued.contest.mode === 'jackpot'
                ? 'bg-amber-400 text-[#090A0F] hover:bg-amber-300'
                : 'bg-emerald-500 text-[#06150E] hover:bg-emerald-400'
            }`}
          >
            {submitting
              ? 'Locking Pick...'
              : !user
                ? 'Create ID & Confirm Pick'
                : queued.contest.mode === 'jackpot'
                  ? `Lock Stake (${stakeInput} Coins)`
                  : 'Confirm Free Pick'}
          </button>
        </div>
      )}
    </div>
  )

  const rightRailContent = (
    <>
      {/* Desktop Wallet / Account Card */}
      <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-3.5">
        {user ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-heading text-sm font-extrabold text-white">
                  {user.name}
                </p>
                <p className="font-mono text-[10px] text-violet-300">@{user.username}</p>
              </div>
              <Link
                href="/predictions/rewards"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300 hover:bg-emerald-500 hover:text-[#06150E]"
              >
                <Gift className="h-3 w-3" />
                Redeem
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <div className="rounded-lg border border-amber-400/25 bg-amber-500/10 p-2 text-center">
                <p className="font-mono text-[9px] text-amber-200/75 uppercase">Coins</p>
                <p className="font-mono text-sm font-extrabold text-amber-300 tabular-nums">
                  {user.etCoins}
                </p>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-[#090A0F] p-2 text-center">
                <p className="font-mono text-[9px] text-white/45 uppercase">Wins</p>
                <p className="font-mono text-sm font-extrabold text-emerald-400 tabular-nums">
                  {user.correctPicks}
                </p>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-[#090A0F] p-2 text-center">
                <p className="font-mono text-[9px] text-white/45 uppercase">Streak</p>
                <p className="font-mono text-sm font-extrabold text-orange-300 tabular-nums">
                  {user.currentStreak}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <p className="font-heading text-sm font-extrabold text-white">
                ET Coins Wallet
              </p>
            </div>
            <p className="text-[11px] leading-relaxed text-white/55">
              Zero real-money deposits. Create a free ID, win live calls, stake on Jackpots &amp; redeem vouchers.
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register')
                  setAuthOpen(true)
                }}
                className="rounded-lg bg-violet-600 py-2 text-[11px] font-extrabold text-white hover:bg-violet-500"
              >
                Create Free ID
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login')
                  setAuthOpen(true)
                }}
                className="rounded-lg border border-white/12 bg-white/[0.04] py-2 text-[11px] font-bold text-white/85 hover:bg-white/[0.08]"
              >
                Sign In
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Persistent Fantasy Pick Slip */}
      {renderSlipCard(false)}

      {/* Mini Top 5 Leaderboard */}
      <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-heading text-xs font-extrabold text-white">
            <Trophy className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            Top Predictors
          </span>
          <Link
            href="/predictions/leaderboard"
            className="font-mono text-[10px] font-bold text-violet-300 hover:underline"
          >
            Full Board →
          </Link>
        </div>
        {arena.leaderboard.length === 0 ? (
          <p className="py-3 text-center text-[11px] text-white/45">
            Be the first on Season 01 rankings.
          </p>
        ) : (
          <div className="space-y-1.5">
            {arena.leaderboard.slice(0, 5).map((r) => (
              <div
                key={r.username}
                className="flex items-center justify-between rounded-lg bg-[#090A0F] px-2.5 py-1.5 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[10px] font-extrabold ${
                      r.rank === 1
                        ? 'bg-amber-400 text-[#090A0F]'
                        : 'bg-white/10 text-white/75'
                    }`}
                  >
                    {r.rank === 1 ? <Crown className="h-3 w-3" /> : r.rank}
                  </span>
                  <span className="truncate font-semibold text-white/90">@{r.username}</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                  {r.totalEarned}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right Rail Sponsor Holding Card */}
      <SponsorSlot
        variant="rail"
        label="PARTNER SLOT · 2"
        headline="Sponsor This Leaderboard"
        subtext="Put your brand on top of the weekly ET Coins standings & reward drops."
      />
    </>
  )

  return (
    <PredictionShell
      games={arena.games}
      profile={arena.profile}
      activeGameSlug={gameSlug}
      onSelectGame={(slug) => setGameSlug(slug)}
      onAuthChanged={refreshArena}
      rightRail={rightRailContent}
      showAuthModal={authOpen}
      onCloseAuthModal={() => setAuthOpen(false)}
      onOpenAuthModal={(mode) => {
        setAuthMode(mode)
        setAuthOpen(true)
      }}
      initialAuthMode={authMode}
    >
      {/* 1. TOP BROADCAST SPONSOR HOLDING RIBBON */}
      <SponsorSlot variant="banner" />

      {/* 1b. CLEAR 100% FREE-TO-PLAY COMPLIANCE STRIP */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.08] px-3 py-1.5 text-[11px]">
        <span className="font-mono font-bold text-emerald-300">
          100% FREE TO PLAY · Zero real money required or accepted · Earn virtual ET Coins only
        </span>
        <Link
          href="/predictions/rules"
          className="font-mono font-bold text-emerald-200 underline hover:text-white"
        >
          Official Rules &amp; Claim Terms →
        </Link>
      </div>

      {/* 2. MOBILE HORIZONTAL GAME LOBBY STRIP */}
      <div className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 lg:hidden">
        <button
          type="button"
          onClick={() => setGameSlug('all')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] font-bold ${
            gameSlug === 'all'
              ? 'border-violet-500 bg-violet-600 text-white'
              : 'border-white/[0.08] bg-[#11131C] text-white/70'
          }`}
        >
          <Gamepad2 className="h-3.5 w-3.5" />
          All ({openTotal})
        </button>
        {arena.games.slice(0, 12).map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setGameSlug(g.slug)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] font-bold ${
              gameSlug === g.slug
                ? 'border-violet-500 bg-violet-600 text-white'
                : 'border-white/[0.08] bg-[#11131C] text-white/70'
            }`}
          >
            {g.logoUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={g.logoUrl} alt="" className="h-3.5 w-3.5 rounded-xs object-contain" />
            )}
            {g.shortName}
            {g.openCount > 0 && <span className="text-emerald-300">{g.openCount}</span>}
          </button>
        ))}
      </div>

      {/* 3. COMPACT COMMAND STRIP (Mode Tabs + Search + Sync) */}
      <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-2.5 sm:p-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
            {[
              { id: 'active', label: `Live & Open (${openTotal})` },
              { id: 'free', label: 'Free · Earn Coins' },
              { id: 'jackpot', label: `Jackpot (${jackpotOpen})` },
              { id: 'settled', label: 'Results' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStatusTab(t.id as typeof statusTab)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  statusTab === t.id
                    ? t.id === 'jackpot'
                      ? 'bg-amber-400 text-[#090A0F]'
                      : 'bg-violet-600 text-white'
                    : 'text-white/60 hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-48">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-white/35" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter teams, players..."
                className="w-full rounded-lg border border-white/[0.08] bg-[#090A0F] py-1.5 pr-7 pl-8 text-xs text-white placeholder:text-white/35 focus:border-violet-500 focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-white/40 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={refreshArena}
              title="Sync Live Markets"
              className="inline-flex h-[30px] shrink-0 items-center gap-1 rounded-lg border border-white/[0.08] bg-[#090A0F] px-2.5 font-mono text-[10px] font-bold text-white/75 hover:border-violet-500 hover:text-white"
            >
              <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Live</span>
            </button>
          </div>
        </div>

        {/* Question Type Pills */}
        <div className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto border-t border-white/[0.06] pt-2">
          {MARKET_TYPES.map((mt) => (
            <button
              key={mt.id}
              type="button"
              onClick={() => setTypeFilter(mt.id)}
              className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                typeFilter === mt.id
                  ? 'bg-white/[0.12] text-white'
                  : 'text-white/45 hover:bg-white/[0.04] hover:text-white/80'
              }`}
            >
              {mt.label}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
            toast.error
              ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* 4. FEATURED LIVE MATCHDAY CARD */}
      {featuredContest && (
        <MarketCard
          contest={featuredContest}
          featured
          userVote={arena.userVotes[featuredContest.id]}
          queuedOptionId={
            queued?.contest.id === featuredContest.id ? queued.option.id : null
          }
          onPick={handleSelectOption}
        />
      )}

      {/* 5. MARKET GRID (WITH IN-FEED SPONSOR BREAK) */}
      {filteredContests.length > 0 ? (
        <div className="space-y-3.5">
          {topContests.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {topContests.map((c) => (
                <MarketCard
                  key={c.id}
                  contest={c}
                  userVote={arena.userVotes[c.id]}
                  queuedOptionId={queued?.contest.id === c.id ? queued.option.id : null}
                  onPick={handleSelectOption}
                />
              ))}
            </div>
          )}

          <SponsorSlot
            variant="inline"
            label="IN-FEED SPONSOR SLOT"
            headline="Your Campaign Between Every Live Match Call"
            subtext="High-CTR native placement visible across mobile and desktop prediction feeds."
          />

          {restContests.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {restContests.map((c) => (
                <MarketCard
                  key={c.id}
                  contest={c}
                  userVote={arena.userVotes[c.id]}
                  queuedOptionId={queued?.contest.id === c.id ? queued.option.id : null}
                  onPick={handleSelectOption}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* RICH LIVE-READY EMPTY STATE (NO DEAD VOID!) */
        <div className="space-y-3.5">
          <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  Arena Standby · Multi-Game Markets
                </p>
                <h2 className="mt-0.5 font-heading text-lg font-extrabold text-white">
                  Live Prediction Markets Drop During Matchdays
                </h2>
                <p className="mt-1 text-xs text-white/55">
                  No open markets match this filter right now. Once admins push a match from the CMS Predictions Studio, cards go live here instantly.
                </p>
              </div>
              <Link
                href="/predictions/rewards"
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-500"
              >
                <Gift className="h-3.5 w-3.5" />
                Browse Rewards Store
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {MULTI_GAME_FORMAT_PREVIEW.map((fp) => (
                <div
                  key={fp.title}
                  className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.07] bg-[#090A0F] p-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-8 w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: fp.accent }}
                    />
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] font-bold text-white/45 uppercase">
                        {fp.game}
                      </span>
                      <p className="truncate text-xs font-bold text-white/90">{fp.title}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[9px] font-bold text-white/65">
                    {fp.mode}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <SponsorSlot
            variant="inline"
            label="LAUNCH PARTNER OPPORTUNITY"
            headline="Be the First Official Sponsor of EsportsTalks Predictions"
            subtext="Own our BGMI, Valorant & multi-game prediction lobby before Season 01 kicks off."
          />
        </div>
      )}

      {/* 6. LIVE & UPCOMING TOURNAMENTS STRIP (REAL DB DATA) */}
      {arena.upcomingTournaments.length > 0 && (
        <section className="rounded-xl border border-white/[0.08] bg-[#11131C] p-3.5 sm:p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-sm font-extrabold text-white">
              Tracked Tournaments Queue
            </h2>
            <Link
              href="/tournaments"
              className="font-mono text-[11px] font-bold text-violet-300 hover:underline"
            >
              All Tournaments →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {arena.upcomingTournaments.map((t) => (
              <Link
                key={t.id}
                href={`/${t.gameSlug}/tournaments/${t.slug}`}
                className="group flex items-center gap-3 rounded-lg border border-white/[0.07] bg-[#090A0F] p-2.5 transition hover:border-violet-500/50"
              >
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#171A26] p-1">
                  {t.logoUrl || t.gameLogoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={t.logoUrl || t.gameLogoUrl || ''}
                      alt=""
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Trophy className="h-full w-full p-1 text-amber-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        t.status === 'live' ? 'animate-pulse bg-rose-500' : 'bg-violet-400'
                      }`}
                    />
                    <span className="font-mono text-[10px] font-bold text-white/45 uppercase">
                      {t.gameName} · {t.status}
                    </span>
                  </div>
                  <p className="truncate text-xs font-bold text-white group-hover:text-violet-300">
                    {t.shortName}
                  </p>
                  <p className="font-mono text-[10px] text-emerald-400">
                    {formatInrCompact(t.prizePoolInr, t.prizePoolUsd)}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white/30 group-hover:text-violet-300" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* MOBILE / TABLET FLOATING PICK SLIP SHEET (when option is queued) */}
      {queued && (
        <div className="fixed inset-x-0 bottom-[62px] z-40 px-3 pb-2 xl:hidden">
          <div className="mx-auto max-w-lg rounded-2xl border border-violet-500/50 bg-[#141622]/98 p-4 shadow-2xl backdrop-blur-xl">
            {renderSlipCard(true)}
          </div>
        </div>
      )}
    </PredictionShell>
  )
}

function MarketCard({
  contest,
  featured = false,
  userVote,
  queuedOptionId,
  onPick,
}: {
  contest: PickemContestItem
  featured?: boolean
  userVote?: { optionId: string; stakeCoins: number; status: string; payoutCoins: number }
  queuedOptionId: string | null
  onPick: (contest: PickemContestItem, option: PickemOptionItem) => void
}) {
  const isJackpot = contest.mode === 'jackpot'
  const isLocked = contest.status !== 'open'
  const lockLabel = formatLockLabel(contest.locksAt, contest.status)

  return (
    <article
      className={`relative overflow-hidden rounded-xl border bg-[#11131C] transition ${
        featured
          ? isJackpot
            ? 'border-amber-400/50 bg-gradient-to-br from-amber-500/[0.08] via-[#11131C] to-[#0E1018]'
            : 'border-violet-500/45 bg-gradient-to-br from-violet-600/[0.09] via-[#11131C] to-[#0E1018]'
          : isJackpot
            ? 'border-amber-400/25 hover:border-amber-400/50'
            : 'border-white/[0.08] hover:border-white/[0.18]'
      }`}
    >
      {/* Slim Left Accent Bar */}
      <div
        className={`h-0.5 w-full ${
          isJackpot
            ? 'bg-gradient-to-r from-amber-400 via-orange-400 to-transparent'
            : isLocked
              ? 'bg-white/10'
              : 'bg-gradient-to-r from-emerald-400 via-violet-500 to-transparent'
        }`}
      />

      <div className="p-3.5 sm:p-4">
        {/* Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {contest.gameLogoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={contest.gameLogoUrl}
                alt=""
                className="h-4 w-4 shrink-0 rounded-xs object-contain"
              />
            ) : (
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: contest.gameAccent }}
              />
            )}
            <span className="truncate font-mono text-[10px] font-bold text-white/60 uppercase">
              {contest.tournamentName || contest.gameTag}
              {contest.matchLabel ? ` · ${contest.matchLabel}` : ''}
            </span>
            {featured && (
              <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-rose-300 uppercase">
                Featured
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {isJackpot ? (
              <span className="inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#090A0F] uppercase">
                <Flame className="h-2.5 w-2.5" />
                {contest.multiplier}x Pot
              </span>
            ) : (
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300 uppercase">
                +{contest.rewardCoins} ET
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold ${
                isLocked ? 'text-white/40' : 'text-emerald-400'
              }`}
            >
              {isLocked ? <Lock className="h-2.5 w-2.5" /> : <Clock className="h-2.5 w-2.5" />}
              {lockLabel}
            </span>
          </div>
        </div>

        {/* Question Title */}
        <Link
          href={`/predictions/${contest.id}`}
          className="mt-2 block font-heading text-sm font-extrabold leading-snug text-white hover:text-violet-300 sm:text-base"
        >
          {contest.title}
        </Link>

        {/* Option Tiles (PrizePicks / Strafe Sentiment Style) */}
        <div
          className={`mt-3 grid gap-2 ${
            featured
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
              : 'grid-cols-1 sm:grid-cols-2'
          }`}
        >
          {contest.options.slice(0, featured ? 8 : 6).map((opt) => {
            const isPicked = userVote?.optionId === opt.id
            const isQueued = queuedOptionId === opt.id
            const isWinner = contest.winningOptionId === opt.id

            return (
              <button
                key={opt.id}
                type="button"
                disabled={isLocked}
                onClick={() => onPick(contest, opt)}
                className={`relative flex min-h-[48px] items-center justify-between gap-2 overflow-hidden rounded-lg border px-2.5 py-2 text-left transition ${
                  isWinner
                    ? 'border-emerald-400 bg-emerald-500/20'
                    : isQueued
                      ? isJackpot
                        ? 'border-amber-400 bg-amber-500/20 ring-1 ring-amber-400/50'
                        : 'border-violet-400 bg-violet-600/25 ring-1 ring-violet-400/50'
                      : isPicked
                        ? 'border-emerald-500/60 bg-emerald-500/10'
                        : 'border-white/[0.08] bg-[#090A0F] hover:border-violet-400/60 hover:bg-[#141724]'
                } disabled:cursor-default`}
              >
                {/* Live Sentiment Progress Bar */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-0 left-0 transition-all ${
                    isWinner
                      ? 'bg-emerald-400/15'
                      : isQueued
                        ? 'bg-violet-500/15'
                        : 'bg-white/[0.04]'
                  }`}
                  style={{ width: `${opt.communityPct}%` }}
                />

                <div className="relative flex min-w-0 items-center gap-2">
                  {opt.logoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={opt.logoUrl}
                      alt=""
                      className="h-7 w-7 shrink-0 rounded-md border border-white/10 bg-[#171A26] object-contain p-0.5"
                    />
                  ) : (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/[0.05] text-white/45">
                      <Shield className="h-3.5 w-3.5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-white">{opt.label}</p>
                    {opt.sublabel && (
                      <p className="truncate text-[10px] text-white/45">{opt.sublabel}</p>
                    )}
                  </div>
                </div>

                <div className="relative shrink-0 text-right">
                  {isWinner && (
                    <span className="mb-0.5 inline-block rounded bg-emerald-400 px-1.5 py-0.5 font-mono text-[8px] font-extrabold text-[#06150E] uppercase">
                      Winner
                    </span>
                  )}
                  {!isWinner && isPicked && (
                    <span
                      className={`mb-0.5 inline-block rounded px-1.5 py-0.5 font-mono text-[8px] font-extrabold uppercase ${
                        contest.status === 'settled'
                          ? 'bg-rose-500/25 text-rose-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {contest.status === 'settled' ? 'Your Pick' : 'Picked'}
                    </span>
                  )}
                  {isQueued && !isWinner && (
                    <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-amber-300" />
                  )}
                  <span className="block font-mono text-[10px] font-bold text-white/55 tabular-nums">
                    {opt.communityPct}%
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Official Result Callout when Settled / Void */}
        {contest.status === 'settled' && (() => {
          const winnerOpt = contest.options.find((o) => o.id === contest.winningOptionId)
          const pickedOpt = userVote
            ? contest.options.find((o) => o.id === userVote.optionId)
            : null
          return (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/[0.08] px-3 py-2 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span className="truncate font-semibold text-white/90">
                  Winner:{' '}
                  <strong className="text-emerald-300">
                    {winnerOpt?.label ?? 'Declared'}
                  </strong>
                </span>
              </div>
              {pickedOpt && (
                <span
                  className={`font-mono text-[10px] font-bold uppercase ${
                    userVote?.status === 'won' ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {userVote?.status === 'won'
                    ? `You Won +${userVote.payoutCoins} ET`
                    : `Missed (You picked ${pickedOpt.label})`}
                </span>
              )}
            </div>
          )
        })()}
        {contest.status === 'void' && (
          <div className="mt-3 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 font-mono text-[11px] font-semibold text-white/70">
            Market Voided · Any staked ET Coins were refunded.
          </div>
        )}

        {/* Footer Meta Row */}
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-[10px] font-mono">
          <div className="flex items-center gap-2 text-white/45">
            <span>{contest.totalVotes} picks</span>
            {isJackpot && (
              <span className="text-amber-300/85">Pot: {contest.totalPot} ET</span>
            )}
            {userVote && contest.status !== 'settled' && (
              <span className="font-bold text-emerald-400">Picked</span>
            )}
          </div>
          <Link
            href={`/predictions/${contest.id}`}
            className="inline-flex items-center gap-0.5 font-bold text-violet-300 hover:text-white"
          >
            {contest.options.length > (featured ? 8 : 6)
              ? `+${contest.options.length - (featured ? 8 : 6)} more · Details`
              : 'Market Details'}
            <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </article>
  )
}
