'use client'

import { useState } from 'react'
import { scoreBrEntry } from '@esportstalks/backend/points'
import type { DemoTournament, DemoTeam } from '@esportstalks/backend'

export function MatchEntryEditor({
  tournaments,
  teams,
}: {
  tournaments: DemoTournament[]
  teams: DemoTeam[]
}) {
  const [tournamentId, setTournamentId] = useState(tournaments[0]?.id ?? '')
  const [title, setTitle] = useState('Match 13 · Erangel')
  const [mapName, setMapName] = useState('Erangel')
  const [rows, setRows] = useState(
    teams.slice(0, 8).map((t, idx) => ({
      teamId: t.id,
      teamName: t.name,
      placement: idx + 1,
      elims: 0,
    }))
  )
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatusMsg(null)
    const res = await fetch('/api/tournaments/match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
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
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1A1233]">
            Tournament
          </label>
          <select
            value={tournamentId}
            onChange={(e) => setTournamentId(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1A1233]"
          >
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.shortName} ({t.gameSlug.toUpperCase()})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1A1233]">
            Match Title
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1A1233]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1A1233]">
            Map
          </label>
          <select
            value={mapName}
            onChange={(e) => setMapName(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1A1233]"
          >
            <option>Erangel</option>
            <option>Miramar</option>
            <option>Sanhok</option>
            <option>Rondo</option>
            <option>Vikendi</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#DCD6EC] bg-[#FFFFFF]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#DCD6EC] bg-[#F5F3FA] text-[11px] font-bold uppercase text-[#6B2CD9]">
            <tr>
              <th className="px-4 py-3">Team</th>
              <th className="px-4 py-3">Placement (#)</th>
              <th className="px-4 py-3">Elims</th>
              <th className="px-4 py-3 text-right">Place Pts</th>
              <th className="px-4 py-3 text-right">Total Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCD6EC]">
            {rows.map((r, i) => {
              const preview = scoreBrEntry(r.placement, r.elims)
              return (
                <tr key={r.teamId}>
                  <td className="px-4 py-2.5 font-semibold text-[#1A1233]">
                    {r.teamName}
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={r.placement}
                      onChange={(e) => {
                        const next = [...rows]
                        next[i] = { ...r, placement: Number(e.target.value) }
                        setRows(next)
                      }}
                      className="w-20 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1 text-[#1A1233]"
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
                      className="w-20 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1 text-[#1A1233]"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-[#1A1233]">
                    {preview.placementPoints} {preview.isWwcd ? '🍗' : ''}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-black text-[#1A1233]">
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
          <span className="text-xs text-[#6B2CD9]">{statusMsg}</span>
        )}
      </div>
    </form>
  )
}
