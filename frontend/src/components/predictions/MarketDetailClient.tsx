'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  Flame,
  Lock,
  Shield,
  Ticket,
  Trophy,
} from 'lucide-react'
import { PredictionShell } from './PredictionShell'
import { SponsorSlot } from './SponsorSlot'
import {
  formatLockLabel,
  formatQuestionType,
  type PickemContestItem,
  type PickemGameSummary,
  type PickemOptionItem,
  type PredictorProfileData,
  type UserVoteEntry,
  type LeaderboardRow,
} from './types'

export function MarketDetailClient({
  initialContest,
  related,
  initialUserVote,
  games,
  leaderboard,
  initialProfile,
}: {
  initialContest: PickemContestItem
  related: PickemContestItem[]
  initialUserVote: UserVoteEntry | null
  games: PickemGameSummary[]
  leaderboard: LeaderboardRow[]
  initialProfile: PredictorProfileData | null
}) {
  const [contest, setContest] = useState(initialContest)
  const [userVote, setUserVote] = useState<UserVoteEntry | null>(initialUserVote)
  const [profile, setProfile] = useState<PredictorProfileData | null>(initialProfile)
  const [selectedOpt, setSelectedOpt] = useState<PickemOptionItem | null>(
    initialUserVote
      ? initialContest.options.find((o) => o.id === initialUserVote.optionId) ?? null
      : null
  )
  const [stakeCoins, setStakeCoins] = useState<number>(
    initialUserVote?.stakeCoins && initialUserVote.stakeCoins >= initialContest.minStake
      ? initialUserVote.stakeCoins
      : initialContest.minStake
  )
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register')

  const isJackpot = contest.mode === 'jackpot'
  const isLocked = contest.status !== 'open'
  const hasPicked = Boolean(userVote)
  const lockedOption = userVote
    ? contest.options.find((o) => o.id === userVote.optionId) ?? null
    : null
  const user = profile?.user ?? null

  function notify(text: string, error = false) {
    setToast({ text, error })
    setTimeout(() => setToast(null), 4000)
  }

  async function refresh() {
    const res = await fetch('/api/pickem/arena', { cache: 'no-store' })
    if (!res.ok) return
    const json = (await res.json()) as {
      contests: PickemContestItem[]
      userVotes: Record<string, UserVoteEntry>
      profile: PredictorProfileData | null
    }
    const updated = json.contests.find((c) => c.id === contest.id)
    const nextVote = json.userVotes[contest.id] ?? null
    if (updated) {
      setContest(updated)
      if (nextVote) {
        const pickedOpt = updated.options.find((o) => o.id === nextVote.optionId) ?? null
        setSelectedOpt(pickedOpt)
      }
    }
    setUserVote(nextVote)
    setProfile(json.profile)
  }

  async function confirmPick() {
    if (!selectedOpt || hasPicked || isLocked) return
    if (!user) {
      setAuthMode('register')
      setAuthOpen(true)
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/pickem/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contestId: contest.id,
          optionId: selectedOpt.id,
          stakeCoins: isJackpot ? stakeCoins : 0,
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Could not confirm pick')
      await refresh()
      notify(`Locked ${selectedOpt.label}!`)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to submit pick', true)
    } finally {
      setSubmitting(false)
    }
  }

  const potentialWin = isJackpot ? stakeCoins * contest.multiplier : contest.rewardCoins

  const rightRail = (
    <>
      <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-3.5 space-y-3">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
          <span className="flex items-center gap-1.5 font-heading text-sm font-extrabold">
            <Ticket className="h-4 w-4 text-violet-400" />
            Market Slip
          </span>
          <span className="font-mono text-[10px] font-bold text-amber-300">
            {user ? `${user.etCoins} ET` : 'Sign In'}
          </span>
        </div>

        {!selectedOpt ? (
          <p className="py-4 text-center text-xs text-white/50">
            Select any contender on the left to lock in your pick.
          </p>
        ) : (
          <>
            <div className="rounded-lg bg-[#090A0F] p-3">
              <p className="font-mono text-[10px] text-white/45 uppercase">Selected</p>
              <p className="mt-0.5 font-heading text-sm font-extrabold text-white">
                {selectedOpt.label}
              </p>
              <p className="font-mono text-[10px] text-violet-300">
                {selectedOpt.communityPct}% community backed ({selectedOpt.votesCount} picks)
              </p>
            </div>

            {isJackpot && !isLocked && !hasPicked && (
              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] font-bold text-amber-300 uppercase">
                  Stake ({contest.minStake}–{contest.maxStake} ET Coins)
                </label>
                <input
                  type="number"
                  min={contest.minStake}
                  max={contest.maxStake}
                  value={stakeCoins}
                  onChange={(e) => setStakeCoins(Number(e.target.value))}
                  className="w-full rounded-lg border border-white/[0.08] bg-[#090A0F] px-3 py-2 font-mono text-xs font-bold text-amber-300"
                />
              </div>
            )}

            <div className="flex items-center justify-between rounded-lg bg-[#090A0F] px-3 py-2 text-xs">
              <span className="text-white/55">
                {isJackpot ? 'Potential Payout' : 'Reward'}
              </span>
              <span className="font-mono font-extrabold text-emerald-400">
                +{potentialWin} ET
              </span>
            </div>

            {hasPicked ? (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 py-2.5 text-center">
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold text-emerald-300 uppercase">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Pick Locked
                </p>
                <p className="mt-1 text-[11px] text-white/65">
                  Confirmed for <span className="font-semibold text-white">{lockedOption?.label ?? selectedOpt.label}</span>. Picks cannot be changed.
                </p>
              </div>
            ) : (
              !isLocked && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={confirmPick}
                  className={`w-full rounded-xl py-2.5 text-xs font-extrabold uppercase transition ${
                    isJackpot
                      ? 'bg-amber-400 text-[#090A0F] hover:bg-amber-300'
                      : 'bg-emerald-500 text-[#06150E] hover:bg-emerald-400'
                  }`}
                >
                  {submitting
                    ? 'Saving...'
                    : !user
                      ? 'Create ID & Lock Pick'
                      : 'Confirm Pick'}
                </button>
              )
            )}
          </>
        )}
      </div>

      <SponsorSlot
        variant="rail"
        label="MARKET SPONSOR"
        headline="Own This Match Prediction"
        subtext="Sponsor high-intent live match calls across BGMI, Valorant & more."
      />

      {leaderboard.length > 0 && (
        <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-heading text-xs font-extrabold">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              Season Leaders
            </span>
            <Link href="/predictions/leaderboard" className="font-mono text-[10px] text-violet-300 hover:underline">
              All →
            </Link>
          </div>
          <div className="space-y-1">
            {leaderboard.map((r) => (
              <div key={r.username} className="flex items-center justify-between rounded bg-[#090A0F] px-2.5 py-1 text-xs">
                <span className="truncate font-semibold text-white/85">
                  #{r.rank} @{r.username}
                </span>
                <span className="font-mono text-[11px] font-bold text-amber-300">{r.totalEarned}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )

  return (
    <PredictionShell
      games={games}
      profile={profile}
      activeGameSlug={contest.gameSlug}
      onAuthChanged={refresh}
      rightRail={rightRail}
      showAuthModal={authOpen}
      onCloseAuthModal={() => setAuthOpen(false)}
      onOpenAuthModal={(mode) => {
        setAuthMode(mode)
        setAuthOpen(true)
      }}
      initialAuthMode={authMode}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/predictions"
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#11131C] px-3 py-1.5 font-mono text-[11px] font-bold text-white/80 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Arena
        </Link>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(window.location.href)
            notify('Market link copied!')
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#11131C] px-3 py-1.5 font-mono text-[11px] font-bold text-violet-300 hover:text-white"
        >
          <Copy className="h-3.5 w-3.5" />
          Share Market
        </button>
      </div>

      <SponsorSlot variant="banner" />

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

      {/* MARKET HERO */}
      <section className="rounded-xl border border-white/[0.08] bg-[#11131C] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {contest.gameLogoUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={contest.gameLogoUrl} alt="" className="h-5 w-5 rounded-xs object-contain" />
            )}
            <span className="rounded bg-white/[0.08] px-2 py-0.5 font-mono text-[10px] font-bold text-violet-300 uppercase">
              {contest.gameTag} · {formatQuestionType(contest.questionType)}
            </span>
            {isJackpot ? (
              <span className="inline-flex items-center gap-1 rounded bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#090A0F] uppercase">
                <Flame className="h-3 w-3" />
                Jackpot {contest.multiplier}x
              </span>
            ) : (
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 uppercase">
                Free · +{contest.rewardCoins} ET Coins
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-400">
            {isLocked ? <Lock className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
            {formatLockLabel(contest.locksAt, contest.status)}
          </span>
        </div>

        <h1 className="mt-3 font-heading text-2xl font-extrabold text-white sm:text-3xl">
          {contest.title}
        </h1>
        <p className="mt-1 font-mono text-xs text-white/50">
          {[contest.tournamentName, contest.matchLabel].filter(Boolean).join(' · ')}
        </p>

        {/* Stats Strip */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-lg border border-white/[0.07] bg-[#090A0F] p-3">
            <p className="font-mono text-[10px] text-white/45 uppercase">Community Picks</p>
            <p className="mt-0.5 font-mono text-lg font-extrabold text-white tabular-nums">
              {contest.totalVotes}
            </p>
          </div>
          <div className="rounded-lg border border-white/[0.07] bg-[#090A0F] p-3">
            <p className="font-mono text-[10px] text-white/45 uppercase">
              {isJackpot ? 'Total Coin Pot' : 'Reward / Winner'}
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-lg font-extrabold text-amber-300 tabular-nums">
              <Coins className="h-4 w-4" />
              {isJackpot ? contest.totalPot : contest.rewardCoins}
            </p>
          </div>
          <div className="rounded-lg border border-white/[0.07] bg-[#090A0F] p-3">
            <p className="font-mono text-[10px] text-white/45 uppercase">Contenders</p>
            <p className="mt-0.5 font-mono text-lg font-extrabold text-violet-300 tabular-nums">
              {contest.options.length}
            </p>
          </div>
        </div>
      </section>

      {/* OFFICIAL RESULT WINNER SPOTLIGHT */}
      {contest.status === 'settled' && (() => {
        const winnerOpt = contest.options.find((o) => o.id === contest.winningOptionId)
        const pickedOpt = userVote
          ? contest.options.find((o) => o.id === userVote.optionId)
          : null
        return (
          <section className="rounded-xl border border-emerald-400/40 bg-gradient-to-br from-emerald-500/15 via-[#11131C] to-[#0E1018] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-emerald-400/40 bg-[#090A0F] p-1">
                  {winnerOpt?.logoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={winnerOpt.logoUrl} alt="" className="h-full w-full object-contain" />
                  ) : (
                    <Trophy className="h-6 w-6 text-amber-300" />
                  )}
                </div>
                <div>
                  <p className="font-mono text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                    Official Winner
                  </p>
                  <p className="font-heading text-xl font-extrabold text-white">
                    {winnerOpt?.label ?? 'Winner Declared'}
                  </p>
                  {winnerOpt && (
                    <p className="font-mono text-[11px] text-white/60">
                      {winnerOpt.communityPct}% of players picked this ({winnerOpt.votesCount} picks)
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#090A0F] px-3.5 py-2 text-right">
                <p className="font-mono text-[10px] text-white/45 uppercase">Your Result</p>
                {pickedOpt ? (
                  <p
                    className={`font-mono text-xs font-extrabold ${
                      userVote?.status === 'won' ? 'text-emerald-400' : 'text-rose-300'
                    }`}
                  >
                    {userVote?.status === 'won'
                      ? `WON +${userVote.payoutCoins} ET Coins`
                      : `MISSED (Picked ${pickedOpt.label})`}
                  </p>
                ) : (
                  <p className="font-mono text-xs font-semibold text-white/60">
                    Did not enter
                  </p>
                )}
              </div>
            </div>
          </section>
        )
      })()}

      {contest.status === 'void' && (
        <section className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-4 font-mono text-xs font-semibold text-white/75">
          This prediction market was voided. Any staked virtual ET Coins were automatically refunded to wallets.
        </section>
      )}

      {/* ALL CONTENDERS & SENTIMENT BREAKDOWN */}
      <section className="rounded-xl border border-white/[0.08] bg-[#11131C] p-4 sm:p-5">
        <h2 className="mb-3 font-heading text-base font-extrabold text-white">
          {isLocked
            ? `Final Results (${contest.options.length} Options)`
            : hasPicked
              ? `Your Pick Is Locked (${contest.options.length} Options)`
              : `Pick Your Winner (${contest.options.length} Options)`}
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {contest.options.map((opt) => {
            const picked = userVote?.optionId === opt.id
            const selected = selectedOpt?.id === opt.id
            const winner = contest.winningOptionId === opt.id
            const disabled = isLocked || hasPicked
            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (!disabled) setSelectedOpt(opt)
                }}
                className={`relative flex min-h-[60px] items-center justify-between gap-3 overflow-hidden rounded-xl border px-3.5 py-2.5 text-left transition ${
                  winner
                    ? 'border-emerald-400 bg-emerald-500/20'
                    : picked
                      ? 'border-emerald-500/60 bg-emerald-500/15 ring-1 ring-emerald-400/40'
                      : selected
                        ? isJackpot
                          ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50'
                          : 'border-violet-400 bg-violet-600/20 ring-1 ring-violet-400/50'
                        : 'border-white/[0.08] bg-[#090A0F] hover:border-violet-400/50'
                } disabled:cursor-default`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 bg-white/[0.04]"
                  style={{ width: `${opt.communityPct}%` }}
                />
                <div className="relative flex min-w-0 items-center gap-3">
                  {opt.logoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={opt.logoUrl}
                      alt=""
                      className="h-9 w-9 shrink-0 rounded-lg border border-white/10 bg-[#171A26] object-contain p-0.5"
                    />
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-white/45">
                      <Shield className="h-4 w-4" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-white">{opt.label}</p>
                    <p className="truncate text-[11px] text-white/50">
                      {opt.sublabel || `${opt.votesCount} picks`}
                    </p>
                  </div>
                </div>
                <div className="relative shrink-0 text-right">
                  {winner && (
                    <span className="mb-0.5 inline-block rounded bg-emerald-400 px-2 py-0.5 font-mono text-[9px] font-extrabold text-[#06150E] uppercase">
                      Winner
                    </span>
                  )}
                  {!winner && picked && (
                    <span
                      className={`mb-0.5 inline-block rounded px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase ${
                        contest.status === 'settled'
                          ? 'bg-rose-500/25 text-rose-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      Your Pick
                    </span>
                  )}
                  {!winner && !picked && selected && (
                    <CheckCircle2 className="ml-auto h-4 w-4 text-violet-300" />
                  )}
                  <span className="block font-mono text-xs font-extrabold text-white/80 tabular-nums">
                    {opt.communityPct}%
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Mobile/Tablet Confirm CTA */}
        {!isLocked && hasPicked && (
          <div className="mt-4 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-3 text-center xl:hidden">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold text-emerald-300 uppercase">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Pick Locked — {lockedOption?.label ?? 'Confirmed'}
            </p>
            <p className="mt-0.5 text-[11px] text-white/65">
              Once confirmed, your pick cannot be changed.
            </p>
          </div>
        )}
        {!isLocked && !hasPicked && selectedOpt && (
          <div className="mt-4 space-y-2 border-t border-white/[0.08] pt-3 xl:hidden">
            {isJackpot && (
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-amber-300">Stake ET Coins:</span>
                <input
                  type="number"
                  min={contest.minStake}
                  max={contest.maxStake}
                  value={stakeCoins}
                  onChange={(e) => setStakeCoins(Number(e.target.value))}
                  className="w-28 rounded-lg border border-white/[0.08] bg-[#090A0F] px-2.5 py-1.5 text-right font-mono text-xs font-bold text-amber-300"
                />
              </div>
            )}
            <button
              type="button"
              disabled={submitting}
              onClick={confirmPick}
              className={`w-full rounded-xl py-3 text-xs font-extrabold uppercase transition ${
                isJackpot
                  ? 'bg-amber-400 text-[#190D33] hover:bg-amber-300'
                  : 'bg-emerald-500 text-[#06150E] hover:bg-emerald-400'
              }`}
            >
              {submitting
                ? 'Saving...'
                : !user
                  ? 'Create ID & Confirm Pick'
                  : `Lock ${selectedOpt.label} (+${potentialWin} ET)`}
            </button>
          </div>
        )}
      </section>

      {/* RELATED MARKETS */}
      {related.length > 0 && (
        <section className="rounded-xl border border-white/[0.08] bg-[#11131C] p-4">
          <h2 className="mb-3 font-heading text-sm font-extrabold text-white">
            More {contest.gameTag} Markets
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {related.map((rc) => (
              <Link
                key={rc.id}
                href={`/predictions/${rc.id}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-[#090A0F] p-3 hover:border-violet-500/50"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[10px] text-white/45 uppercase">
                    {formatQuestionType(rc.questionType)} · {rc.mode === 'jackpot' ? `${rc.multiplier}x Pot` : `+${rc.rewardCoins} ET`}
                  </p>
                  <p className="truncate text-xs font-bold text-white">{rc.title}</p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-white/40" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </PredictionShell>
  )
}
