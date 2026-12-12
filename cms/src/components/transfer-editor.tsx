'use client'

import { useState } from 'react'
import type { DemoPlayer, DemoTeam } from '@esportstalks/backend'
import { SearchableSelect } from '@/components/ui/searchable-select'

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
  const [sourceUrl, setSourceUrl] = useState('')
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
        sourceUrl: sourceUrl || null,
      }),
    })
    const data = (await res.json()) as {
      error?: string
      queued?: boolean
      message?: string
    }
    setStatusMsg(
      !res.ok
        ? data.error ?? 'Failed'
        : data.queued
          ? data.message ?? 'Transfer submitted to Review Queue for Lead Approval!'
          : 'Transfer recorded & roster updated!'
    )
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5"
    >
      <h2 className="text-sm font-bold text-[#F4F1FA]">
        1-Click Rostermania Transfer
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            Player
          </label>
          <SearchableSelect
            value={playerId}
            onChange={setPlayerId}
            ariaLabel="Select player"
            searchPlaceholder="Search player IGN or team..."
            className="h-10 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 text-sm text-[#F4F1FA]"
            options={players.map((p) => ({
              value: p.id,
              label: p.ign,
              subtitle: p.teamTag ?? 'Free Agent',
              keywords: `${p.ign} ${p.realName ?? ''} ${p.teamTag ?? ''}`,
            }))}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            Destination Team
          </label>
          <SearchableSelect
            value={toTeamId}
            onChange={setToTeamId}
            ariaLabel="Select destination team"
            searchPlaceholder="Search team name or tag..."
            className="h-10 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 text-sm text-[#F4F1FA]"
            options={[
              { value: '', label: 'Release to Free Agency' },
              ...teams.map((t) => ({
                value: t.id,
                label: t.name,
                subtitle: t.tag,
                keywords: `${t.name} ${t.tag}`,
              })),
            ]}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            Status
          </label>
          <select
            value={credibility}
            onChange={(e) => setCredibility(e.target.value)}
            className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
          >
            <option value="official">Official</option>
            <option value="confirmed">Confirmed</option>
            <option value="rumor">Rumor (Does not update active roster)</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            Proof / Official Announcement URL (Required for Official/Confirmed)
          </label>
          <input
            type="url"
            required={credibility !== 'rumor'}
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://x.com/... or https://instagram.com/..."
            className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            Transfer Headline / Note
          </label>
          <input
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="e.g. Signed ahead of BMPS 2026 Finals"
            className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
          />
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button
          type="submit"
          className="rounded-xl bg-[#6B2CD9] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#5A22BD]"
        >
          Log Transfer
        </button>
        {statusMsg && (
          <span className="text-xs text-[#C4B5FD]">{statusMsg}</span>
        )}
      </div>
    </form>
  )
}
