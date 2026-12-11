'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Crown, LayoutGrid, Table2 } from 'lucide-react'
import { Media } from '@/components/ui/media'
import { Card, Chip, DataTable, EmptyState } from '@/components/ui/primitives'
import { formatNumber } from '@/lib/format'
import type { PublicTournamentDetail } from '../types'

export function BattleRoyaleEngine({
  tournament,
  selectedStage,
}: {
  tournament: PublicTournamentDetail
  selectedStage: string
}) {
  const [layoutMode, setLayoutMode] = useState<'broadcast' | 'compact'>(
    tournament.pointsTableLayout === 'compact' ? 'compact' : 'broadcast'
  )

  const filteredMatches = useMemo(
    () =>
      selectedStage === 'all'
        ? tournament.matches
        : tournament.matches.filter((m) => m.stageName === selectedStage),
    [tournament.matches, selectedStage]
  )

  const activeStandings = useMemo(() => {
    if (selectedStage !== 'all' && tournament.stageStandings?.[selectedStage]) {
      return tournament.stageStandings[selectedStage]
    }
    return tournament.standings
  }, [selectedStage, tournament.stageStandings, tournament.standings])

  const lastMatchLabel =
    activeStandings.find((r) => r.lastMatchLabel)?.lastMatchLabel ||
    tournament.pointsTableLastMatchLabel ||
    (filteredMatches.length > 0
      ? `M${filteredMatches[filteredMatches.length - 1].matchNumber}`
      : null)

  const showLastMatchCol =
    Boolean(lastMatchLabel) ||
    activeStandings.some((r) => r.lastMatchPoints !== null && r.lastMatchPoints !== undefined)

  const maxMatchesPlayed = activeStandings.reduce(
    (max, r) => Math.max(max, r.matchesPlayed),
    0
  )

  const stageHeading =
    selectedStage !== 'all'
      ? selectedStage.toUpperCase()
      : tournament.pointsTableStageLabel?.trim().toUpperCase() ||
        'OVERALL STANDINGS'

  const rankBadgeClass = (rank: number) => {
    if (rank === 1) return 'bg-[#F59E0B] text-slate-950 font-black'
    if (rank === 2) return 'bg-[#CBD5E1] text-slate-900 font-black'
    if (rank === 3) return 'bg-[#B45309] text-white font-black'
    return 'text-slate-500 font-semibold'
  }

  return (
    <div className="space-y-8">
      {/* Overall Points Table */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
              Points Table
            </h2>
            {maxMatchesPlayed > 0 && (
              <span className="rounded-full border border-[#232B3D] bg-[#141925] px-2.5 py-0.5 text-[11px] font-semibold text-[#9AA6BF]">
                {maxMatchesPlayed} {maxMatchesPlayed === 1 ? 'Match' : 'Matches'} Played
              </span>
            )}
            {tournament.standingsMode === 'manual' && (
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                Official Final Summary
              </span>
            )}
          </div>

          {activeStandings.length > 0 && (
            <div className="inline-flex rounded-[10px] border border-[#232B3D] bg-[#141925] p-1">
              <button
                type="button"
                onClick={() => setLayoutMode('broadcast')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  layoutMode === 'broadcast'
                    ? 'bg-[var(--game-accent,#C6F135)] text-[#0B0E14]'
                    : 'text-[#9AA6BF] hover:text-[#E8ECF4]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Broadcast Sheet</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('compact')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  layoutMode === 'compact'
                    ? 'bg-[var(--game-accent,#C6F135)] text-[#0B0E14]'
                    : 'text-[#9AA6BF] hover:text-[#E8ECF4]'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>Dark Table</span>
              </button>
            </div>
          )}
        </div>

        {activeStandings.length === 0 ? (
          <EmptyState
            title="Standings not recorded yet"
            description="Points table will update automatically once match results or overall standings are published."
          />
        ) : layoutMode === 'broadcast' ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-slate-900 shadow-2xl">
            {/* Broadcast Header */}
            <div className="border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-slate-50 px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    {tournament.logoUrl && (
                      <img
                        src={tournament.logoUrl}
                        alt={tournament.shortName}
                        className="h-5 w-5 rounded object-cover"
                      />
                    )}
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                      {tournament.name}
                      {tournament.editionYear ? ` ${tournament.editionYear}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full bg-[#1D4ED8] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-white">
                      Standings
                    </span>
                    <h3 className="font-display text-xl font-black tracking-tight text-slate-950 sm:text-2xl">
                      {stageHeading}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                  <span className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 font-mono text-slate-800">
                    {maxMatchesPlayed} Matches
                  </span>
                  <span className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 font-mono text-slate-800">
                    {activeStandings.length} Squads
                  </span>
                </div>
              </div>
            </div>

            {/* Broadcast Standings Rows */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    <th className="w-12 px-4 py-3 text-center">#</th>
                    <th className="px-3 py-3">Squad</th>
                    <th className="px-3 py-3 text-center">MP</th>
                    <th className="px-3 py-3 text-center">WWCD</th>
                    <th className="px-3 py-3 text-center">Elims</th>
                    <th className="px-3 py-3 text-center">Place</th>
                    <th className="px-3 py-3 text-center">Bonus</th>
                    <th className="px-3 py-3 text-center">Total</th>
                    {showLastMatchCol && (
                      <th className="px-4 py-3 text-center">
                        {lastMatchLabel || 'Last'}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {activeStandings.map((row) => (
                    <tr
                      key={row.teamId}
                      className="transition hover:bg-slate-50/90"
                    >
                      <td className="px-4 py-2.5 text-center">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs tabular-nums ${rankBadgeClass(row.rank)}`}
                        >
                          {row.rank}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          {row.teamLogoUrl ? (
                            <img
                              src={row.teamLogoUrl}
                              alt={row.teamTag}
                              className="h-7 w-7 shrink-0 rounded-md border border-slate-200 bg-white object-contain p-0.5"
                            />
                          ) : (
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-100 font-mono text-[10px] font-bold text-slate-700">
                              {row.teamTag.slice(0, 4)}
                            </span>
                          )}
                          <div className="min-w-0">
                            <span className="font-display text-sm font-extrabold tracking-tight text-slate-900">
                              {row.teamTag}
                            </span>
                            <span className="ml-2 hidden text-xs font-medium text-slate-400 sm:inline">
                              {row.teamName}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-xs font-semibold tabular-nums text-slate-600">
                        {row.matchesPlayed}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-xs font-semibold tabular-nums text-slate-700">
                        {row.wwcd}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-xs font-semibold tabular-nums text-slate-700">
                        {formatNumber(row.elimPoints)}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-xs font-semibold tabular-nums text-slate-700">
                        {formatNumber(row.placementPoints)}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-xs font-semibold tabular-nums text-slate-500">
                        {formatNumber(row.bonusPoints ?? 0)}
                      </td>
                      <td className="px-3 py-2.5 text-center font-display text-base font-black tabular-nums text-[#2563EB]">
                        {formatNumber(row.totalPoints)}
                      </td>
                      {showLastMatchCol && (
                        <td className="px-4 py-2.5 text-center font-mono text-xs font-bold tabular-nums">
                          {row.lastMatchPoints === null ||
                          row.lastMatchPoints === undefined ? (
                            <span className="text-slate-300">—</span>
                          ) : row.isTopLastMatch ? (
                            <span className="inline-block rounded bg-[#FACC15] px-2 py-0.5 text-slate-950 font-black shadow-xs">
                              {row.lastMatchPoints > 0
                                ? `+${row.lastMatchPoints}`
                                : row.lastMatchPoints}
                            </span>
                          ) : (
                            <span className="text-slate-600">
                              {row.lastMatchPoints > 0
                                ? `+${row.lastMatchPoints}`
                                : row.lastMatchPoints}
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-[11px] font-semibold text-slate-500">
              <span>
                {tournament.status === 'completed'
                  ? 'OFFICIAL FINAL STANDINGS'
                  : 'TOURNAMENT STANDINGS'}
              </span>
              <span>
                Elims: {tournament.scoringRules?.elimPoints ?? 1} pt/kill · 1st:{' '}
                {tournament.scoringRules?.placementPoints?.['1'] ?? 10} pts
              </span>
            </div>
          </div>
        ) : (
          <DataTable
            headers={[
              { label: '#' },
              { label: 'Squad' },
              { label: 'MP', align: 'right' },
              { label: 'WWCD', align: 'right' },
              { label: 'Elims', align: 'right' },
              { label: 'Place', align: 'right' },
              { label: 'Bonus', align: 'right' },
              { label: 'Total', align: 'right' },
              ...(showLastMatchCol
                ? [{ label: lastMatchLabel || 'Last', align: 'right' as const }]
                : []),
            ]}
          >
            {activeStandings.map((row) => (
              <tr key={row.teamId} className="transition hover:bg-[#1C2333]">
                <td className="px-4 py-3 font-display font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                  #{row.rank}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <Media
                      src={row.teamLogoUrl}
                      alt={row.teamName}
                      slug={row.teamTag}
                      fallbackText={row.teamTag}
                      variant="logo"
                      className="h-8 w-8 shrink-0"
                      sizes="32px"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#E8ECF4]">
                        {row.teamTag}
                      </p>
                      <p className="text-xs text-[#9AA6BF]">{row.teamName}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {row.matchesPlayed}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-300">
                  {row.wwcd > 0 ? (
                    <span className="inline-flex items-center gap-1">
                      <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                      {row.wwcd}
                    </span>
                  ) : (
                    0
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatNumber(row.elimPoints)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatNumber(row.placementPoints)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-[#9AA6BF]">
                  {formatNumber(row.bonusPoints ?? 0)}
                </td>
                <td className="px-4 py-3 text-right font-display font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                  {formatNumber(row.totalPoints)}
                </td>
                {showLastMatchCol && (
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {row.lastMatchPoints === null ||
                    row.lastMatchPoints === undefined ? (
                      '—'
                    ) : row.isTopLastMatch ? (
                      <span className="rounded bg-amber-400 px-1.5 py-0.5 text-xs font-bold text-slate-950">
                        {row.lastMatchPoints > 0
                          ? `+${row.lastMatchPoints}`
                          : row.lastMatchPoints}
                      </span>
                    ) : (
                      <span>
                        {row.lastMatchPoints > 0
                          ? `+${row.lastMatchPoints}`
                          : row.lastMatchPoints}
                      </span>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </DataTable>
        )}
      </section>

      {/* Match-by-Match Lobby Breakdown */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
          Match Lobbies ({filteredMatches.length})
        </h2>
        {filteredMatches.length === 0 ? (
          <EmptyState
            title="No individual match lobbies logged"
            description={
              activeStandings.length > 0
                ? 'Overall tournament standings are displayed above.'
                : 'No matches recorded for this stage yet.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredMatches.map((m) => (
              <Card key={m.id} className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold text-[#E8ECF4]">
                      Match #{m.matchNumber}
                      {m.title ? ` · ${m.title}` : ''}
                    </p>
                    <p className="text-xs text-[#9AA6BF]">
                      {m.stageName || 'Main Stage'}
                      {m.mapName ? ` · ${m.mapName}` : ''}
                    </p>
                  </div>
                  <Chip>{m.status}</Chip>
                </div>

                {m.brResults.length > 0 ? (
                  <div className="divide-y divide-[#232B3D] rounded-[10px] border border-[#232B3D] bg-[#0B0E14]">
                    {m.brResults.slice(0, 5).map((b) => (
                      <div
                        key={`${m.id}-${b.teamId}`}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-6 font-mono font-bold text-[var(--game-accent,#C6F135)]">
                            #{b.placement}
                          </span>
                          <span className="font-medium text-[#E8ECF4]">
                            {b.teamName}
                          </span>
                        </span>
                        <span className="font-mono text-[#9AA6BF]">
                          {b.elims} kills ·{' '}
                          <strong className="text-[#E8ECF4]">
                            {b.totalPoints} pts
                          </strong>
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#9AA6BF]">
                    Match results pending.
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Player Stats */}
      {tournament.playerStats.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
            Top Fraggers
          </h2>
          <DataTable
            headers={[
              { label: 'Player' },
              { label: 'Team' },
              { label: 'Matches', align: 'right' },
              { label: 'Finishes', align: 'right' },
              { label: 'Damage', align: 'right' },
              { label: 'MVPs', align: 'right' },
            ]}
          >
            {tournament.playerStats.slice(0, 15).map((ps) => (
              <tr key={ps.playerId} className="hover:bg-[#1C2333]">
                <td className="px-4 py-3 font-semibold text-[#E8ECF4]">
                  <div className="flex items-center gap-2.5">
                    <Media
                      src={ps.playerPhotoUrl}
                      alt={ps.playerIgn}
                      slug={ps.playerSlug || ps.playerId}
                      fallbackText={ps.playerIgn}
                      variant="photo"
                      className="h-8 w-8 shrink-0"
                      sizes="32px"
                    />
                    {ps.playerSlug ? (
                      <Link
                        href={`/${tournament.gameSlug}/players/${ps.playerSlug}`}
                        className="hover:text-[var(--game-accent,#C6F135)] hover:underline"
                      >
                        {ps.playerIgn}
                      </Link>
                    ) : (
                      <span>{ps.playerIgn}</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-[#9AA6BF]">
                  {ps.teamTag || '—'}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {ps.matchesPlayed}
                </td>
                <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                  {formatNumber(ps.elims)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatNumber(ps.damage)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {ps.mvps}
                </td>
              </tr>
            ))}
          </DataTable>
        </section>
      )}
    </div>
  )
}
