'use client'

import { useMemo, useState } from 'react'
import { Award, Crown, Flame, Search, Trophy, X } from 'lucide-react'
import { PredictionShell } from './PredictionShell'
import { SponsorSlot } from './SponsorSlot'
import type { PredictionArenaPayload } from './types'

export function LeaderboardPageClient({
  initialData,
}: {
  initialData: PredictionArenaPayload
}) {
  const [arena, setArena] = useState(initialData)
  const [query, setQuery] = useState('')

  async function refresh() {
    const res = await fetch('/api/pickem/arena', { cache: 'no-store' })
    if (res.ok) setArena((await res.json()) as PredictionArenaPayload)
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return arena.leaderboard
    return arena.leaderboard.filter(
      (r) =>
        r.username.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)
    )
  }, [arena.leaderboard, query])

  const podium = !query.trim() && filtered.length >= 3 ? filtered.slice(0, 3) : []

  return (
    <PredictionShell
      games={arena.games}
      profile={arena.profile}
      onAuthChanged={refresh}
    >
      <SponsorSlot
        variant="banner"
        label="LEADERBOARD SPONSOR SLOT"
        headline="Sponsor Season 01 Top Predictors Prize Pool — Put Your Brand on #1"
      />

      <div className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#11131C] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
            Season 01 Standings
          </span>
          <h1 className="font-heading text-2xl font-extrabold text-white">
            Global Predictor Leaderboard
          </h1>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search @username..."
            className="w-full rounded-lg border border-white/[0.08] bg-[#090A0F] py-2 pr-8 pl-8 text-xs text-white placeholder:text-white/35 focus:border-violet-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-white/45"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {podium.length === 3 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {podium.map((r, i) => (
            <div
              key={r.username}
              className={`rounded-xl border p-4 ${
                i === 0
                  ? 'border-amber-400/45 bg-gradient-to-br from-amber-500/15 to-[#11131C]'
                  : i === 1
                    ? 'border-slate-300/30 bg-[#11131C]'
                    : 'border-orange-400/30 bg-[#11131C]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase ${
                    i === 0
                      ? 'bg-amber-400 text-[#090A0F]'
                      : i === 1
                        ? 'bg-slate-200 text-[#090A0F]'
                        : 'bg-orange-300 text-[#090A0F]'
                  }`}
                >
                  {i === 0 ? <Crown className="h-3 w-3" /> : <Award className="h-3 w-3" />}
                  #{r.rank}
                </span>
                <span className="font-mono text-xs font-bold text-emerald-400">{r.accuracy}</span>
              </div>
              <p className="mt-3 font-heading text-lg font-extrabold text-white">{r.name}</p>
              <p className="font-mono text-xs text-violet-300">@{r.username}</p>
              <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-2.5 font-mono text-xs">
                <span className="text-white/50">{r.correctPicks} wins</span>
                <span className="font-extrabold text-amber-300">{r.totalEarned} ET</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#11131C]">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Trophy className="mx-auto h-8 w-8 text-amber-400/60" />
            <p className="mt-2 text-sm font-bold text-white">No predictors ranked yet</p>
            <p className="mt-1 text-xs text-white/50">
              Create your Predictor ID and lock your first prediction to take #1.
            </p>
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead className="border-b border-white/[0.08] bg-white/[0.03] font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Predictor</th>
                <th className="px-4 py-3 text-right">Wins</th>
                <th className="px-4 py-3 text-right">Accuracy</th>
                <th className="px-4 py-3 text-right">Streak</th>
                <th className="px-4 py-3 text-right">ET Earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filtered.map((r) => (
                <tr key={r.username} className="hover:bg-white/[0.03]">
                  <td className="px-4 py-3 font-mono font-extrabold text-white/80">#{r.rank}</td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-white">{r.name}</p>
                    <p className="font-mono text-[11px] text-white/45">@{r.username}</p>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                    {r.correctPicks}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400 tabular-nums">
                    {r.accuracy}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-orange-300 tabular-nums">
                    <span className="inline-flex items-center gap-0.5">
                      <Flame className="h-3 w-3" />
                      {r.streak}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-extrabold text-amber-300 tabular-nums">
                    {r.totalEarned}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </PredictionShell>
  )
}
