'use client'

import { useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Crosshair,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react'

export interface PickemOption {
  id: string
  label: string
  sublabel: string
  logoUrl?: string | null
  communityPct: number
}

export interface PickemContest {
  id: string
  title: string
  eventLabel: string
  gameTag: string
  closesIn: string
  pointsReward: number
  type: 'winner' | 'versus' | 'mvp'
  options: PickemOption[]
}

export interface LeaderboardEntry {
  rank: number
  handle: string
  accuracy: string
  streak: number
  points: number
}

export function PickemArenaClient({
  contests,
  leaderboard,
}: {
  contests: PickemContest[]
  leaderboard: LeaderboardEntry[]
}) {
  const [picks, setPicks] = useState<Record<string, string>>({})
  const pickedCount = Object.keys(picks).length

  function selectPick(contestId: string, optionId: string) {
    setPicks((prev) => ({
      ...prev,
      [contestId]: prev[contestId] === optionId ? '' : optionId,
    }))
  }

  return (
    <div className="space-y-6">
      {/* User Progress Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#8E5CF6]/35 bg-[#0B0814]/80 px-5 py-4 text-white backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#8E5CF6]/45 bg-[#5B2FA3]/30 text-[#C4A8FF]">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-heading text-sm font-bold text-white">
                Matchday Pick&apos;Em Slip
              </p>
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#C4A8FF] uppercase">
                Preview
              </span>
            </div>
            <p className="text-xs text-white/65">
              Click any team or player below to lock in your preview picks.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="font-mono text-[10px] font-bold text-white/55 uppercase">
              Picks Selected
            </p>
            <p className="font-mono text-lg font-extrabold tabular-nums text-[#C4A8FF]">
              {Object.values(picks).filter(Boolean).length} / {contests.length}
            </p>
          </div>
        </div>
      </div>

      {/* Main 2-Col Grid: Contests + Leaderboard */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-5">
          {contests.map((contest) => {
            const selectedId = picks[contest.id] || ''
            return (
              <section
                key={contest.id}
                className="overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 p-5 text-white shadow-xl backdrop-blur-xl sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#5B2FA3] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
                        {contest.gameTag}
                      </span>
                      <span className="font-mono text-xs text-[#C4A8FF]">
                        {contest.eventLabel}
                      </span>
                    </div>
                    <h2 className="mt-2 font-heading text-lg font-extrabold text-white sm:text-xl">
                      {contest.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300">
                      <Trophy className="h-3 w-3" aria-hidden="true" />+{contest.pointsReward} pts
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-white/70">
                      <Clock className="h-3 w-3 text-[#C4A8FF]" aria-hidden="true" />
                      {contest.closesIn}
                    </span>
                  </div>
                </div>

                {/* Options */}
                <div
                  className={`mt-4 grid gap-3 ${
                    contest.type === 'versus'
                      ? 'grid-cols-1 sm:grid-cols-2'
                      : 'grid-cols-1 sm:grid-cols-2'
                  }`}
                >
                  {contest.options.map((opt) => {
                    const isSelected = selectedId === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => selectPick(contest.id, opt.id)}
                        className={`group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition duration-200 ${
                          isSelected
                            ? 'border-[#8E5CF6] bg-[#5B2FA3]/30 shadow-[0_0_24px_rgba(142,92,246,0.25)]'
                            : 'border-white/12 bg-white/[0.03] hover:border-[#8E5CF6]/60 hover:bg-white/[0.07]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-[#120926] p-1.5">
                              {opt.logoUrl ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={opt.logoUrl}
                                  alt={opt.label}
                                  className="h-full w-full object-contain"
                                />
                              ) : contest.type === 'mvp' ? (
                                <Crosshair
                                  className="h-5 w-5 text-[#C4A8FF]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Shield
                                  className="h-5 w-5 text-[#C4A8FF]"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-heading text-sm font-extrabold text-white sm:text-base">
                                {opt.label}
                              </p>
                              <p className="truncate text-xs text-white/60">
                                {opt.sublabel}
                              </p>
                            </div>
                          </div>

                          {isSelected ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#8E5CF6] px-2.5 py-1 font-mono text-[10px] font-bold text-white uppercase">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Picked
                            </span>
                          ) : (
                            <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-semibold text-white/60 group-hover:border-[#8E5CF6]/50 group-hover:text-white">
                              Pick
                            </span>
                          )}
                        </div>

                        {/* Community Vote Bar */}
                        <div className="mt-3.5">
                          <div className="flex items-center justify-between font-mono text-[10px] text-white/55">
                            <span>Community Pick</span>
                            <span className="font-bold text-white/85">
                              {opt.communityPct}%
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isSelected ? 'bg-[#C4A8FF]' : 'bg-[#8E5CF6]/70'
                              }`}
                              style={{ width: `${opt.communityPct}%` }}
                            />
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>

                {selectedId && (
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Lock className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                      Selection saved to your preview slip
                    </span>
                    <button
                      type="button"
                      onClick={() => selectPick(contest.id, selectedId)}
                      className="font-mono text-[11px] font-bold text-white/70 underline hover:text-white"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </section>
            )
          })}
        </div>

        {/* Right Sidebar: Season Leaderboard */}
        <aside className="rounded-3xl border border-white/15 bg-[#0B0814]/80 p-5 text-white shadow-xl backdrop-blur-xl sm:p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
                Season 01
              </p>
              <h2 className="mt-0.5 font-heading text-lg font-extrabold text-white">
                Top Predictors
              </h2>
            </div>
            <Trophy className="h-5 w-5 text-amber-300" aria-hidden="true" />
          </div>

          <div className="mt-4 space-y-2.5">
            {leaderboard.map((row) => (
              <div
                key={row.rank}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${
                  row.rank === 1
                    ? 'border-amber-400/40 bg-amber-500/10'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-extrabold ${
                      row.rank === 1
                        ? 'bg-amber-400 text-[#190D33]'
                        : row.rank === 2
                          ? 'bg-slate-200 text-[#190D33]'
                          : row.rank === 3
                            ? 'bg-orange-400 text-[#190D33]'
                            : 'bg-white/10 text-white/70'
                    }`}
                  >
                    #{row.rank}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-heading text-sm font-bold text-white">
                      {row.handle}
                    </p>
                    <p className="flex items-center gap-2 font-mono text-[10px] text-white/55">
                      <span>{row.accuracy} acc</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-300">
                        <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                        {row.streak}W
                      </span>
                    </p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-sm font-extrabold tabular-nums text-[#C4A8FF]">
                  {row.points.toLocaleString()}
                </span>
              </div>
            ))}
          </div>

          {pickedCount > 0 && (
            <div className="mt-4 rounded-2xl border border-[#8E5CF6]/35 bg-[#5B2FA3]/20 p-3.5 text-center text-xs text-white/80">
              You have <strong className="text-white">{pickedCount}</strong> active{' '}
              {pickedCount === 1 ? 'pick' : 'picks'} in this preview.
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
