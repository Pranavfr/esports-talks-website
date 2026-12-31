import { ListOrdered, Trophy } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import { HowItWorks } from '@/components/ui/HowItWorks'
import { Media } from '@/components/ui/Media'
import type { BrStandingRow } from '@esportstalks/backend'
import type { TournamentMatchItem } from './BattleRoyaleEngine'

interface LeaguePointsEngineProps {
  gameSlug: string
  matches: TournamentMatchItem[]
  standings?: BrStandingRow[]
}

interface LeagueRow {
  team: string
  p: number
  w: number
  d: number
  l: number
  pts: number
}

export function LeaguePointsEngine({
  gameSlug,
  matches,
  standings = [],
}: LeaguePointsEngineProps) {
  const tableMap = new Map<string, LeagueRow>()

  for (const m of matches) {
    if (m.status.toLowerCase() !== 'completed') continue
    const a = m.teamAName
    const b = m.teamBName
    if (!a || !b) continue

    const rowA = tableMap.get(a) ?? { team: a, p: 0, w: 0, d: 0, l: 0, pts: 0 }
    const rowB = tableMap.get(b) ?? { team: b, p: 0, w: 0, d: 0, l: 0, pts: 0 }
    const sA = m.teamAScore ?? 0
    const sB = m.teamBScore ?? 0

    rowA.p += 1
    rowB.p += 1
    if (sA > sB) {
      rowA.w += 1
      rowA.pts += 3
      rowB.l += 1
    } else if (sB > sA) {
      rowB.w += 1
      rowB.pts += 3
      rowA.l += 1
    } else {
      rowA.d += 1
      rowB.d += 1
      rowA.pts += 1
      rowB.pts += 1
    }
    tableMap.set(a, rowA)
    tableMap.set(b, rowB)
  }

  const rows = Array.from(tableMap.values()).sort(
    (a, b) => b.pts - a.pts || b.w - a.w
  )

  if (rows.length === 0 && standings.length > 0) {
    const maxPts = Math.max(1, ...standings.map((r) => r.totalPoints))
    const totalKills = standings.reduce(
      (sum, r) => sum + (r.rawElims ?? r.elimPoints),
      0
    )
    const leader = standings[0]
    return (
      <div className="space-y-4">
        <HowItWorks title="League standings legend">
          <strong>M</strong> = Matches · <strong>WWCD</strong> = Wins ·{' '}
          <strong>Kills</strong> = Eliminations · <strong>Points</strong> = Total
          points.
        </HowItWorks>

        {/* Snapshot Strip */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3">
            <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
              Teams
            </p>
            <p className="mt-1 font-mono text-xl font-black text-white tabular-nums">
              {standings.length}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3">
            <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
              Table Leader
            </p>
            <p className="mt-1 truncate font-heading text-base font-black text-amber-300 uppercase">
              {leader?.teamTag || leader?.teamName || '—'}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3">
            <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
              Total Kills
            </p>
            <p className="mt-1 font-mono text-xl font-black text-[#C4B5FD] tabular-nums">
              {totalKills.toLocaleString('en-US')}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3">
            <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
              Top Score
            </p>
            <p className="mt-1 font-mono text-xl font-black text-emerald-400 tabular-nums">
              {leader?.totalPoints ?? 0} PTS
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111115] text-white">
          <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#15151A] px-4 py-2.5">
            <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-white uppercase">
              <ListOrdered className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
              League Standings
            </span>
            <span className="font-mono text-[9px] text-[#9CA3AF] uppercase">
              {standings.length} Ranked
            </span>
          </div>
          <table className="w-full min-w-[480px] border-collapse text-left text-sm">
            <thead className="border-b border-white/[0.08] bg-[#0B0B10] font-mono text-[10px] font-bold tracking-wider text-[#9CA3AF] uppercase">
              <tr>
                <th className="w-14 px-4 py-3">#</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3 text-right">M</th>
                <th className="px-4 py-3 text-right">WWCD</th>
                <th className="px-4 py-3 text-right">Kills</th>
                <th className="px-4 py-3 text-right text-amber-300">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {standings.map((row) => {
                const pct = Math.max(4, Math.round((row.totalPoints / maxPts) * 100))
                const rowBg =
                  row.rank === 1
                    ? 'bg-amber-400/[0.07]'
                    : row.rank === 2
                      ? 'bg-slate-300/[0.04]'
                      : row.rank === 3
                        ? 'bg-orange-400/[0.04]'
                        : ''
                return (
                  <tr key={row.teamId} className={`transition hover:bg-white/[0.03] ${rowBg}`}>
                    <td className="px-4 py-3">
                      <span
                        className={`font-mono text-xs font-bold tabular-nums ${
                          row.rank === 1
                            ? 'text-amber-300'
                            : row.rank === 2
                              ? 'text-slate-200'
                              : row.rank === 3
                                ? 'text-orange-300'
                                : 'text-[#9CA3AF]'
                        }`}
                      >
                        #{row.rank}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-7 w-7 shrink-0">
                          <Media
                            src={row.teamLogoUrl}
                            alt={row.teamName}
                            fallbackText={row.teamTag || row.teamName}
                            className="h-full w-full"
                            imgClassName="h-full w-full object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)]"
                            rounded="none"
                          />
                        </div>
                        <span className="font-heading font-bold text-white">
                          {row.teamName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#9CA3AF]">
                      {row.matchesPlayed}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-bold tabular-nums text-amber-300">
                      {row.wwcd > 0 ? row.wwcd : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#D4D4D8]">
                      {row.rawElims !== undefined ? row.rawElims : row.elimPoints}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="ml-auto flex max-w-[120px] items-center justify-end gap-2">
                        <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-white/[0.06] sm:block">
                          <div
                            className={`h-full rounded-full ${
                              row.rank === 1 ? 'bg-amber-400' : 'bg-[#C4B5FD]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span
                          className={`font-mono text-sm font-black tabular-nums ${
                            row.rank === 1 ? 'text-amber-300' : 'text-[#C4B5FD]'
                          }`}
                        >
                          {row.totalPoints}
                        </span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  const maxPts = Math.max(1, ...rows.map((r) => r.pts))
  const completedMatches = matches.filter(
    (m) => m.status.toLowerCase() === 'completed'
  ).length

  return (
    <div className="space-y-4">
      <HowItWorks title="League table legend">
        <strong>P</strong> = Played · <strong>W</strong> = Wins (3 pts) ·{' '}
        <strong>D</strong> = Draws (1 pt) · <strong>L</strong> = Losses (0 pts).
      </HowItWorks>

      {rows.length === 0 ? (
        <EmptyState
          title="League table not populated yet"
          description="Standings will appear once completed matches are recorded."
          actionLabel="All tournaments"
          actionHref={`/${gameSlug}/tournaments`}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3">
              <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Teams
              </p>
              <p className="mt-1 font-mono text-xl font-black text-white tabular-nums">
                {rows.length}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3">
              <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Matches Done
              </p>
              <p className="mt-1 font-mono text-xl font-black text-white tabular-nums">
                {completedMatches}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3">
              <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Table Leader
              </p>
              <p className="mt-1 flex items-center gap-1.5 truncate font-heading text-base font-black text-amber-300 uppercase">
                <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {rows[0]?.team}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3">
              <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Leader Points
              </p>
              <p className="mt-1 font-mono text-xl font-black text-emerald-400 tabular-nums">
                {rows[0]?.pts ?? 0} PTS
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111115] text-white">
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#15151A] px-4 py-2.5">
              <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-white uppercase">
                <ListOrdered className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                League Points Table
              </span>
              <span className="font-mono text-[9px] text-[#9CA3AF] uppercase">
                W = 3 · D = 1 · L = 0
              </span>
            </div>
            <table className="w-full min-w-[500px] border-collapse text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#0B0B10] font-mono text-[10px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                <tr>
                  <th className="w-14 px-4 py-3">#</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3 text-right">P</th>
                  <th className="px-4 py-3 text-right text-emerald-400">W</th>
                  <th className="px-4 py-3 text-right">D</th>
                  <th className="px-4 py-3 text-right text-rose-400">L</th>
                  <th className="px-4 py-3 text-right text-amber-300">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {rows.map((r, idx) => {
                  const pct = Math.max(4, Math.round((r.pts / maxPts) * 100))
                  const rowBg =
                    idx === 0
                      ? 'bg-amber-400/[0.07]'
                      : idx === 1
                        ? 'bg-slate-300/[0.04]'
                        : idx === 2
                          ? 'bg-orange-400/[0.04]'
                          : ''
                  return (
                    <tr key={r.team} className={`transition hover:bg-white/[0.03] ${rowBg}`}>
                      <td className="px-4 py-3">
                        <span
                          className={`font-mono text-xs font-bold tabular-nums ${
                            idx === 0
                              ? 'text-amber-300'
                              : idx === 1
                                ? 'text-slate-200'
                                : idx === 2
                                  ? 'text-orange-300'
                                  : 'text-[#9CA3AF]'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-heading font-bold text-white">
                        {r.team}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#9CA3AF]">
                        {r.p}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-bold tabular-nums text-emerald-400">
                        {r.w}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#9CA3AF]">
                        {r.d}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-rose-400">
                        {r.l}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="ml-auto flex max-w-[120px] items-center justify-end gap-2">
                          <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-white/[0.06] sm:block">
                            <div
                              className={`h-full rounded-full ${
                                idx === 0 ? 'bg-amber-400' : 'bg-[#C4B5FD]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span
                            className={`font-mono text-sm font-black tabular-nums ${
                              idx === 0 ? 'text-amber-300' : 'text-[#C4B5FD]'
                            }`}
                          >
                            {r.pts}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
