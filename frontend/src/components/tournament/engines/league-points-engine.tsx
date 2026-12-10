import { DataTable, EmptyState } from '@/components/ui/primitives'
import type { PublicTournamentDetail } from '../types'

export function LeaguePointsEngine({
  tournament,
}: {
  tournament: PublicTournamentDetail
}) {
  const tableMap = new Map<
    string,
    { name: string; tag: string; played: number; w: number; d: number; l: number; pts: number }
  >()

  for (const p of tournament.participants) {
    tableMap.set(p.teamName, {
      name: p.teamName,
      tag: p.teamTag,
      played: 0,
      w: 0,
      d: 0,
      l: 0,
      pts: p.circuitPointsEarned ?? 0,
    })
  }

  for (const m of tournament.matches) {
    if (m.status !== 'completed' || !m.teamAName || !m.teamBName) continue
    const a = tableMap.get(m.teamAName) ?? {
      name: m.teamAName,
      tag: m.teamATag ?? 'TM',
      played: 0,
      w: 0,
      d: 0,
      l: 0,
      pts: 0,
    }
    const b = tableMap.get(m.teamBName) ?? {
      name: m.teamBName,
      tag: m.teamBTag ?? 'TM',
      played: 0,
      w: 0,
      d: 0,
      l: 0,
      pts: 0,
    }
    const sA = m.teamAScore ?? 0
    const sB = m.teamBScore ?? 0
    a.played += 1
    b.played += 1
    if (sA > sB) {
      a.w += 1
      a.pts += 3
      b.l += 1
    } else if (sB > sA) {
      b.w += 1
      b.pts += 3
      a.l += 1
    } else {
      a.d += 1
      b.d += 1
      a.pts += 1
      b.pts += 1
    }
    tableMap.set(a.name, a)
    tableMap.set(b.name, b)
  }

  const rows = Array.from(tableMap.values()).sort((x, y) => y.pts - x.pts)

  return (
    <div className="space-y-4">
      <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
        League Standings
      </h2>
      {rows.length === 0 ? (
        <EmptyState title="No league participants yet" />
      ) : (
        <DataTable
          headers={[
            { label: '#' },
            { label: 'Team' },
            { label: 'P', align: 'right' },
            { label: 'W', align: 'right' },
            { label: 'D', align: 'right' },
            { label: 'L', align: 'right' },
            { label: 'Points', align: 'right' },
          ]}
        >
          {rows.map((r, idx) => (
            <tr key={r.name} className="hover:bg-[#1C2333]">
              <td className="px-4 py-3 font-display font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                #{idx + 1}
              </td>
              <td className="px-4 py-3 font-semibold text-[#E8ECF4]">
                {r.name}{' '}
                <span className="ml-1 text-xs text-[#9AA6BF]">[{r.tag}]</span>
              </td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">
                {r.played}
              </td>
              <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-300">
                {r.w}
              </td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">
                {r.d}
              </td>
              <td className="px-4 py-3 text-right font-mono tabular-nums text-[#FF876C]">
                {r.l}
              </td>
              <td className="px-4 py-3 text-right font-display font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                {r.pts}
              </td>
            </tr>
          ))}
        </DataTable>
      )}
    </div>
  )
}
