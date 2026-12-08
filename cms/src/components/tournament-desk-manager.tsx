'use client'

import { useState } from 'react'
import Link from 'next/link'

interface PlayerRowState {
  playerId: string
  ign: string
  realName: string | null
  role: string
  status: string
  matchesPlayed: number
  elims: number
  assists: number
  damage: number
  mvps: number
  notes: string
}

interface ParticipatingTeamState {
  participantId: string
  teamId: string
  orgId: string | null
  teamName: string
  teamTag: string
  orgName: string | null
  seedType: 'invited' | 'qualified'
  finalPlacement: number | null
  prizeWonInr: number
  prizeWonUsd: number
  circuitPointsEarned: number
  sourceUrl: string | null
  players: PlayerRowState[]
}

interface DeskData {
  tournament: {
    id: string
    gameId: string
    name: string
    shortName: string
    tier: string
    status: string
    organizer: string | null
    venue: string | null
    prizePoolInr: number
    prizePoolUsd: number
    sourceUrl: string | null
    verifiedLocked: boolean
  }
  game: { id: string; name: string; shortName: string } | null
  participatingTeams: {
    participantId: string
    teamId: string
    orgId: string | null
    teamName: string
    teamTag: string
    orgName: string | null
    seedType: string
    finalPlacement: number | null
    prizeWonInr: number
    prizeWonUsd: number
    circuitPointsEarned: number
    sourceUrl: string | null
    players: PlayerRowState[]
  }[]
  allGameTeams: { id: string; name: string; tag: string; orgId: string | null }[]
  allOrgs: { id: string; name: string; shortCode: string }[]
  allGamePlayers: { id: string; ign: string; realName: string | null; role: string; status: string }[]
}

