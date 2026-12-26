'use client'

import { useState } from 'react'
import {
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Flame,
  Gift,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  Shield,
  Sparkles,
  Trophy,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react'

export interface PickemOptionItem {
  id: string
  label: string
  sublabel: string
  logoUrl: string | null
  votesCount: number
  communityPct: number
}

export interface PickemContestItem {
  id: string
  title: string
  questionType: string
  mode: 'standard' | 'jackpot'
  matchLabel: string | null
  tournamentName: string | null
  gameTag: string
  rewardCoins: number
  minStake: number
  maxStake: number
  multiplier: number
  status: 'open' | 'locked' | 'settled' | 'void'
  locksAt: string
  winningOptionId: string | null
  totalVotes: number
  totalPot: number
  options: PickemOptionItem[]
}

export interface LeaderboardRow {
  rank: number
  username: string
  name: string
  accuracy: string
  streak: number
  totalEarned: number
  correctPicks: number
}

export interface RewardStoreItem {
  id: string
  title: string
  category: string
  coinCost: number
  description: string | null
  stock: number | null
}

export interface PredictorProfileData {
  user: {
    id: string
    username: string
    name: string
    email: string
    etCoins: number
    totalEarned: number
    correctPicks: number
    settledPicks: number
    currentStreak: number
    bestStreak: number
  }
  transactions: {
    id: string
    type: string
    amount: number
    description: string
    createdAt: string
  }[]
  redeemRequests: {
    id: string
    rewardTitle: string
    coinCost: number
    deliveryDetail: string
    status: string
    adminNote: string | null
    createdAt: string
  }[]
}

export interface InitialArenaPayload {
  contests: PickemContestItem[]
  leaderboard: LeaderboardRow[]
  rewards: RewardStoreItem[]
  userVotes: Record<
    string,
    { optionId: string; stakeCoins: number; status: string; payoutCoins: number }
  >
  profile: PredictorProfileData | null
}

function formatTimeLeft(iso: string, status: string) {
  if (status === 'settled') return 'Settled'
  if (status === 'void') return 'Voided'
  if (status === 'locked') return 'Locked'
  const diff = new Date(iso).getTime() - Date.now()
  if (diff <= 0) return 'Locked'
  const mins = Math.floor(diff / 60_000)
  if (mins < 60) return `Locks in ${mins}m`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `Locks in ${hrs}h ${mins % 60}m`
  const days = Math.floor(hrs / 24)
  return `Locks in ${days}d ${hrs % 24}h`
}

export function PickemArenaClient({
  initialData,
}: {
  initialData: InitialArenaPayload
}) {
  const [arena, setArena] = useState<InitialArenaPayload>(initialData)
  const [activeTab, setActiveTab] = useState<'arena' | 'leaderboard' | 'redeem'>('arena')
  const [modeFilter, setModeFilter] = useState<'all' | 'standard' | 'jackpot' | 'settled'>('all')
  const [stakeByContest, setStakeByContest] = useState<Record<string, number>>({})
  const [busyContest, setBusyContest] = useState<string | null>(null)
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)

  // Auth Modal
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register')
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')

  // Redeem Modal
  const [redeemTarget, setRedeemTarget] = useState<RewardStoreItem | null>(null)
  const [deliveryDetail, setDeliveryDetail] = useState('')
  const [redeemBusy, setRedeemBusy] = useState(false)

  const user = arena.profile?.user ?? null

  function showToast(text: string, error = false) {
    setToast({ text, error })
    setTimeout(() => setToast(null), 4000)
  }

  async function refreshArena() {
    const res = await fetch('/api/pickem/arena', { cache: 'no-store' })
    if (res.ok) {
      const json = (await res.json()) as InitialArenaPayload
      setArena(json)
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault()
    setAuthError(null)
    setAuthBusy(true)
    try {
      const payload =
        authMode === 'register'
          ? { action: 'register', username, name: fullName, email, password }
          : { action: 'login', identifier, password }

      const res = await fetch('/api/pickem/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Authentication failed')

      await refreshArena()
      setAuthModalOpen(false)
      showToast(
        authMode === 'register'
          ? 'Predictor ID created! Start making free picks to earn ET Coins.'
          : 'Welcome back to the Arena!'
      )
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setAuthBusy(false)
    }
  }

  async function handleLogout() {
    await fetch('/api/pickem/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    })
    await refreshArena()
    showToast('Signed out')
  }

  async function handlePick(contest: PickemContestItem, optionId: string) {
    if (!user) {
      setAuthMode('register')
      setAuthModalOpen(true)
      return
    }
    if (contest.status !== 'open') return

    const stakeCoins =
      contest.mode === 'jackpot'
        ? stakeByContest[contest.id] ??
          arena.userVotes[contest.id]?.stakeCoins ??
          contest.minStake
        : 0

    setBusyContest(contest.id)
    try {
      const res = await fetch('/api/pickem/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contestId: contest.id,
          optionId,
          stakeCoins,
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Could not save pick')
      await refreshArena()
      showToast(
        contest.mode === 'jackpot'
          ? `Jackpot pick locked with ${stakeCoins} ET Coins!`
          : 'Prediction locked!'
      )
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit pick', true)
    } finally {
      setBusyContest(null)
    }
  }

  async function handleRedeemSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!redeemTarget) return
    setRedeemBusy(true)
    try {
      const res = await fetch('/api/pickem/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rewardId: redeemTarget.id,
          deliveryDetail,
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Redeem failed')
      await refreshArena()
      setRedeemTarget(null)
      setDeliveryDetail('')
      showToast('Redeem request submitted! Our team will verify and fulfill it soon.')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Redeem failed', true)
    } finally {
      setRedeemBusy(false)
    }
  }

  const filteredContests = arena.contests.filter((c) => {
    if (modeFilter === 'all') return c.status === 'open' || c.status === 'locked'
    if (modeFilter === 'settled') return c.status === 'settled' || c.status === 'void'
    return c.mode === modeFilter && (c.status === 'open' || c.status === 'locked')
  })

  const openCount = arena.contests.filter((c) => c.status === 'open').length
  const jackpotCount = arena.contests.filter(
    (c) => c.mode === 'jackpot' && c.status === 'open'
  ).length

  return (
    <div className="space-y-6">
      {/* WALLET & ACCOUNT BAR */}
      <section className="rounded-3xl border border-white/15 bg-[#0B0814]/85 p-4 text-white shadow-xl backdrop-blur-xl sm:p-5">
        {user ? (
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#8E5CF6]/50 bg-[#5B2FA3]/35 font-heading text-lg font-extrabold text-white">
                {user.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-heading text-base font-extrabold text-white">
                    {user.name}
                  </p>
                  <span className="rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF]">
                    @{user.username}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-white/60">
                  {user.correctPicks} wins · {user.bestStreak} best streak
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/15 px-4 py-2">
                <Coins className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <div>
                  <p className="font-mono text-[9px] font-bold text-amber-200/80 uppercase">
                    ET Coins Wallet
                  </p>
                  <p className="font-heading text-base font-extrabold text-amber-300 tabular-nums">
                    {user.etCoins} Coins
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 font-mono text-xs font-bold">
                <Flame className="h-4 w-4 text-orange-300" aria-hidden="true" />
                {user.currentStreak} Streak
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('redeem')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-500"
              >
                <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                Redeem Coins
              </button>

              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2.5 text-xs font-semibold text-white/75 hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#8E5CF6]/40 bg-[#5B2FA3]/30 text-[#C4A8FF]">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-heading text-base font-extrabold text-white">
                  Create Your Free Predictor ID &amp; ET Coins Wallet
                </h2>
                <p className="text-xs text-white/65">
                  Start with 0 coins — make free tournament calls to earn ET Coins, then stake on Jackpots &amp; redeem vouchers.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register')
                  setAuthError(null)
                  setAuthModalOpen(true)
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B2FA3] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Create Predictor ID
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login')
                  setAuthError(null)
                  setAuthModalOpen(true)
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/10"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Sign In
              </button>
            </div>
          </div>
        )}
      </section>

      {toast && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-bold text-white ${
            toast.error
              ? 'border-rose-400/40 bg-rose-500/20'
              : 'border-emerald-400/40 bg-emerald-500/20'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* ARENA NAVIGATION TABS */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('arena')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
              activeTab === 'arena'
                ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                : 'border-white/15 bg-[#0B0814]/70 text-white/75 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Predictions ({openCount} Open)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
              activeTab === 'leaderboard'
                ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                : 'border-white/15 bg-[#0B0814]/70 text-white/75 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            Leaderboard
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('redeem')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition ${
              activeTab === 'redeem'
                ? 'border-emerald-400/60 bg-emerald-600 text-white'
                : 'border-white/15 bg-[#0B0814]/70 text-white/75 hover:text-white'
            }`}
          >
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            Redeem Store ({arena.rewards.length})
          </button>
        </div>

        <button
          type="button"
          onClick={refreshArena}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B0814]/70 px-3 py-2 text-xs font-semibold text-white/75 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Sync Live
        </button>
      </div>

      {/* TAB 1: PREDICTIONS ARENA */}
      {activeTab === 'arena' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'All Active' },
              { id: 'standard', label: 'Free to Play (Earn Coins)' },
              { id: 'jackpot', label: `Jackpot Pools (${jackpotCount})` },
              { id: 'settled', label: 'Past Results' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setModeFilter(f.id as typeof modeFilter)}
                className={`rounded-xl border px-3.5 py-1.5 font-mono text-[11px] font-bold transition ${
                  modeFilter === f.id
                    ? 'border-[#8E5CF6] bg-[#5B2FA3]/40 text-white'
                    : 'border-white/12 bg-white/[0.03] text-white/60 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredContests.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/70 p-10 text-center text-white backdrop-blur-xl">
              <Sparkles className="mx-auto h-9 w-9 text-[#C4A8FF]/70" aria-hidden="true" />
              <h3 className="mt-3 font-heading text-lg font-extrabold text-white">
                No predictions in this tab right now
              </h3>
              <p className="mt-1 text-sm text-white/65">
                Live matchday predictions (drop fights, WWCD, MVP, and jackpot calls) appear here as soon as tournaments go live!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {filteredContests.map((contest) => {
                const userVote = arena.userVotes[contest.id]
                const isJackpot = contest.mode === 'jackpot'
                const currentStake =
                  stakeByContest[contest.id] ??
                  userVote?.stakeCoins ??
                  contest.minStake
                const timeLeft = formatTimeLeft(contest.locksAt, contest.status)
                const isLocked = contest.status !== 'open'

                return (
                  <article
                    key={contest.id}
                    className={`relative overflow-hidden rounded-3xl border p-5 text-white shadow-xl backdrop-blur-xl sm:p-6 ${
                      isJackpot
                        ? 'border-amber-400/40 bg-gradient-to-br from-amber-500/10 via-[#0B0814]/90 to-[#0B0814]/95'
                        : 'border-white/15 bg-[#0B0814]/80'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                          {contest.gameTag}
                        </span>
                        {isJackpot ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#190D33] uppercase">
                            <Flame className="h-3 w-3" aria-hidden="true" />
                            Jackpot {contest.multiplier}x
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 uppercase">
                            Free · +{contest.rewardCoins} ET Coins
                          </span>
                        )}
                        {contest.tournamentName && (
                          <span className="font-mono text-[10px] text-white/55">
                            {contest.tournamentName}
                          </span>
                        )}
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                          contest.status === 'open'
                            ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                            : 'border-white/15 bg-white/5 text-white/60'
                        }`}
                      >
                        {isLocked ? (
                          <Lock className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3 w-3" aria-hidden="true" />
                        )}
                        {timeLeft}
                      </span>
                    </div>

                    <h3 className="mt-3 font-heading text-lg font-extrabold text-white sm:text-xl">
                      {contest.title}
                    </h3>
                    {contest.matchLabel && (
                      <p className="mt-0.5 font-mono text-xs text-[#C4A8FF]">
                        {contest.matchLabel}
                      </p>
                    )}

                    {/* Jackpot Stake Selector */}
                    {isJackpot && !isLocked && (
                      <div className="mt-3.5 rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-bold text-amber-200">
                            Stake ET Coins ({contest.minStake}–{contest.maxStake}):
                          </span>
                          <span className="font-mono font-extrabold text-emerald-300">
                            Win {currentStake * contest.multiplier} ET Coins
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {[contest.minStake, contest.minStake * 2, contest.maxStake]
                            .filter((v, i, arr) => v <= contest.maxStake && arr.indexOf(v) === i)
                            .map((amt) => (
                              <button
                                key={amt}
                                type="button"
                                onClick={() =>
                                  setStakeByContest((prev) => ({
                                    ...prev,
                                    [contest.id]: amt,
                                  }))
                                }
                                className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                                  currentStake === amt
                                    ? 'border-amber-300 bg-amber-400 text-[#190D33]'
                                    : 'border-white/15 bg-white/5 text-white/80 hover:text-white'
                                }`}
                              >
                                {amt} Coins
                              </button>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Options */}
                    <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {contest.options.map((opt) => {
                        const isPicked = userVote?.optionId === opt.id
                        const isWinner = contest.winningOptionId === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={isLocked || busyContest === contest.id}
                            onClick={() => handlePick(contest, opt.id)}
                            className={`group relative overflow-hidden rounded-2xl border p-3.5 text-left transition ${
                              isWinner
                                ? 'border-emerald-400 bg-emerald-500/20'
                                : isPicked
                                  ? 'border-[#A855F7] bg-[#5B2FA3]/35 shadow-lg'
                                  : 'border-white/12 bg-white/[0.04] hover:border-[#8E5CF6]/70 hover:bg-white/[0.08]'
                            } disabled:cursor-default`}
                          >
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 left-0 bg-white/[0.04] transition-all"
                              style={{ width: `${opt.communityPct}%` }}
                            />
                            <div className="relative flex items-center justify-between gap-2.5">
                              <div className="flex min-w-0 items-center gap-2.5">
                                {opt.logoUrl ? (
                                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#120926] p-1">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={opt.logoUrl}
                                      alt=""
                                      className="h-full w-full object-contain"
                                    />
                                  </div>
                                ) : (
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#120926] text-[#C4A8FF]">
                                    <Shield className="h-4 w-4" aria-hidden="true" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="truncate font-heading text-sm font-extrabold text-white">
                                    {opt.label}
                                  </p>
                                  {opt.sublabel && (
                                    <p className="truncate text-[11px] text-white/55">
                                      {opt.sublabel}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="shrink-0 text-right">
                                {isPicked && (
                                  <CheckCircle2
                                    className="ml-auto h-4 w-4 text-[#C4A8FF]"
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="font-mono text-[11px] font-bold text-white/65">
                                  {opt.communityPct}%
                                </span>
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 font-mono text-[11px] text-white/55">
                      <span>{contest.totalVotes} community picks</span>
                      {userVote ? (
                        <span className="font-bold text-emerald-300">
                          {userVote.status === 'won'
                            ? `Won +${userVote.payoutCoins} ET Coins!`
                            : userVote.status === 'lost'
                              ? 'Better luck next match'
                              : userVote.stakeCoins > 0
                                ? `Staked ${userVote.stakeCoins} Coins`
                                : 'Your pick is locked in'}
                        </span>
                      ) : (
                        <span>Tap an option to pick</span>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LEADERBOARD */}
      {activeTab === 'leaderboard' && (
        <section className="overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/80 text-white shadow-xl backdrop-blur-xl">
          {arena.leaderboard.length === 0 ? (
            <div className="p-10 text-center text-sm text-white/65">
              No predictors on the leaderboard yet. Create your Predictor ID and make the first call!
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                <tr>
                  <th className="px-5 py-3.5">Rank</th>
                  <th className="px-5 py-3.5">Predictor</th>
                  <th className="px-5 py-3.5 text-right">Wins</th>
                  <th className="px-5 py-3.5 text-right">Accuracy</th>
                  <th className="px-5 py-3.5 text-right">Streak</th>
                  <th className="px-5 py-3.5 text-right">ET Coins Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {arena.leaderboard.map((row) => (
                  <tr key={row.username} className="hover:bg-white/[0.04]">
                    <td className="px-5 py-3.5 font-mono font-extrabold">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs ${
                          row.rank === 1
                            ? 'bg-amber-400 text-[#190D33]'
                            : row.rank === 2
                              ? 'bg-slate-200 text-[#190D33]'
                              : row.rank === 3
                                ? 'bg-orange-300 text-[#190D33]'
                                : 'bg-white/10 text-white/75'
                        }`}
                      >
                        {row.rank === 1 ? <Crown className="h-3.5 w-3.5" /> : `#${row.rank}`}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-heading font-bold text-white">{row.name}</p>
                      <p className="font-mono text-[11px] text-white/55">@{row.username}</p>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold">
                      {row.correctPicks}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-emerald-300">
                      {row.accuracy}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-orange-300">
                      {row.streak}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-extrabold text-amber-300">
                      {row.totalEarned}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {/* TAB 3: REDEEM STORE & WALLET HISTORY */}
      {activeTab === 'redeem' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {arena.rewards.map((rw) => {
              const canAfford = (user?.etCoins ?? 0) >= rw.coinCost
              return (
                <div
                  key={rw.id}
                  className="flex flex-col justify-between rounded-3xl border border-white/15 bg-[#0B0814]/80 p-5 text-white shadow-xl backdrop-blur-xl"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                        {rw.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-amber-300">
                        <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                        {rw.coinCost}
                      </span>
                    </div>
                    <h3 className="mt-3 font-heading text-lg font-extrabold text-white">
                      {rw.title}
                    </h3>
                    {rw.description && (
                      <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                        {rw.description}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        setAuthMode('register')
                        setAuthModalOpen(true)
                        return
                      }
                      setRedeemTarget(rw)
                    }}
                    disabled={Boolean(user && !canAfford)}
                    className={`mt-5 w-full rounded-xl py-2.5 text-xs font-bold transition ${
                      !user || canAfford
                        ? 'bg-[#5B2FA3] text-white hover:bg-[#6E3BC2]'
                        : 'cursor-not-allowed border border-white/10 bg-white/[0.04] text-white/45'
                    }`}
                  >
                    {!user
                      ? 'Sign In to Redeem'
                      : canAfford
                        ? 'Redeem Now →'
                        : `Need ${rw.coinCost - user.etCoins} More Coins`}
                  </button>
                </div>
              )
            })}
          </div>

          {arena.profile && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-white/15 bg-[#0B0814]/80 p-5 text-white">
                <h3 className="font-heading text-base font-extrabold">
                  My Redeem Requests
                </h3>
                {arena.profile.redeemRequests.length === 0 ? (
                  <p className="mt-3 text-xs text-white/55">No redeem requests yet.</p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {arena.profile.redeemRequests.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-bold text-white">{r.rewardTitle}</p>
                          <p className="text-white/55">{r.deliveryDetail}</p>
                        </div>
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            r.status === 'fulfilled'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : r.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-white/15 bg-[#0B0814]/80 p-5 text-white">
                <h3 className="font-heading text-base font-extrabold">
                  ET Coins Ledger
                </h3>
                {arena.profile.transactions.length === 0 ? (
                  <p className="mt-3 text-xs text-white/55">
                    No coin activity yet. Win predictions to earn ET Coins!
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {arena.profile.transactions.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs"
                      >
                        <span className="truncate text-white/80">{t.description}</span>
                        <span
                          className={`ml-3 shrink-0 font-mono font-extrabold ${
                            t.amount >= 0 ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          {t.amount >= 0 ? `+${t.amount}` : t.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* AUTH MODAL */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-white/20 bg-[#120926] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-xl font-extrabold">
                {authMode === 'register' ? 'Create Predictor ID' : 'Sign In to Arena'}
              </h3>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex gap-2 rounded-xl bg-white/5 p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register')
                  setAuthError(null)
                }}
                className={`flex-1 rounded-lg py-2 text-xs font-bold ${
                  authMode === 'register' ? 'bg-[#5B2FA3] text-white' : 'text-white/65'
                }`}
              >
                Create New ID
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login')
                  setAuthError(null)
                }}
                className={`flex-1 rounded-lg py-2 text-xs font-bold ${
                  authMode === 'login' ? 'bg-[#5B2FA3] text-white' : 'text-white/65'
                }`}
              >
                Existing User
              </button>
            </div>

            {authError && (
              <div className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-2 text-xs font-semibold text-rose-200">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3">
              {authMode === 'register' ? (
                <>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="User ID (e.g. jonathan_fan)"
                    className="w-full rounded-xl border border-white/15 bg-[#0B0814] px-3.5 py-2.5 text-sm text-white"
                  />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your Full Name"
                    className="w-full rounded-xl border border-white/15 bg-[#0B0814] px-3.5 py-2.5 text-sm text-white"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email (for reward vouchers)"
                    className="w-full rounded-xl border border-white/15 bg-[#0B0814] px-3.5 py-2.5 text-sm text-white"
                  />
                </>
              ) : (
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="User ID or Email"
                  className="w-full rounded-xl border border-white/15 bg-[#0B0814] px-3.5 py-2.5 text-sm text-white"
                />
              )}

              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="w-full rounded-xl border border-white/15 bg-[#0B0814] px-3.5 py-2.5 text-sm text-white"
              />

              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl bg-[#5B2FA3] py-3 text-sm font-extrabold text-white transition hover:bg-[#6E3BC2] disabled:opacity-50"
              >
                {authBusy
                  ? 'Please wait...'
                  : authMode === 'register'
                    ? 'Create ID & Open Wallet'
                    : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* REDEEM MODAL */}
      {redeemTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-white/20 bg-[#120926] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-extrabold">
                Redeem {redeemTarget.title}
              </h3>
              <button
                type="button"
                onClick={() => setRedeemTarget(null)}
                className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-white/70">
              Cost: <strong className="text-amber-300">{redeemTarget.coinCost} ET Coins</strong>
            </p>
            <form onSubmit={handleRedeemSubmit} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={deliveryDetail}
                onChange={(e) => setDeliveryDetail(e.target.value)}
                placeholder="Enter your Gmail, UPI ID, or BGMI UID..."
                className="w-full rounded-xl border border-white/15 bg-[#0B0814] px-3.5 py-2.5 text-sm text-white"
              />
              <button
                type="submit"
                disabled={redeemBusy}
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {redeemBusy ? 'Submitting...' : 'Confirm Redeem Request'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
