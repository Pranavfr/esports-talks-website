import { EmptyState } from '@/components/ui/EmptyState'
import { HowItWorks } from '@/components/ui/HowItWorks'
import type { TournamentMatchItem } from './BattleRoyaleEngine'

interface LeaguePointsEngineProps {
  gameSlug: string
  matches: TournamentMatchItem[]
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
        <div className="et-card overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3 text-right">P</th>
                <th className="px-4 py-3 text-right">W</th>
                <th className="px-4 py-3 text-right">D</th>
                <th className="px-4 py-3 text-right">L</th>
                <th className="px-4 py-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DCF4]">
              {rows.map((r, idx) => (
                <tr key={r.team}>
                  <td className="px-4 py-3 font-bold tabular-nums text-[#5F5875]">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#2A1556]">{r.team}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.p}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.w}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.d}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.l}</td>
                  <td className="px-4 py-3 text-right font-extrabold tabular-nums text-[#5B2FA3]">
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