export function TournamentDeskManager({
  desk,
  tiers,
}: {
  desk: DeskData
  tiers: { id: string; name: string }[]
}) {
  const [teamsState, setTeamsState] = useState<ParticipatingTeamState[]>(
    desk.participatingTeams.map((pt) => ({
      ...pt,
      seedType: pt.seedType === 'invited' ? 'invited' : 'qualified',
    }))
  )

  // Bulk add picker state
  const [selectedOrgIds, setSelectedOrgIds] = useState<string[]>([])
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([])
  const [orgSearch, setOrgSearch] = useState('')
  const [seedType, setSeedType] = useState<'qualified' | 'invited'>('qualified')
  const [addingMsg, setAddingMsg] = useState<string | null>(null)

  // Mass save state
  const [proofUrl, setProofUrl] = useState(desk.tournament.sourceUrl ?? '')
  const [savingAll, setSavingAll] = useState(false)
  const [saveMsg, setSaveMsg] = useState<string | null>(null)

  // Metadata edit state
  const [statusVal, setStatusVal] = useState(desk.tournament.status)
  const [tierVal, setTierVal] = useState(desk.tournament.tier)
  const [verifiedLocked, setVerifiedLocked] = useState(
    desk.tournament.verifiedLocked
  )
  const [metaMsg, setMetaMsg] = useState<string | null>(null)

  // Stand-in picker per team
  const [standInByTeam, setStandInByTeam] = useState<Record<string, string>>({})

  const alreadyParticipatingTeamIds = new Set(teamsState.map((t) => t.teamId))
  const alreadyParticipatingOrgIds = new Set(
    teamsState.map((t) => t.orgId).filter(Boolean)
  )

  function toggleOrg(id: string) {
    setSelectedOrgIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  function toggleTeam(id: string) {
    setSelectedTeamIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  async function handleBulkAdd() {
    setAddingMsg(null)
    if (selectedOrgIds.length === 0 && selectedTeamIds.length === 0) {
      setAddingMsg('Select at least one Organization or Team to add.')
      return
    }
    const res = await fetch('/api/tournaments/bulk-teams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tournamentId: desk.tournament.id,
        orgIds: selectedOrgIds,
        teamIds: selectedTeamIds,
        seedType,
      }),
    })
    const data = (await res.json()) as { error?: string; addedCount?: number }
    if (!res.ok) {
      setAddingMsg(data.error ?? 'Failed to add teams')
      return
    }
    setAddingMsg(`Added ${data.addedCount ?? 0} team(s)! Reloading rosters...`)
    window.location.reload()
  }

  function updateTeamField(
    teamIndex: number,
    patch: Partial<ParticipatingTeamState>
  ) {
    setTeamsState((prev) => {
      const next = [...prev]
      next[teamIndex] = { ...next[teamIndex], ...patch }
      return next
    })
  }

  function updatePlayerStat(
    teamIndex: number,
    playerIndex: number,
    patch: Partial<PlayerRowState>
  ) {
    setTeamsState((prev) => {
      const next = [...prev]
      const team = next[teamIndex]
      const players = [...team.players]
      players[playerIndex] = { ...players[playerIndex], ...patch }
      next[teamIndex] = { ...team, players }
      return next
    })
  }

  function addStandInPlayer(teamIndex: number) {
    const team = teamsState[teamIndex]
    const pid = standInByTeam[team.teamId] || desk.allGamePlayers[0]?.id
    if (!pid) return
    if (team.players.some((p) => p.playerId === pid)) return
    const p = desk.allGamePlayers.find((x) => x.id === pid)
    if (!p) return
    updateTeamField(teamIndex, {
      players: [
        ...team.players,
        {
          playerId: p.id,
          ign: p.ign,
          realName: p.realName,
          role: p.role,
          status: p.status,
          matchesPlayed: 0,
          elims: 0,
          assists: 0,
          damage: 0,
          mvps: 0,
          notes: 'Stand-in',
        },
      ],
    })
  }

  async function handleRemoveTeam(teamId: string) {
    const res = await fetch('/api/tournaments/remove-team', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tournamentId: desk.tournament.id, teamId }),
    })
    if (res.ok) {
      setTeamsState((prev) => prev.filter((t) => t.teamId !== teamId))
    }
  }

  async function handleMassSave(e: React.FormEvent) {
    e.preventDefault()
    setSaveMsg(null)
    setSavingAll(true)
    try {
      const payload = {
        tournamentId: desk.tournament.id,
        sourceUrl: proofUrl,
        teams: teamsState.map((t) => ({
          teamId: t.teamId,
          seedType: t.seedType,
          finalPlacement: t.finalPlacement,
          prizeWonInr: t.prizeWonInr,
          prizeWonUsd: t.prizeWonUsd,
          circuitPointsEarned: t.circuitPointsEarned,
        })),
        playerStats: teamsState.flatMap((t) =>
          t.players.map((p) => ({
            playerId: p.playerId,
            teamId: t.teamId,
            matchesPlayed: p.matchesPlayed,
            elims: p.elims,
            assists: p.assists,
            damage: p.damage,
            mvps: p.mvps,
            teamPlacement: t.finalPlacement,
            notes: p.notes || null,
          }))
        ),
      }
      const res = await fetch('/api/tournaments/mass-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as {
        error?: string
        teamsUpdated?: number
        playersUpdated?: number
      }
      setSaveMsg(
        res.ok
          ? `Saved ${data.teamsUpdated} team placements & updated ${data.playersUpdated} player career totals!`
          : data.error ?? 'Failed to mass-save'
      )
    } finally {
      setSavingAll(false)
    }
  }

  async function handleSaveMeta() {
    setMetaMsg(null)
    const res = await fetch('/api/tournaments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: desk.tournament.id,
        gameId: desk.tournament.gameId,
        name: desk.tournament.name,
        shortName: desk.tournament.shortName,
        tier: tierVal,
        status: statusVal,
        organizer: desk.tournament.organizer || 'EsportsTalks',
        venue: desk.tournament.venue || 'Online',
        prizePoolInr: desk.tournament.prizePoolInr,
        prizePoolUsd: desk.tournament.prizePoolUsd,
        sourceUrl: proofUrl || desk.tournament.sourceUrl,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setMetaMsg(res.ok ? 'Tournament status/tier updated!' : data.error ?? 'Failed')
  }

  async function handleToggleLock() {
    const res = await fetch('/api/tournaments/lock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tournamentId: desk.tournament.id,
        locked: !verifiedLocked,
      }),
    })
    if (res.ok) setVerifiedLocked(!verifiedLocked)
  }

  const filteredOrgs = desk.allOrgs.filter(
    (o) =>
      !orgSearch.trim() ||
      o.name.toLowerCase().includes(orgSearch.toLowerCase()) ||
      o.shortCode.toLowerCase().includes(orgSearch.toLowerCase())
  )

  return (
    <div className="space-y-8">
      {/* Quick Status, Tier & Lock Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-500/20 bg-[#100822] p-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={tierVal}
            onChange={(e) => setTierVal(e.target.value)}
            className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-1.5 text-white"
          >
            {tiers.map((t) => (
              <option key={t.id} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={statusVal}
            onChange={(e) => setStatusVal(e.target.value)}
            className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-1.5 text-white"
          >
            <option value="upcoming">Upcoming</option>
            <option value="live">Live</option>
            <option value="completed">Past (Completed)</option>
          </select>
          <button
            type="button"
            onClick={handleSaveMeta}
            className="rounded-xl bg-purple-600 px-3.5 py-1.5 font-bold text-white hover:bg-purple-500"
          >
            Update Status/Tier
          </button>
          {metaMsg && <span className="text-purple-300">{metaMsg}</span>}
        </div>

        <button
          type="button"
          onClick={handleToggleLock}
          className={`rounded-xl border px-3.5 py-1.5 font-bold ${
            verifiedLocked
              ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
              : 'border-purple-500/30 bg-[#080412] text-purple-200'
          }`}
        >
          {verifiedLocked ? '🔒 Verified & Locked (Unlock)' : '🔓 Unlocked (Lock)'}
        </button>
      </div>

      {/* Step 1: Bulk Add Participating Orgs / Teams */}
      <div className="space-y-4 rounded-2xl border border-purple-500/20 bg-[#100822] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white">
              Step 1 · Add Participating Organizations / Teams ({desk.game?.shortName})
            </h2>
            <p className="text-[11px] text-purple-200/70">
              Select organizations or teams competing in this tournament. Players
              from each organization in {desk.game?.shortName} load automatically
              below.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={seedType}
              onChange={(e) =>
                setSeedType(e.target.value as 'qualified' | 'invited')
              }
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-1.5 text-xs text-white"
            >
              <option value="qualified">Qualified</option>
              <option value="invited">Invited</option>
            </select>
            <button
              type="button"
              onClick={handleBulkAdd}
              className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-500"
            >
              + Add Selected ({selectedOrgIds.length + selectedTeamIds.length})
            </button>
          </div>
        </div>

        <input
          value={orgSearch}
          onChange={(e) => setOrgSearch(e.target.value)}
          placeholder="Filter organizations..."
          className="w-full max-w-sm rounded-xl border border-purple-500/25 bg-[#080412] px-3 py-1.5 text-xs text-white"
        />

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {filteredOrgs.map((o) => {
            const added = alreadyParticipatingOrgIds.has(o.id)
            const checked = selectedOrgIds.includes(o.id)
            return (
              <label
                key={o.id}
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                  added
                    ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300 opacity-70'
                    : checked
                      ? 'border-purple-400 bg-purple-600/25 text-white'
                      : 'border-purple-500/20 bg-[#080412] text-purple-100'
                }`}
              >
                <input
                  type="checkbox"
                  disabled={added}
                  checked={added || checked}
                  onChange={() => toggleOrg(o.id)}
                />
                <span className="truncate font-semibold">
                  {o.name} [{o.shortCode}]
                </span>
              </label>
            )
          })}
        </div>

        {desk.allGameTeams.some((t) => !t.orgId) && (
          <div className="space-y-2 border-t border-purple-500/15 pt-3">
            <p className="text-[11px] font-bold text-purple-300">
              Independent Teams in {desk.game?.shortName} (Without Parent Org):
            </p>
            <div className="flex flex-wrap gap-2">
              {desk.allGameTeams
                .filter((t) => !t.orgId)
                .map((t) => {
                  const added = alreadyParticipatingTeamIds.has(t.id)
                  const checked = selectedTeamIds.includes(t.id)
                  return (
                    <label
                      key={t.id}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-purple-500/20 bg-[#080412] px-2.5 py-1 text-xs text-purple-100"
                    >
                      <input
                        type="checkbox"
                        disabled={added}
                        checked={added || checked}
                        onChange={() => toggleTeam(t.id)}
                      />
                      {t.name} [{t.tag}]
                    </label>
                  )
                })}
            </div>
          </div>
        )}

        {addingMsg && <p className="text-xs text-purple-300">{addingMsg}</p>}
      </div>

      {/* Step 2: Mass Update Positions & Player Kills */}
      <form onSubmit={handleMassSave} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-400/35 bg-[#150A2B] p-4">
          <div className="min-w-[260px] flex-1">
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-purple-300">
              Tournament Verification / Proof URL (Applies to entire batch)
            </label>
            <input
              required
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              placeholder="https://liquipedia.net/... or official broadcast/standings link"
              className="w-full rounded-xl border border-purple-500/35 bg-[#080412] px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="flex items-end gap-3">
            <button
              type="submit"
              disabled={savingAll || teamsState.length === 0}
              className="rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#9333EA] px-5 py-2.5 text-xs font-bold text-white shadow-lg hover:from-[#7C3AED] hover:to-[#A855F7] disabled:opacity-50"
            >
              {savingAll
                ? 'Saving All...'
                : 'Save All Positions & Player Kills'}
            </button>
          </div>
        </div>
        {saveMsg && (
          <p className="rounded-xl border border-purple-400/30 bg-purple-950/40 px-4 py-2 text-xs font-semibold text-purple-200">
            {saveMsg}
          </p>
        )}

        {teamsState.length === 0 ? (
          <div className="rounded-2xl border border-purple-500/20 bg-[#100822] p-8 text-center text-sm text-purple-200/70">
            No participating teams added yet. Select organizations above and
            click <strong>+ Add Selected</strong> to populate the mass-update
            table.
          </div>
        ) : (
          <div className="space-y-4">
            {teamsState.map((team, teamIdx) => (
              <div
                key={team.teamId}
                className="overflow-hidden rounded-2xl border border-purple-500/25 bg-[#100822]"
              >
                {/* Team Position & Prize Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-500/20 bg-[#160B2E] p-4">
                  <div>
                    <p className="text-sm font-black text-white">
                      {team.teamName}{' '}
                      <span className="font-mono text-xs text-purple-300">
                        [{team.teamTag}]
                      </span>
                    </p>
                    <p className="text-[11px] text-purple-300/70">
                      {team.players.length} player(s) loaded from{' '}
                      {team.orgName ?? team.teamName} in {desk.game?.shortName}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <label className="flex items-center gap-1 text-purple-200">
                      Rank #
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={team.finalPlacement ?? ''}
                        onChange={(e) =>
                          updateTeamField(teamIdx, {
                            finalPlacement: e.target.value
                              ? Number(e.target.value)
                              : null,
                          })
                        }
                        placeholder="—"
                        className="w-16 rounded-lg border border-purple-500/35 bg-[#080412] px-2 py-1 font-mono text-white"
                      />
                    </label>

                    <label className="flex items-center gap-1 text-purple-200">
                      Prize ₹
                      <input
                        type="number"
                        min={0}
                        value={team.prizeWonInr}
                        onChange={(e) =>
                          updateTeamField(teamIdx, {
                            prizeWonInr: Number(e.target.value),
                          })
                        }
                        className="w-24 rounded-lg border border-purple-500/35 bg-[#080412] px-2 py-1 font-mono text-white"
                      />
                    </label>

                    <label className="flex items-center gap-1 text-purple-200">
                      Circuit Pts
                      <input
                        type="number"
                        min={0}
                        value={team.circuitPointsEarned}
                        onChange={(e) =>
                          updateTeamField(teamIdx, {
                            circuitPointsEarned: Number(e.target.value),
                          })
                        }
                        className="w-20 rounded-lg border border-purple-500/35 bg-[#080412] px-2 py-1 font-mono text-white"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => handleRemoveTeam(team.teamId)}
                      className="rounded-lg border border-rose-500/35 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-950/40"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {/* Auto-loaded Players Kills Matrix */}
                <div className="overflow-x-auto p-3">
                  {team.players.length === 0 ? (
                    <p className="px-2 py-2 text-xs text-purple-300/70">
                      No players linked to this organization in{' '}
                      {desk.game?.shortName} yet. Add players in{' '}
                      <Link
                        href={
                          team.orgId ? `/orgs/${team.orgId}` : `/players`
                        }
                        className="text-purple-300 underline"
                      >
                        Organization / Players
                      </Link>{' '}
                      or pick a stand-in below.
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="text-[10px] font-bold uppercase tracking-wider text-purple-300/80">
                        <tr>
                          <th className="px-2 py-1.5">Player</th>
                          <th className="px-2 py-1.5">Role</th>
                          <th className="px-2 py-1.5">Matches</th>
                          <th className="px-2 py-1.5">Kills / Finishes</th>
                          <th className="px-2 py-1.5">Assists</th>
                          <th className="px-2 py-1.5">Damage</th>
                          <th className="px-2 py-1.5">MVPs</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-purple-500/10">
                        {team.players.map((p, pIdx) => (
                          <tr key={p.playerId}>
                            <td className="px-2 py-2 font-bold text-white">
                              <Link
                                href={`/players/${p.playerId}`}
                                className="hover:text-purple-300"
                              >
                                {p.ign}
                              </Link>
                            </td>
                            <td className="px-2 py-2 text-purple-300/80">
                              {p.role}
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                min={0}
                                value={p.matchesPlayed}
                                onChange={(e) =>
                                  updatePlayerStat(teamIdx, pIdx, {
                                    matchesPlayed: Number(e.target.value),
                                  })
                                }
                                className="w-20 rounded-lg border border-purple-500/25 bg-[#080412] px-2 py-1 font-mono text-white"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                min={0}
                                value={p.elims}
                                onChange={(e) =>
                                  updatePlayerStat(teamIdx, pIdx, {
                                    elims: Number(e.target.value),
                                  })
                                }
                                className="w-20 rounded-lg border border-purple-400/45 bg-[#080412] px-2 py-1 font-mono font-bold text-purple-200"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                min={0}
                                value={p.assists}
                                onChange={(e) =>
                                  updatePlayerStat(teamIdx, pIdx, {
                                    assists: Number(e.target.value),
                                  })
                                }
                                className="w-20 rounded-lg border border-purple-500/25 bg-[#080412] px-2 py-1 font-mono text-white"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                min={0}
                                value={p.damage}
                                onChange={(e) =>
                                  updatePlayerStat(teamIdx, pIdx, {
                                    damage: Number(e.target.value),
                                  })
                                }
                                className="w-24 rounded-lg border border-purple-500/25 bg-[#080412] px-2 py-1 font-mono text-white"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                min={0}
                                value={p.mvps}
                                onChange={(e) =>
                                  updatePlayerStat(teamIdx, pIdx, {
                                    mvps: Number(e.target.value),
                                  })
                                }
                                className="w-16 rounded-lg border border-purple-500/25 bg-[#080412] px-2 py-1 font-mono text-white"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {/* Quick Add Stand-in / Substitute Player */}
                  {desk.allGamePlayers.length > 0 && (
                    <div className="mt-2 flex items-center gap-2 border-t border-purple-500/10 pt-2 text-xs">
                      <select
                        value={
                          standInByTeam[team.teamId] ||
                          desk.allGamePlayers[0]?.id ||
                          ''
                        }
                        onChange={(e) =>
                          setStandInByTeam((prev) => ({
                            ...prev,
                            [team.teamId]: e.target.value,
                          }))
                        }
                        className="rounded-lg border border-purple-500/25 bg-[#080412] px-2.5 py-1 text-xs text-white"
                      >
                        {desk.allGamePlayers.map((gp) => (
                          <option key={gp.id} value={gp.id}>
                            {gp.ign} ({gp.role})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => addStandInPlayer(teamIdx)}
                        className="rounded-lg border border-purple-400/35 bg-purple-600/20 px-2.5 py-1 text-[11px] font-bold text-purple-200 hover:bg-purple-600/35"
                      >
                        + Add Stand-in / Sub
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  )
}
