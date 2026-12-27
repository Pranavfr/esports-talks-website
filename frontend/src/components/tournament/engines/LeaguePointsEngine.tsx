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
    return (
      <div className="space-y-5">
        <HowItWorks title="League standings legend">
          <strong>M</strong> = Matches · <strong>WWCD</strong> = Wins ·{' '}
          <strong>Kills</strong> = Eliminations · <strong>Points</strong> = Total
          points.
        </HowItWorks>
        <div className="overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/75 text-white backdrop-blur-xl">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
              <tr>
                <th className="px-4 py-3.5">#</th>
                <th className="px-4 py-3.5">Team</th>
                <th className="px-4 py-3.5 text-right">M</th>
                <th className="px-4 py-3.5 text-right">WWCD</th>
                <th className="px-4 py-3.5 text-right">Kills</th>
                <th className="px-4 py-3.5 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {standings.map((row) => (
                <tr key={row.teamId} className="transition hover:bg-white/[0.04]">
                  <td className="px-4 py-3 font-mono font-bold tabular-nums text-white/55">
                    {row.rank}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 shrink-0 overflow-hidden rounded-md border border-white/15 bg-[#120926] p-0.5">
                        <Media
                          src={row.teamLogoUrl}
                          alt={row.teamName}
                          fallbackText={row.teamTag || row.teamName}
                          className="h-full w-full"
                          imgClassName="h-full w-full object-contain"
                          rounded="none"
                        />
                      </div>
                      <span className="font-heading font-bold text-white">
                        {row.teamName}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-white/75">
                    {row.matchesPlayed}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-amber-300">
                    {row.wwcd}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-white/80">
                    {row.rawElims !== undefined ? row.rawElims : row.elimPoints}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-extrabold tabular-nums text-[#C4A8FF]">
                    {row.totalPoints}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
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
        <div className="overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/75 text-white backdrop-blur-xl">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
              <tr>
                <th className="px-4 py-3.5">#</th>
                <th className="px-4 py-3.5">Team</th>
                <th className="px-4 py-3.5 text-right">P</th>
                <th className="px-4 py-3.5 text-right">W</th>
                <th className="px-4 py-3.5 text-right">D</th>
                <th className="px-4 py-3.5 text-right">L</th>
                <th className="px-4 py-3.5 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.map((r, idx) => (
                <tr key={r.team} className="transition hover:bg-white/[0.04]">
                  <td className="px-4 py-3 font-mono font-bold tabular-nums text-white/55">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-3 font-heading font-bold text-white">
                    {r.team}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-white/75">
                    {r.p}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-emerald-300">
                    {r.w}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-white/65">
                    {r.d}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-rose-300">
                    {r.l}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-extrabold tabular-nums text-[#C4A8FF]">
                    {r.pts}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
