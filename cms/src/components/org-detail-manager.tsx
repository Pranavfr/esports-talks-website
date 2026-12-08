'use client'

import { useState } from 'react'
import Link from 'next/link'

interface GameOption {
  id: string
  shortName: string
  name: string
  rolesSchema: string[]
}

interface ExistingPlayer {
  id: string
  ign: string
  gameId: string
  gameName: string
  role: string
  orgName: string | null
}

interface OrgDetail {
  id: string
  name: string
  shortCode: string
  teams: { id: string; name: string; tag: string; gameId: string; gameName: string }[]
  players: { id: string; ign: string; role: string; gameName: string; status: string }[]
}

export function OrgDetailManager({
  org,
  games,
  allPlayers,
}: {
  org: OrgDetail
  games: GameOption[]
  allPlayers: ExistingPlayer[]
}) {
  // Add Team under Org
  const [teamGameId, setTeamGameId] = useState(games[0]?.id ?? '')
  const [teamName, setTeamName] = useState(org.name)
  const [teamTag, setTeamTag] = useState(org.shortCode)
  const [teamMsg, setTeamMsg] = useState<string | null>(null)

  // Add New Player directly under Org
  const [playerGameId, setPlayerGameId] = useState(games[0]?.id ?? '')
  const selectedGame = games.find((g) => g.id === playerGameId)
  const gameRoles = selectedGame?.rolesSchema ?? ['Player']
  const [ign, setIgn] = useState('')
  const [realName, setRealName] = useState('')
  const [role, setRole] = useState(gameRoles[0] ?? 'Assaulter')
  const [playerMsg, setPlayerMsg] = useState<string | null>(null)

  // Sign existing player to this Org
  const [assignPlayerId, setAssignPlayerId] = useState(allPlayers[0]?.id ?? '')
  const [assignRole, setAssignRole] = useState('Assaulter')
  const [assignSummary, setAssignSummary] = useState('')
  const [assignSourceUrl, setAssignSourceUrl] = useState('')
  const [assignMsg, setAssignMsg] = useState<string | null>(null)

  async function onCreateTeam(e: React.FormEvent) {
    e.preventDefault()
    setTeamMsg(null)
    const res = await fetch('/api/teams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orgId: org.id,
        gameId: teamGameId,
        name: teamName,
        tag: teamTag,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setTeamMsg(res.ok ? 'Team linked to org! Refreshing...' : data.error ?? 'Failed')
    if (res.ok) window.location.reload()
  }

  async function onCreatePlayerUnderOrg(e: React.FormEvent) {
    e.preventDefault()
    setPlayerMsg(null)
    const matchingTeam = org.teams.find((t) => t.gameId === playerGameId)
    const res = await fetch('/api/players', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gameId: playerGameId,
        currentOrgId: org.id,
        currentTeamId: matchingTeam?.id ?? null,
        ign,
        realName,
        role,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setPlayerMsg(res.ok ? 'Player created under org!' : data.error ?? 'Failed')
    if (res.ok) window.location.reload()
  }

  async function onAssignExisting(e: React.FormEvent) {
    e.preventDefault()
    setAssignMsg(null)
    const res = await fetch('/api/players/switch-org', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: assignPlayerId,
        toOrgId: org.id,
        role: assignRole,
        credibility: 'official',
        summary: assignSummary || `Signed by ${org.name}`,
        sourceUrl: assignSourceUrl,
        postToTransfers: true,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setAssignMsg(res.ok ? 'Player signed to org & career history updated!' : data.error ?? 'Failed')
    if (res.ok) window.location.reload()
  }

  return (
    <div className="space-y-6">
      {/* Org Game Teams + Players Lists */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-purple-500/20 bg-[#100822] p-5">
          <h2 className="text-sm font-bold text-white">
            Game Rosters / Teams ({org.teams.length})
          </h2>
          <div className="space-y-2 text-xs">
            {org.teams.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-xl border border-purple-500/15 bg-[#080412] px-3 py-2.5"
              >
                <span className="font-bold text-white">
                  {t.name} [{t.tag}]
                </span>
                <span className="rounded bg-purple-600/30 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                  {t.gameName}
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={onCreateTeam} className="space-y-2 border-t border-purple-500/15 pt-4">
            <p className="text-xs font-bold text-purple-300">
              + Add Roster in a Game
            </p>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={teamGameId}
                onChange={(e) => setTeamGameId(e.target.value)}
                className="rounded-xl border border-purple-500/30 bg-[#080412] px-2.5 py-2 text-xs text-white"
              >
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.shortName}
                  </option>
                ))}
              </select>
              <input
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Team Name"
                className="rounded-xl border border-purple-500/30 bg-[#080412] px-2.5 py-2 text-xs text-white"
              />
              <input
                required
                value={teamTag}
                onChange={(e) => setTeamTag(e.target.value)}
                placeholder="Tag"
                className="rounded-xl border border-purple-500/30 bg-[#080412] px-2.5 py-2 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-500"
            >
              Add Game Roster
            </button>
            {teamMsg && <p className="text-xs text-purple-300">{teamMsg}</p>}
          </form>
        </div>

        <div className="space-y-4 rounded-2xl border border-purple-500/20 bg-[#100822] p-5">
          <h2 className="text-sm font-bold text-white">
            Players Under {org.name} ({org.players.length})
          </h2>
          <div className="space-y-2 text-xs">
            {org.players.map((p) => (
              <Link
                key={p.id}
                href={`/players/${p.id}`}
                className="flex items-center justify-between rounded-xl border border-purple-500/15 bg-[#080412] px-3 py-2.5 hover:border-purple-400/50"
              >
                <span className="font-bold text-white">{p.ign}</span>
                <span className="text-purple-300">
                  {p.gameName} · {p.role}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Bidirectional Player Addition Forms */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={onCreatePlayerUnderOrg}
          className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#100822] p-5"
        >
          <h3 className="text-sm font-bold text-white">
            + Create New Player Directly Under {org.name}
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={playerGameId}
              onChange={(e) => {
                const gid = e.target.value
                setPlayerGameId(gid)
                const g = games.find((x) => x.id === gid)
                if (g?.rolesSchema?.[0]) setRole(g.rolesSchema[0])
              }}
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            >
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            >
              {gameRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Player IGN"
              value={ign}
              onChange={(e) => setIgn(e.target.value)}
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Real Name"
              value={realName}
              onChange={(e) => setRealName(e.target.value)}
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-500"
          >
            Create Player &amp; Link to Org
          </button>
          {playerMsg && <p className="text-xs text-purple-300">{playerMsg}</p>}
        </form>

        <form
          onSubmit={onAssignExisting}
          className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#100822] p-5"
        >
          <h3 className="text-sm font-bold text-white">
            + Sign Existing Player to {org.name} (With Proof)
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={assignPlayerId}
              onChange={(e) => setAssignPlayerId(e.target.value)}
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            >
              {allPlayers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.ign} ({p.gameName} · {p.orgName ?? 'Free Agent'})
                </option>
              ))}
            </select>
            <input
              required
              value={assignRole}
              onChange={(e) => setAssignRole(e.target.value)}
              placeholder="Role in Org"
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            />
          </div>
          <input
            required
            value={assignSourceUrl}
            onChange={(e) => setAssignSourceUrl(e.target.value)}
            placeholder="Proof URL (https://x.com/... or official post) — REQUIRED"
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
          />
          <input
            required
            value={assignSummary}
            onChange={(e) => setAssignSummary(e.target.value)}
            placeholder="Signing summary note"
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-500"
          >
            Sign Player &amp; Update History
          </button>
          {assignMsg && <p className="text-xs text-purple-300">{assignMsg}</p>}
        </form>
      </div>
    </div>
  )
}
