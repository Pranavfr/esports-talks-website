'use client'

import { useState } from 'react'
import Link from 'next/link'
import { scoreBrEntry } from '@esportstalks/backend/points'
import { isLobbyPointsEngine } from '@esportstalks/backend/engines'
import type { DemoTournament, DemoTeam } from '@esportstalks/backend'
import { SearchableSelect } from '@/components/ui/searchable-select'

interface GameMapMeta {
  id: string
  slug: string
  engineType: string
  mapPool: string[]
}

export function MatchEntryEditor({
  tournaments,
  teams,
  games = [],
}: {
  tournaments: DemoTournament[]
  teams: DemoTeam[]
  games?: GameMapMeta[]
}) {
  const brTournaments = tournaments.filter((t) => {
    const g = games.find((x) => x.slug === t.gameSlug)
    return !g || isLobbyPointsEngine(g.engineType)
  })
  const initialTournament = brTournaments[0] ?? tournaments[0]
  const [tournamentId, setTournamentId] = useState(initialTournament?.id ?? '')

  const selectedTournament =
    tournaments.find((t) => t.id === tournamentId) ?? initialTournament
  const selectedGame = games.find(
    (g) => g.slug === selectedTournament?.gameSlug
  )
  const gameMaps =
    selectedGame?.mapPool && selectedGame.mapPool.length > 0
      ? selectedGame.mapPool
      : ['Erangel', 'Miramar', 'Sanhok', 'Rondo']
  const gameTeams = teams.filter(
    (t) => !selectedTournament || t.gameSlug === selectedTournament.gameSlug
  )

  const [title, setTitle] = useState('Match 1')
  const [mapName, setMapName] = useState(gameMaps[0] ?? 'Erangel')
  const [rows, setRows] = useState(() =>
    gameTeams.slice(0, 16).map((t, idx) => ({
      teamId: t.id,
      teamName: t.name,
      placement: idx + 1,
      elims: 0,
    }))
  )
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  function handleTournamentChange(nextId: string) {
    setTournamentId(nextId)
    const nextT = tournaments.find((t) => t.id === nextId)
    const nextG = games.find((g) => g.slug === nextT?.gameSlug)
    const nextMaps =
      nextG?.mapPool && nextG.mapPool.length > 0
        ? nextG.mapPool
        : ['Erangel', 'Miramar', 'Sanhok', 'Rondo']
    setMapName(nextMaps[0] ?? 'Erangel')
    const nextTeams = teams.filter((t) => !nextT || t.gameSlug === nextT.gameSlug)
    setRows(
      nextTeams.slice(0, 16).map((t, idx) => ({
        teamId: t.id,
        teamName: t.name,
        placement: idx + 1,
        elims: 0,
      }))
    )
    setStatusMsg(null)
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatusMsg(null)
    const res = await fetch('/api/tournaments/match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'br',
        tournamentId,
        title,
        mapName,
        entries: rows.map((r) => ({
          teamId: r.teamId,
          placement: r.placement,
          elims: r.elims,
        })),
      }),
    })
    const data = (await res.json()) as { error?: string }
    setStatusMsg(
      res.ok
        ? 'Match scored, standings recalculated & pushed to frontend!'
        : data.error ?? 'Failed'
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#3B315E] bg-[#1A142D] px-4 py-2.5 text-xs text-[#C4B5FD]">
        <span>
          For Series/Bracket games (Valorant/CS2/etc.), player kills, stages, or
          match edits, open the tournament&apos;s Full Match Desk.
        </span>
        {tournamentId && (
          <Link
            href={`/tournaments/${tournamentId}`}
            className="font-bold text-white underline"
          >
            Open Unified Match Desk →
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            Tournament
          </label>
          <SearchableSelect
            value={tournamentId}
            onChange={handleTournamentChange}
            ariaLabel="Select tournament"
            searchPlaceholder="Search tournament..."
            className="h-10 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 text-sm text-[#F4F1FA]"
            options={brTournaments.map((t) => ({
              value: t.id,
              label: t.shortName,
              subtitle: t.gameSlug.toUpperCase(),
              keywords: `${t.name} ${t.shortName} ${t.gameSlug}`,
            }))}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            Match Title
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            Map
          </label>
          <select
            value={mapName}
            onChange={(e) => setMapName(e.target.value)}
            className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
          >
            {gameMaps.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#3B315E] bg-[#130F21]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#3B315E] bg-[#1A142D] text-[11px] font-bold uppercase text-[#C4B5FD]">
            <tr>
              <th className="px-4 py-3">Team ({selectedTournament?.gameSlug.toUpperCase()})</th>
              <th className="px-4 py-3">Placement (#)</th>
              <th className="px-4 py-3">Elims</th>
              <th className="px-4 py-3 text-right">Place Pts</th>
              <th className="px-4 py-3 text-right">Total Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2244]">
            {rows.map((r, i) => {
              const preview = scoreBrEntry(r.placement, r.elims)
              return (
                <tr key={r.teamId}>
                  <td className="px-4 py-2.5 font-semibold text-[#F4F1FA]">
                    {r.teamName}
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="number"
                      min={1}
                      max={32}
                      value={r.placement}
                      onChange={(e) => {
                        const next = [...rows]
                        next[i] = { ...r, placement: Number(e.target.value) }
                        setRows(next)
                      }}
                      className="w-20 rounded-lg border border-[#3B315E] bg-[#0D0A18] px-2.5 py-1 text-[#F4F1FA]"
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={r.elims}
                      onChange={(e) => {
                        const next = [...rows]
                        next[i] = { ...r, elims: Number(e.target.value) }
                        setRows(next)
                      }}
                      className="w-20 rounded-lg border border-[#3B315E] bg-[#0D0A18] px-2.5 py-1 text-[#F4F1FA]"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-[#F4F1FA]">
                    {preview.placementPoints} {preview.isWwcd ? '🍗' : ''}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-black text-[#F4F1FA]">
                    {preview.totalPoints}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          className="rounded-xl bg-[#6B2CD9] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#5A22BD]"
        >
          Save Match &amp; Recalculate Standings
        </button>
        {statusMsg && (
          <span className="text-xs text-[#C4B5FD]">{statusMsg}</span>
        )}
      </div>
    </form>
  )
}
