'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Calculator,
  ClipboardPaste,
  Pencil,
  Plus,
  Swords,
  Trash2,
} from 'lucide-react'
import { scoreBrEntry } from '@esportstalks/backend/points'
import { getGameEngineMeta, isHeadToHeadEngine } from '@esportstalks/backend/engines'

interface ScoringRules {
  elimPoints: number
  placementPoints: Record<string, number>
}

interface StageItem {
  id: string
  name: string
  stageType: string
  qualifyCount: number | null
  sortOrder: number
}

interface BrResultRow {
  teamId: string
  placement: number
  placementPoints: number
  elims: number
  totalPoints: number
  isWwcd: boolean
}

interface PlayerMatchStatRow {
  playerId: string
  teamId: string | null
  elims: number
  assists: number
  damage: number
  isMvp: boolean
}

interface MatchItem {
  id: string
  stageId: string | null
  groupName: string | null
  matchNumber: number
  title: string
  mapName: string | null
  status: string
  streamUrl: string | null
  teamAId: string | null
  teamBId: string | null
  teamAScore: number
  teamBScore: number
  seriesDetails: {
    maps?: { map: string; teamA: number; teamB: number }[]
  }
  brResults: BrResultRow[]
  playerStats: PlayerMatchStatRow[]
}

interface ParticipatingTeamSummary {
  teamId: string
  teamName: string
  teamTag: string
  players: { playerId: string; ign: string; role: string }[]
}

