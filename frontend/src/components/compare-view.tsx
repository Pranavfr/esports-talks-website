'use client'

import Link from 'next/link'
import { useState } from 'react'
import { GitCompare } from 'lucide-react'
import type { PlayerData } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Card, Chip, DataTable, EmptyState } from '@/components/ui/primitives'
import { formatNumber } from '@/lib/format'

export function CompareView({
  gameSlug,
  players,
  initialA,
  initialB,
}: {
  gameSlug: string
  players: PlayerData[]
  initialA?: string
  initialB?: string
}) {
  const defaultA =
    (initialA && players.find((p) => p.slug === initialA)?.slug) ||
    players[0]?.slug ||
    ''
  const defaultB =
    (initialB && players.find((p) => p.slug === initialB)?.slug) ||
    players[1]?.slug ||
    players[0]?.slug ||
    ''

  const [slugA, setSlugA] = useState(defaultA)
  const [slugB, setSlugB] = useState(defaultB)

  function updateQuery(nextA: string, nextB: string) {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    if (nextA) url.searchParams.set('a', nextA)
    if (nextB) url.searchParams.set('b', nextB)
    window.history.replaceState(null, '', url.toString())
  }

  if (players.length < 2) {
    return (
      <EmptyState
        title="Not enough players to compare"
        description="At least two players are needed for head-to-head comparison."
      />
    )
  }

  const playerA = players.find((p) => p.slug === slugA) ?? players[0]!
  const playerB = players.find((p) => p.slug === slugB) ?? players[1]!

  const avgA =
    playerA.matchesPlayed > 0
      ? Number((playerA.totalElims / playerA.matchesPlayed).toFixed(2))
      : 0
  const avgB =
    playerB.matchesPlayed > 0
      ? Number((playerB.totalElims / playerB.matchesPlayed).toFixed(2))
      : 0

  const rows = [
    {
      label: 'Total Finishes',
      valA: playerA.totalElims,
      valB: playerB.totalElims,
      displayA: formatNumber(playerA.totalElims),
      displayB: formatNumber(playerB.totalElims),
    },
    {
      label: 'Matches Played',
      valA: playerA.matchesPlayed,
      valB: playerB.matchesPlayed,
      displayA: formatNumber(playerA.matchesPlayed),
      displayB: formatNumber(playerB.matchesPlayed),
    },
    {
      label: 'Avg Finishes / Match',
      valA: avgA,
      valB: avgB,
      displayA: avgA.toFixed(2),
      displayB: avgB.toFixed(2),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Pickers */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="compare-player-a"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#9AA6BF]"
            >
              Player A
            </label>
            <select
              id="compare-player-a"
              value={slugA}
              onChange={(e) => {
                setSlugA(e.target.value)
                updateQuery(e.target.value, slugB)
              }}
              className="h-11 w-full rounded-[10px] border border-[#2A3142] bg-[#0B0E14] px-3.5 text-sm text-[#E8ECF4]"
            >
              {players.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.ign} {p.teamTag ? `[${p.teamTag}]` : '(Free Agent)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="compare-player-b"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#9AA6BF]"
            >
              Player B
            </label>
            <select
              id="compare-player-b"
              value={slugB}
              onChange={(e) => {
                setSlugB(e.target.value)
                updateQuery(slugA, e.target.value)
              }}
              className="h-11 w-full rounded-[10px] border border-[#2A3142] bg-[#0B0E14] px-3.5 text-sm text-[#E8ECF4]"
            >
              {players.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.ign} {p.teamTag ? `[${p.teamTag}]` : '(Free Agent)'}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Side-by-side Player Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[playerA, playerB].map((p, idx) => (
          <Card key={`${p.id}-${idx}`} className="flex items-center gap-4 p-5">
            <Media
              src={p.photoUrl}
              alt={p.ign}
              slug={p.slug}
              fallbackText={p.ign}
              variant="photo"
              className="h-16 w-16 shrink-0"
              sizes="64px"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Chip tone="accent">{p.role}</Chip>
                <span className="text-xs text-[#9AA6BF]">{p.nationality}</span>
              </div>
              <Link
                href={`/${gameSlug}/players/${p.slug}`}
                className="mt-1.5 block truncate font-display text-xl font-bold text-[#E8ECF4] hover:text-[var(--game-accent,#C6F135)]"
              >
                {p.ign}
              </Link>
              <p className="text-xs text-[#9AA6BF]">
                {p.teamName ?? 'Free Agent'}
              </p>
            </div>
          </Card>
        ))}
      </div>

      {/* Stats Comparison Table */}
      <DataTable
        headers={[
          { label: 'Metric' },
          { label: playerA.ign, align: 'right' },
          { label: playerB.ign, align: 'right' },
        ]}
      >
        {rows.map((r) => {
          const aBetter = r.valA > r.valB
          const bBetter = r.valB > r.valA
          return (
            <tr key={r.label} className="hover:bg-[#1C2333]">
              <td className="px-4 py-3.5 font-medium text-[#9AA6BF]">
                <span className="inline-flex items-center gap-2">
                  <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
                  {r.label}
                </span>
              </td>
              <td
                className={`px-4 py-3.5 text-right font-mono text-sm font-bold tabular-nums ${
                  aBetter
                    ? 'text-[var(--game-accent,#C6F135)]'
                    : 'text-[#E8ECF4]'
                }`}
              >
                {r.displayA}
                {aBetter && (
                  <span className="ml-2 rounded bg-[var(--game-accent,#C6F135)]/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--game-accent,#C6F135)]">
                    Higher
                  </span>
                )}
              </td>
              <td
                className={`px-4 py-3.5 text-right font-mono text-sm font-bold tabular-nums ${
                  bBetter
                    ? 'text-[var(--game-accent,#C6F135)]'
                    : 'text-[#E8ECF4]'
                }`}
              >
                {r.displayB}
                {bBetter && (
                  <span className="ml-2 rounded bg-[var(--game-accent,#C6F135)]/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--game-accent,#C6F135)]">
                    Higher
                  </span>
                )}
              </td>
            </tr>
          )
        })}
      </DataTable>
    </div>
  )
}
