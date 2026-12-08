'use client'

import { useState } from 'react'
import type { DemoPlayer, DemoTeam } from '@esportstalks/backend'

export function TransferEditor({
  players,
  teams,
}: {
  players: DemoPlayer[]
  teams: DemoTeam[]
}) {
  const [playerId, setPlayerId] = useState(players[0]?.id ?? '')
  const [toTeamId, setToTeamId] = useState(teams[0]?.id ?? '')
  const [credibility, setCredibility] = useState('official')
  const [summary, setSummary] = useState('')
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatusMsg(null)
    const selectedPlayer = players.find((p) => p.id === playerId)
    const res = await fetch('/api/roster/transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gameSlug: selectedPlayer?.gameSlug ?? 'bgmi',
        playerId,
        toTeamId: toTeamId || null,
        credibility,
        summary: summary || 'Roster move logged via EsportsTalks CMS.',
      }),
    })
    const data = (await res.json()) as { error?: string }
    setStatusMsg(
      res.ok ? 'Transfer recorded & roster updated!' : data.error ?? 'Failed'
    )
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5"
    >
      <h2 className="text-sm font-bold text-[#1A1233]">
        1-Click Rostermania Transfer
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1A1233]">
            Player
          </label>
          <select
            value={playerId}
            onChange={(e) => setPlayerId(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1A1233]"
          >
            {players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.ign} ({p.teamTag ?? 'Free Agent'})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1A1233]">
            Destination Team
          </label>
          <select
            value={toTeamId}
            onChange={(e) => setToTeamId(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1A1233]"
          >
            <option value="">Release to Free Agency</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} [{t.tag}]
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1A1233]">
            Status
          </label>
          <select
            value={credibility}
            onChange={(e) => setCredibility(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1A1233]"
          >
            <option value="official">Official</option>
            <option value="confirmed">Confirmed</option>
            <option value="rumor">Rumor (Does not update active roster)</option>
          </select>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-[#1A1233]">
          Transfer Headline / Note
        </label>
        <input
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="e.g. Signed ahead of BMPS 2026 Finals"
          className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1A1233]"
        />
      </div>
      <div className="flex items-center gap-4">
        <button
          type="submit"
          className="rounded-xl bg-[#6B2CD9] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#5A22BD]"
        >
          Log Transfer
        </button>
        {statusMsg && (
          <span className="text-xs text-[#6B2CD9]">{statusMsg}</span>
        )}
      </div>
    </form>
  )
}