export function TournamentMatchScorer({
  tournamentId,
  gameEngineType,
  mapPool,
  scoringRules,
  initialStages,
  initialMatches,
  participatingTeams,
}: {
  tournamentId: string
  gameEngineType: string
  mapPool: string[]
  scoringRules: ScoringRules
  initialStages: StageItem[]
  initialMatches: MatchItem[]
  participatingTeams: ParticipatingTeamSummary[]
}) {
  const router = useRouter()
  const isSeries = isHeadToHeadEngine(gameEngineType)
  const availableMaps =
    mapPool.length > 0
      ? mapPool
      : getGameEngineMeta(gameEngineType).defaultMaps

  // Stages state
  const [stages, setStages] = useState(initialStages)
  const [stageName, setStageName] = useState('')
  const [stageType, setStageType] = useState<
    'lobby_points' | 'bracket' | 'swiss' | 'group_stage'
  >(isSeries ? 'bracket' : 'lobby_points')
  const [stageMsg, setStageMsg] = useState<string | null>(null)

  // Matches list & editor state
  const [matches, setMatches] = useState(initialMatches)
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null)
  const [stageId, setStageId] = useState<string>(initialStages[0]?.id ?? '')
  const [groupName, setGroupName] = useState('')
  const [title, setTitle] = useState(
    isSeries
      ? `Series ${initialMatches.length + 1}`
      : `Match ${initialMatches.length + 1}`
  )
  const [mapName, setMapName] = useState(availableMaps[0] ?? '')
  const [status, setStatus] = useState<'completed' | 'live' | 'scheduled'>(
    'completed'
  )

  // BR entries
  const [brRows, setBrRows] = useState<
    { teamId: string; teamName: string; teamTag: string; placement: number; elims: number }[]
  >(() =>
    participatingTeams.map((pt, idx) => ({
      teamId: pt.teamId,
      teamName: pt.teamName,
      teamTag: pt.teamTag,
      placement: idx + 1,
      elims: 0,
    }))
  )
  const [showBrPaste, setShowBrPaste] = useState(false)
  const [brPasteText, setBrPasteText] = useState('')

  // Series fields
  const [teamAId, setTeamAId] = useState(participatingTeams[0]?.teamId ?? '')
  const [teamBId, setTeamBId] = useState(
    participatingTeams[1]?.teamId ?? participatingTeams[0]?.teamId ?? ''
  )
  const [teamAScore, setTeamAScore] = useState(0)
  const [teamBScore, setTeamBScore] = useState(0)
  const [seriesMaps, setSeriesMaps] = useState<
    { map: string; teamA: number; teamB: number }[]
  >([{ map: availableMaps[0] ?? 'Map 1', teamA: 0, teamB: 0 }])

  // Optional player kills/stats in match
  const [showPlayerStats, setShowPlayerStats] = useState(false)
  const [playerStatsMap, setPlayerStatsMap] = useState<
    Record<
      string,
      { playerId: string; teamId: string; elims: number; assists: number; damage: number; isMvp: boolean }
    >
  >({})

  const [savingMatch, setSavingMatch] = useState(false)
  const [matchMsg, setMatchMsg] = useState<string | null>(null)
  const [matchErr, setMatchErr] = useState<string | null>(null)
  const [recalcMsg, setRecalcMsg] = useState<string | null>(null)

  async function onAddStage(e: React.FormEvent) {
    e.preventDefault()
    setStageMsg(null)
    const res = await fetch('/api/tournaments/stages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tournamentId,
        name: stageName,
        stageType,
        sortOrder: stages.length,
        isActive: true,
      }),
    })
    const data = (await res.json()) as { error?: string; stage?: StageItem }
    if (!res.ok || !data.stage) {
      setStageMsg(data.error ?? 'Failed to create stage')
      return
    }
    setStages((prev) => [...prev, data.stage!])
    if (!stageId) setStageId(data.stage.id)
    setStageName('')
    setStageMsg(`Added stage "${data.stage.name}"`)
    router.refresh()
  }

  async function onDeleteStage(id: string) {
    const res = await fetch(`/api/tournaments/stages?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    if (res.ok) {
      setStages((prev) => prev.filter((s) => s.id !== id))
      if (stageId === id) setStageId('')
      router.refresh()
    }
  }

  function applyBrPaste() {
    const lines = brPasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
    if (lines.length === 0) return

    const nextRows = [...brRows]
    for (const line of lines) {
      const cols = line.split(/\t|,|;/).map((c) => c.trim())
      if (cols.length < 3) continue
      const query = cols[0].toLowerCase()
      const placement = Number(cols[1])
      const elims = Number(cols[2])
      if (Number.isNaN(placement) || Number.isNaN(elims)) continue
      const idx = nextRows.findIndex(
        (r) =>
          r.teamName.toLowerCase() === query ||
          r.teamTag.toLowerCase() === query ||
          r.teamName.toLowerCase().includes(query)
      )
      if (idx >= 0) {
        nextRows[idx] = {
          ...nextRows[idx],
          placement: Math.max(1, placement),
          elims: Math.max(0, elims),
        }
      }
    }
    setBrRows(nextRows)
    setShowBrPaste(false)
    setBrPasteText('')
  }

  function loadMatchForEdit(m: MatchItem) {
    setEditingMatchId(m.id)
    setStageId(m.stageId ?? '')
    setGroupName(m.groupName ?? '')
    setTitle(m.title)
    setMapName(m.mapName ?? availableMaps[0] ?? '')
    setStatus(
      m.status === 'live' || m.status === 'scheduled' ? m.status : 'completed'
    )
    if (isSeries) {
      setTeamAId(m.teamAId ?? participatingTeams[0]?.teamId ?? '')
      setTeamBId(m.teamBId ?? participatingTeams[1]?.teamId ?? '')
      setTeamAScore(m.teamAScore)
      setTeamBScore(m.teamBScore)
      setSeriesMaps(
        m.seriesDetails?.maps && m.seriesDetails.maps.length > 0
          ? m.seriesDetails.maps
          : [{ map: availableMaps[0] ?? 'Map 1', teamA: 0, teamB: 0 }]
      )
    } else {
      const byTeam = new Map(m.brResults.map((b) => [b.teamId, b]))
      setBrRows(
        participatingTeams.map((pt, idx) => {
          const hit = byTeam.get(pt.teamId)
          return {
            teamId: pt.teamId,
            teamName: pt.teamName,
            teamTag: pt.teamTag,
            placement: hit?.placement ?? idx + 1,
            elims: hit?.elims ?? 0,
          }
        })
      )
    }
    const pMap: typeof playerStatsMap = {}
    for (const ps of m.playerStats ?? []) {
      pMap[ps.playerId] = {
        playerId: ps.playerId,
        teamId: ps.teamId ?? '',
        elims: ps.elims,
        assists: ps.assists,
        damage: ps.damage,
        isMvp: ps.isMvp,
      }
    }
    setPlayerStatsMap(pMap)
    setMatchMsg(null)
    setMatchErr(null)
  }

  function resetMatchForm(nextCount: number) {
    setEditingMatchId(null)
    setTitle(isSeries ? `Series ${nextCount}` : `Match ${nextCount}`)
    setStatus('completed')
    setTeamAScore(0)
    setTeamBScore(0)
    setSeriesMaps([{ map: availableMaps[0] ?? 'Map 1', teamA: 0, teamB: 0 }])
    setBrRows(
      participatingTeams.map((pt, idx) => ({
        teamId: pt.teamId,
        teamName: pt.teamName,
        teamTag: pt.teamTag,
        placement: idx + 1,
        elims: 0,
      }))
    )
    setPlayerStatsMap({})
  }

  async function onSaveMatch(e: React.FormEvent) {
    e.preventDefault()
    setSavingMatch(true)
    setMatchMsg(null)
    setMatchErr(null)
    try {
      const pStatsArray = Object.values(playerStatsMap).filter(
        (p) => p.elims > 0 || p.assists > 0 || p.damage > 0 || p.isMvp
      )
      const body = isSeries
        ? {
            mode: 'series',
            ...(editingMatchId ? { matchId: editingMatchId } : {}),
            tournamentId,
            stageId: stageId || null,
            groupName: groupName || null,
            title,
            status,
            teamAId,
            teamBId,
            teamAScore: Number(teamAScore),
            teamBScore: Number(teamBScore),
            seriesDetails: { maps: seriesMaps },
            playerStats: pStatsArray,
          }
        : {
            mode: 'br',
            ...(editingMatchId ? { matchId: editingMatchId } : {}),
            tournamentId,
            stageId: stageId || null,
            groupName: groupName || null,
            title,
            mapName,
            status,
            entries: brRows.map((r) => ({
              teamId: r.teamId,
              placement: Number(r.placement),
              elims: Number(r.elims),
            })),
            playerStats: pStatsArray,
          }

      const res = await fetch('/api/tournaments/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = (await res.json()) as { error?: string; match?: MatchItem }
      if (!res.ok || !data.match) {
        setMatchErr(data.error ?? 'Failed to save match')
        return
      }

      const newBrResults: BrResultRow[] = !isSeries
        ? brRows.map((r) => {
            const scored = scoreBrEntry(r.placement, r.elims, scoringRules)
            return {
              teamId: r.teamId,
              placement: r.placement,
              placementPoints: scored.placementPoints,
              elims: r.elims,
              totalPoints: scored.totalPoints,
              isWwcd: scored.isWwcd,
            }
          })
        : []

      const updatedMatch: MatchItem = {
        ...data.match,
        brResults: newBrResults,
        playerStats: pStatsArray.map((p) => ({
          playerId: p.playerId,
          teamId: p.teamId || null,
          elims: p.elims,
          assists: p.assists,
          damage: p.damage,
          isMvp: p.isMvp,
        })),
      }

      const nextList = editingMatchId
        ? matches.map((m) => (m.id === editingMatchId ? updatedMatch : m))
        : [...matches, updatedMatch]
      setMatches(nextList)
      setMatchMsg(
        editingMatchId
          ? `Updated "${title}"!`
          : `Saved "${title}" (${nextList.length} total)!`
      )
      if (!editingMatchId) {
        resetMatchForm(nextList.length + 1)
      } else {
        setEditingMatchId(null)
      }
      router.refresh()
    } finally {
      setSavingMatch(false)
    }
  }

  async function onDeleteMatch(id: string) {
    if (!confirm('Delete this recorded match and recalculate player stats?')) {
      return
    }
    const res = await fetch(
      `/api/tournaments/match?id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    )
    if (res.ok) {
      setMatches((prev) => prev.filter((m) => m.id !== id))
      if (editingMatchId === id) resetMatchForm(matches.length)
      router.refresh()
    }
  }

  async function onRecalculateStandings() {
    setRecalcMsg(null)
    const res = await fetch('/api/tournaments/recalculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tournamentId }),
    })
    const data = (await res.json()) as { error?: string }
    setRecalcMsg(
      res.ok
        ? 'Overall team rankings & player finishes recalculated from matches! Switch to Mass Desk tab to review.'
        : data.error ?? 'Recalculation failed'
    )
    if (res.ok) router.refresh()
  }

  const relevantTeamsForStats = isSeries
    ? participatingTeams.filter(
        (t) => t.teamId === teamAId || t.teamId === teamBId
      )
    : participatingTeams

  return (
    <div className="space-y-6">
      {/* Stages Bar */}
      <div className="space-y-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#C4B5FD]">
              Tournament Stages ({stages.length})
            </h3>
            <p className="text-[11px] text-[#A79EC2]">
              Organize matches into Group Stage, Semi-Finals, Playoffs, or Grand
              Finals.
            </p>
          </div>
          <form onSubmit={onAddStage} className="flex flex-wrap gap-2">
            <input
              required
              placeholder="Stage (e.g. Grand Finals)"
              value={stageName}
              onChange={(e) => setStageName(e.target.value)}
              className="rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-1.5 text-xs text-[#F4F1FA]"
            />
            <select
              value={stageType}
              onChange={(e) =>
                setStageType(
                  e.target.value as
                    | 'lobby_points'
                    | 'bracket'
                    | 'swiss'
                    | 'group_stage'
                )
              }
              className="rounded-lg border border-[#3B305E] bg-[#0D0A18] px-2.5 py-1.5 text-xs text-[#F4F1FA]"
            >
              <option value="lobby_points">Lobby Points</option>
              <option value="bracket">Bracket / Playoffs</option>
              <option value="group_stage">Group Stage</option>
              <option value="swiss">Swiss</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-[#6B2CD9] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#5A22BD]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Stage
            </button>
          </form>
        </div>

        {stages.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {stages.map((s) => (
              <span
                key={s.id}
                className="inline-flex items-center gap-2 rounded-lg border border-[#3B315E] bg-[#1A142D] px-2.5 py-1 text-xs text-[#F4F1FA]"
              >
                <strong>{s.name}</strong>
                <span className="text-[10px] text-[#A79EC2]">
                  ({s.stageType})
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteStage(s.id)}
                  className="text-[#FCA5A5] hover:text-white"
                  title="Delete stage"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        {stageMsg && <p className="text-xs text-[#6EE7B7]">{stageMsg}</p>}
      </div>

      {/* Match Entry Form */}
      {participatingTeams.length === 0 ? (
        <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-6 text-xs text-[#A79EC2]">
          Add participating organizations or teams in Step 1 first — then all
          teams &amp; rosters automatically appear here for 1-click match
          scoring.
        </div>
      ) : (
        <form
          onSubmit={onSaveMatch}
          className="space-y-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#231B3B] pb-3">
            <div className="flex items-center gap-2">
              <Swords className="h-4 w-4 text-[#C4B5FD]" />
              <h3 className="text-sm font-bold text-[#F4F1FA]">
                {editingMatchId
                  ? `Editing Match: ${title}`
                  : isSeries
                    ? '+ Score Series / Bracket Match (5v5)'
                    : '+ Score Battle Royale Match (Uses Tournament Scoring Rules)'}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!isSeries && (
                <button
                  type="button"
                  onClick={() => setShowBrPaste((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#3B305E] bg-[#1A142D] px-3 py-1.5 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  Paste Sheet / CSV
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowPlayerStats((v) => !v)}
                className="rounded-lg border border-[#3B305E] bg-[#1A142D] px-3 py-1.5 text-xs font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
              >
                {showPlayerStats
                  ? 'Hide Player Stats'
                  : '+ Log Player Kills/Stats'}
              </button>
              {editingMatchId && (
                <button
                  type="button"
                  onClick={() => resetMatchForm(matches.length + 1)}
                  className="rounded-lg border border-[#3B315E] bg-[#1A142D] px-3 py-1.5 text-xs text-[#A79EC2]"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select
              value={stageId}
              onChange={(e) => setStageId(e.target.value)}
              className="rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs text-[#F4F1FA]"
            >
              <option value="">No Specific Stage</option>
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isSeries ? 'e.g. Upper Final' : 'e.g. Match 1'}
              className="rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs text-[#F4F1FA]"
            />
            {!isSeries ? (
              <select
                value={mapName}
                onChange={(e) => setMapName(e.target.value)}
                className="rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                {availableMaps.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Bracket Round / Group (optional)"
                className="rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs text-[#F4F1FA]"
              />
            )}
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'completed' | 'live' | 'scheduled')
              }
              className="rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs text-[#F4F1FA]"
            >
              <option value="completed">Completed</option>
              <option value="live">Live Now</option>
              <option value="scheduled">Scheduled</option>
            </select>
          </div>

          {/* Quick Paste Drawer */}
          {!isSeries && showBrPaste && (
            <div className="space-y-2 rounded-lg border border-[#6B2CD9] bg-[#1A142D] p-3">
              <p className="text-[11px] font-semibold text-[#C4B5FD]">
                Paste lines as: <code>Team Name or Tag, Placement, Elims</code>{' '}
                (comma or tab separated from Google Sheets)
              </p>
              <textarea
                rows={4}
                value={brPasteText}
                onChange={(e) => setBrPasteText(e.target.value)}
                placeholder={'SOUL, 1, 14\nGE, 2, 9\nXSPARK, 3, 6'}
                className="w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] p-2 font-mono text-xs text-[#F4F1FA]"
              />
              <button
                type="button"
                onClick={applyBrPaste}
                className="rounded-lg bg-[#6B2CD9] px-3 py-1.5 text-xs font-bold text-white"
              >
                Apply Pasted Results
              </button>
            </div>
          )}

          {/* Engine-Specific Scoring Inputs */}
          {isSeries ? (
            <div className="space-y-4 rounded-xl border border-[#3B315E] bg-[#1A142D] p-4">
              <div className="grid grid-cols-2 items-center gap-3 md:grid-cols-5">
                <select
                  value={teamAId}
                  onChange={(e) => setTeamAId(e.target.value)}
                  className="md:col-span-2 rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs font-semibold text-[#F4F1FA]"
                >
                  {participatingTeams.map((t) => (
                    <option key={t.teamId} value={t.teamId}>
                      {t.teamName} [{t.teamTag}]
                    </option>
                  ))}
                </select>
                <div className="flex items-center justify-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={teamAScore}
                    onChange={(e) => setTeamAScore(Number(e.target.value))}
                    className="w-16 rounded-lg border border-[#6B2CD9] bg-[#0D0A18] px-2 py-2 text-center font-mono text-sm font-black text-[#F4F1FA]"
                  />
                  <span className="font-bold text-[#A79EC2]">vs</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={teamBScore}
                    onChange={(e) => setTeamBScore(Number(e.target.value))}
                    className="w-16 rounded-lg border border-[#6B2CD9] bg-[#0D0A18] px-2 py-2 text-center font-mono text-sm font-black text-[#F4F1FA]"
                  />
                </div>
                <select
                  value={teamBId}
                  onChange={(e) => setTeamBId(e.target.value)}
                  className="md:col-span-2 rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs font-semibold text-[#F4F1FA]"
                >
                  {participatingTeams.map((t) => (
                    <option key={t.teamId} value={t.teamId}>
                      {t.teamName} [{t.teamTag}]
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 border-t border-[#3B315E] pt-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase text-[#C4B5FD]">
                    Per-Map Score Breakdown
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setSeriesMaps((prev) => [
                        ...prev,
                        {
                          map:
                            availableMaps[prev.length % availableMaps.length] ??
                            'Map',
                          teamA: 0,
                          teamB: 0,
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded border border-[#3B305E] bg-[#130F21] px-2.5 py-1 text-[11px] font-semibold text-[#F4F1FA]"
                  >
                    <Plus className="h-3 w-3" />
                    Add Map
                  </button>
                </div>
                {seriesMaps.map((sm, idx) => (
                  <div key={idx} className="grid grid-cols-4 gap-2">
                    <select
                      value={sm.map}
                      onChange={(e) => {
                        const next = [...seriesMaps]
                        next[idx] = { ...sm, map: e.target.value }
                        setSeriesMaps(next)
                      }}
                      className="rounded-lg border border-[#3B305E] bg-[#0D0A18] px-2.5 py-1.5 text-xs text-[#F4F1FA]"
                    >
                      {availableMaps.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={sm.teamA}
                      onChange={(e) => {
                        const next = [...seriesMaps]
                        next[idx] = { ...sm, teamA: Number(e.target.value) }
                        setSeriesMaps(next)
                      }}
                      placeholder="Team A"
                      className="rounded-lg border border-[#3B305E] bg-[#0D0A18] px-2.5 py-1.5 font-mono text-xs text-[#F4F1FA]"
                    />
                    <input
                      type="number"
                      min={0}
                      value={sm.teamB}
                      onChange={(e) => {
                        const next = [...seriesMaps]
                        next[idx] = { ...sm, teamB: Number(e.target.value) }
                        setSeriesMaps(next)
                      }}
                      placeholder="Team B"
                      className="rounded-lg border border-[#3B305E] bg-[#0D0A18] px-2.5 py-1.5 font-mono text-xs text-[#F4F1FA]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSeriesMaps((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="rounded-lg border border-[#5C1D2B] bg-[#3A121B] px-2 py-1 text-xs text-[#FCA5A5]"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#3B315E]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#3B315E] bg-[#1A142D] text-[10px] font-bold uppercase text-[#C4B5FD]">
                  <tr>
                    <th className="px-3 py-2.5">Team</th>
                    <th className="px-3 py-2.5">Placement (#)</th>
                    <th className="px-3 py-2.5">Elims ({scoringRules.elimPoints} pt/kill)</th>
                    <th className="px-3 py-2.5 text-right">Place Pts</th>
                    <th className="px-3 py-2.5 text-right">Total Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A2244]">
                  {brRows.map((r, i) => {
                    const preview = scoreBrEntry(
                      r.placement,
                      r.elims,
                      scoringRules
                    )
                    return (
                      <tr key={r.teamId}>
                        <td className="px-3 py-2 font-bold text-[#F4F1FA]">
                          {r.teamName} [{r.teamTag}]
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min={1}
                            max={64}
                            value={r.placement}
                            onChange={(e) => {
                              const next = [...brRows]
                              next[i] = {
                                ...r,
                                placement: Number(e.target.value),
                              }
                              setBrRows(next)
                            }}
                            className="w-20 rounded-lg border border-[#3B305E] bg-[#0D0A18] px-2.5 py-1 font-mono text-[#F4F1FA]"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={r.elims}
                            onChange={(e) => {
                              const next = [...brRows]
                              next[i] = { ...r, elims: Number(e.target.value) }
                              setBrRows(next)
                            }}
                            className="w-20 rounded-lg border border-[#3B305E] bg-[#0D0A18] px-2.5 py-1 font-mono text-[#F4F1FA]"
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-[#A79EC2]">
                          {preview.placementPoints} {preview.isWwcd ? '🍗' : ''}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-black text-[#C4B5FD]">
                          {preview.totalPoints}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Optional Per-Match Player Kills */}
          {showPlayerStats && (
            <div className="space-y-3 rounded-xl border border-[#3B315E] bg-[#1A142D] p-4">
              <p className="text-xs font-bold text-[#C4B5FD]">
                Player Stats for {title}
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {relevantTeamsForStats.map((tm) => (
                  <div
                    key={tm.teamId}
                    className="space-y-1.5 rounded-lg border border-[#3B315E] bg-[#130F21] p-3"
                  >
                    <p className="text-xs font-bold text-[#F4F1FA]">
                      {tm.teamName} [{tm.teamTag}]
                    </p>
                    {tm.players.map((pl) => {
                      const cur = playerStatsMap[pl.playerId] ?? {
                        playerId: pl.playerId,
                        teamId: tm.teamId,
                        elims: 0,
                        assists: 0,
                        damage: 0,
                        isMvp: false,
                      }
                      return (
                        <div
                          key={pl.playerId}
                          className="grid grid-cols-5 items-center gap-1.5 text-[11px]"
                        >
                          <span className="col-span-2 truncate font-semibold text-[#F4F1FA]">
                            {pl.ign}
                          </span>
                          <input
                            type="number"
                            min={0}
                            placeholder="Kills"
                            value={cur.elims}
                            onChange={(e) =>
                              setPlayerStatsMap((prev) => ({
                                ...prev,
                                [pl.playerId]: {
                                  ...cur,
                                  elims: Number(e.target.value),
                                },
                              }))
                            }
                            className="rounded border border-[#3B305E] bg-[#0D0A18] px-2 py-1 font-mono text-[#F4F1FA]"
                            title="Elims / Kills"
                          />
                          <input
                            type="number"
                            min={0}
                            placeholder="Assists"
                            value={cur.assists}
                            onChange={(e) =>
                              setPlayerStatsMap((prev) => ({
                                ...prev,
                                [pl.playerId]: {
                                  ...cur,
                                  assists: Number(e.target.value),
                                },
                              }))
                            }
                            className="rounded border border-[#3B305E] bg-[#0D0A18] px-2 py-1 font-mono text-[#F4F1FA]"
                            title="Assists"
                          />
                          <label className="flex items-center gap-1 text-[10px] text-[#A79EC2]">
                            <input
                              type="checkbox"
                              checked={cur.isMvp}
                              onChange={(e) =>
                                setPlayerStatsMap((prev) => ({
                                  ...prev,
                                  [pl.playerId]: {
                                    ...cur,
                                    isMvp: e.target.checked,
                                  },
                                }))
                              }
                            />
                            MVP
                          </label>
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={savingMatch}
              className="rounded-xl bg-[#6B2CD9] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#5A22BD] disabled:opacity-50"
            >
              {savingMatch
                ? 'Saving...'
                : editingMatchId
                  ? 'Save Match Updates'
                  : 'Record Match'}
            </button>
            {matchMsg && (
              <span className="text-xs font-semibold text-[#6EE7B7]">
                {matchMsg}
              </span>
            )}
            {matchErr && (
              <span className="text-xs font-semibold text-[#FCA5A5]">
                {matchErr}
              </span>
            )}
          </div>
        </form>
      )}

      {/* Recorded Matches History + Recalculate Overall Standings */}
      <div className="space-y-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#F4F1FA]">
            Recorded Matches ({matches.length})
          </h3>
          {matches.length > 0 && (
            <button
              type="button"
              onClick={onRecalculateStandings}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B2CD9] bg-[#231B3B] px-3.5 py-2 text-xs font-bold text-[#C4B5FD] hover:bg-[#6B2CD9] hover:text-white"
            >
              <Calculator className="h-3.5 w-3.5" />
              Recalculate Standings &amp; Player Finishes from Matches
            </button>
          )}
        </div>

        {recalcMsg && (
          <p className="rounded-lg bg-[#123828] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
            {recalcMsg}
          </p>
        )}

        {matches.length === 0 ? (
          <p className="text-xs text-[#A79EC2]">No matches scored yet.</p>
        ) : (
          <div className="space-y-2">
            {matches.map((m) => {
              const stage = stages.find((s) => s.id === m.stageId)
              const tA = participatingTeams.find((t) => t.teamId === m.teamAId)
              const tB = participatingTeams.find((t) => t.teamId === m.teamBId)
              return (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#231B3B] px-2 py-0.5 text-[10px] font-bold text-[#C4B5FD]">
                        #{m.matchNumber}
                      </span>
                      {stage && (
                        <span className="rounded bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold text-white">
                          {stage.name}
                        </span>
                      )}
                      <strong className="text-[#F4F1FA]">{m.title}</strong>
                      {m.mapName && (
                        <span className="text-[#A79EC2]">· {m.mapName}</span>
                      )}
                    </div>
                    {isSeries && tA && tB ? (
                      <p className="mt-1 text-[#A79EC2]">
                        <strong className="text-[#F4F1FA]">{tA.teamTag}</strong>{' '}
                        {m.teamAScore} – {m.teamBScore}{' '}
                        <strong className="text-[#F4F1FA]">{tB.teamTag}</strong>
                      </p>
                    ) : (
                      <p className="mt-1 text-[#A79EC2]">
                        {m.brResults.length} team rows · {m.playerStats.length}{' '}
                        player stat rows
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadMatchForEdit(m)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#3B315E] bg-[#130F21] px-2.5 py-1 text-xs font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMatch(m.id)}
                      className="rounded-lg border border-[#5C1D2B] bg-[#3A121B] p-1.5 text-[#FCA5A5]"
                      title="Delete match"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
