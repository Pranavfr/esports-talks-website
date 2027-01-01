'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowDown,
  ArrowUp,
  Award,
  Calculator,
  CheckCircle2,
  ClipboardPaste,
  GitBranch,
  LayoutGrid,
  Pencil,
  Plus,
  Swords,
  Table2,
  Trash2,
} from 'lucide-react'
import {
  TournamentFixtureBuilder,
  type FixtureBracketSide,
} from './tournament-fixture-builder'
import {
  computeBrStandings,
  scoreBrEntry,
} from '@esportstalks/backend/points'
import { getGameEngineMeta, isHeadToHeadEngine } from '@esportstalks/backend/engines'
import { SearchableSelect } from '@/components/ui/searchable-select'

interface ScoringRules {
  elimPoints: number
  placementPoints: Record<string, number>
}

interface StageAdvancementZoneItem {
  fromRank: number
  toRank: number
  label: string
  color: 'emerald' | 'amber' | 'rose' | 'purple' | 'sky'
}

interface StageItem {
  id: string
  name: string
  stageType: string
  qualifyCount: number | null
  advancementZones?: StageAdvancementZoneItem[] | null
  sortOrder: number
}

interface BrResultRow {
  teamId: string
  placement: number
  placementPoints: number
  elims: number
  bonusPoints?: number
  totalPoints: number
  isWwcd: boolean
}

export interface StandingsOverrideItem {
  id: string
  tournamentId: string
  stageId: string | null
  teamId: string
  rank: number
  matchesPlayed: number
  wwcd: number
  elims: number
  placementPoints: number
  bonusPoints: number
  totalPoints: number
  lastMatchPoints: number | null
}

interface PlayerMatchStatRow {
  playerId: string
  teamId: string | null
  elims: number
  assists: number
  damage: number
  isMvp: boolean
}

interface SeriesMapDraftInput {
  teamAPicks?: string[]
  teamABans?: string[]
  teamBPicks?: string[]
  teamBBans?: string[]
}

interface SeriesMapInput {
  map: string
  teamA: number
  teamB: number
  winner?: 'teamA' | 'teamB' | 'draw'
  duration?: string
  mvp?: string
  draft?: SeriesMapDraftInput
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
    maps?: SeriesMapInput[]
    bestOf?: number
    casters?: string[]
    round?: string
    roundOrder?: number
    bracketSide?: FixtureBracketSide
    slotOrder?: number
    group?: string | null
    teamATbdLabel?: string | null
    teamBTbdLabel?: string | null
    matchUrl?: string | null
  }
  brResults: BrResultRow[]
  playerStats: PlayerMatchStatRow[]
}

interface ParticipatingTeamSummary {
  teamId: string
  teamName: string
  teamTag: string
  stageId?: string | null
  players: { playerId: string; ign: string; role: string }[]
}

interface CodexHeroOption {
  id: string
  name: string
  slug: string
  imageUrl: string | null
  subCategory: string | null
}

function CodexHeroPicker({
  label,
  tone,
  selected,
  heroes,
  onChange,
  placeholder,
}: {
  label: string
  tone: 'pick' | 'ban'
  selected: string[]
  heroes: CodexHeroOption[]
  onChange: (next: string[]) => void
  placeholder: string
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)

  const byName = useMemo(() => {
    const m = new Map<string, CodexHeroOption>()
    for (const h of heroes) {
      m.set(h.name.toLowerCase(), h)
      m.set(h.slug.toLowerCase(), h)
    }
    return m
  }, [heroes])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const chosenSet = new Set(selected.map((s) => s.toLowerCase()))
    return heroes
      .filter((h) => !chosenSet.has(h.name.toLowerCase()))
      .filter(
        (h) =>
          !q ||
          h.name.toLowerCase().includes(q) ||
          (h.subCategory ?? '').toLowerCase().includes(q)
      )
      .slice(0, 12)
  }, [heroes, query, selected])

  const addHero = (name: string) => {
    const clean = name.trim()
    if (!clean) return
    if (selected.some((s) => s.toLowerCase() === clean.toLowerCase())) return
    onChange([...selected, clean])
    setQuery('')
  }

  const removeHero = (idx: number) => {
    onChange(selected.filter((_, i) => i !== idx))
  }

  const chipStyle =
    tone === 'pick'
      ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
      : 'border-rose-400/35 bg-rose-500/15 text-rose-200'

  return (
    <div className="relative space-y-1.5 rounded-lg border border-[#24242F] bg-[#0F0F15] p-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-bold uppercase text-[#9A96A8]">
          {label} ({selected.length})
        </span>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((name, idx) => {
            const meta = byName.get(name.toLowerCase())
            return (
              <span
                key={`${name}-${idx}`}
                className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${chipStyle}`}
              >
                {meta?.imageUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={meta.imageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-4 w-4 rounded-sm object-cover"
                  />
                )}
                <span>{name}</span>
                <button
                  type="button"
                  onClick={() => removeHero(idx)}
                  aria-label={`Remove ${name}`}
                  className="ml-0.5 text-white/60 hover:text-white"
                >
                  ×
                </button>
              </span>
            )
          })}
        </div>
      )}

      <input
        type="text"
        value={query}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            if (filtered[0]) addHero(filtered[0].name)
            else if (query.trim()) addHero(query.trim())
          }
        }}
        placeholder={placeholder}
        className="h-8 w-full rounded border border-[#24242F] bg-[#0B0B10] px-2.5 text-xs text-[#F4F1FA] placeholder:text-[#7E7699]"
      />

      {open && filtered.length > 0 && (
        <div className="absolute right-2 left-2 z-40 mt-0.5 max-h-48 overflow-y-auto rounded-lg border border-[#2E2E3D] bg-[#0F0F15] p-1 shadow-2xl">
          {filtered.map((h) => (
            <button
              key={h.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault()
                addHero(h.name)
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-[#F4F1FA] hover:bg-[#5B2FA3]/40"
            >
              {h.imageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={h.imageUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 shrink-0 rounded object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#1E1E29] font-mono text-[9px] font-bold text-[#C4B5FD]">
                  {h.name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="truncate font-semibold">{h.name}</span>
              {h.subCategory && (
                <span className="ml-auto shrink-0 text-[10px] text-[#9A96A8]">
                  {h.subCategory}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function TournamentMatchScorer({
  tournamentId,
  gameEngineType,
  mapPool,
  scoringRules,
  initialStages,
  initialMatches,
  participatingTeams,
  onTeamStageUpdated,
  allGameTeams = [],
  codexHeroes = [],
  tournamentStatus = 'live',
  tournamentSourceUrl = null,
  initialStandingsMode = 'auto',
  initialPointsTableLayout = 'broadcast',
  initialPointsTableStageLabel = null,
  initialPointsTableLastMatchLabel = null,
  initialStandingsOverrides = [],
}: {
  tournamentId: string
  gameEngineType: string
  mapPool: string[]
  scoringRules: ScoringRules
  initialStages: StageItem[]
  initialMatches: MatchItem[]
  participatingTeams: ParticipatingTeamSummary[]
  onTeamStageUpdated?: (teamId: string, newStageId: string | null) => void
  allGameTeams?: { id: string; name: string; tag: string; orgId: string | null }[]
  codexHeroes?: CodexHeroOption[]
  tournamentStatus?: string
  tournamentSourceUrl?: string | null
  initialStandingsMode?: string
  initialPointsTableLayout?: string
  initialPointsTableStageLabel?: string | null
  initialPointsTableLastMatchLabel?: string | null
  initialStandingsOverrides?: StandingsOverrideItem[]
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
  const [editingStageId, setEditingStageId] = useState<string | null>(null)
  const [editStageName, setEditStageName] = useState('')
  const [editStageType, setEditStageType] = useState<
    'lobby_points' | 'bracket' | 'swiss' | 'group_stage'
  >('lobby_points')
  const [editStageTeamIds, setEditStageTeamIds] = useState<string[]>([])
  const [editStageTeamSearch, setEditStageTeamSearch] = useState('')
  const [editAdvancementZones, setEditAdvancementZones] = useState<
    StageAdvancementZoneItem[]
  >([])
  const [savingStageEdit, setSavingStageEdit] = useState(false)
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
    {
      teamId: string
      teamName: string
      teamTag: string
      placement: number
      elims: number
      bonusPoints: number
    }[]
  >(() => {
    const firstStageId = initialStages[0]?.id ?? ''
    const initTeams = firstStageId
      ? (() => {
          const overrideIds = new Set(
            initialStandingsOverrides
              .filter((ov) => (ov.stageId ?? '') === firstStageId)
              .map((ov) => ov.teamId)
          )
          const matchTeamIds = new Set(
            initialMatches
              .filter((m) => m.stageId === firstStageId)
              .flatMap((m) => m.brResults.map((b) => b.teamId))
          )
          return participatingTeams.filter(
            (pt) =>
              pt.stageId === firstStageId ||
              overrideIds.has(pt.teamId) ||
              matchTeamIds.has(pt.teamId)
          )
        })()
      : participatingTeams
    return initTeams.map((pt, idx) => ({
      teamId: pt.teamId,
      teamName: pt.teamName,
      teamTag: pt.teamTag,
      placement: idx + 1,
      elims: 0,
      bonusPoints: 0,
    }))
  })
  const [showBrPaste, setShowBrPaste] = useState(false)
  const [brPasteText, setBrPasteText] = useState('')

  // BR Scoring Mode + Overall Points Table Loadout state
  const [brEditorMode, setBrEditorMode] = useState<'match' | 'overall'>(
    initialStandingsMode === 'manual' ? 'overall' : 'match'
  )
  const [overallStageId, setOverallStageId] = useState<string>(
    initialStages[0]?.id ?? ''
  )
  const [standingsMode, setStandingsMode] = useState<'auto' | 'manual'>(
    initialStandingsMode === 'manual' ? 'manual' : 'auto'
  )
  const [pointsTableLayout, setPointsTableLayout] = useState<
    'broadcast' | 'compact'
  >(initialPointsTableLayout === 'compact' ? 'compact' : 'broadcast')
  const [stageLabel, setStageLabel] = useState(
    initialPointsTableStageLabel ?? ''
  )
  const [lastMatchLabel, setLastMatchLabel] = useState(
    initialPointsTableLastMatchLabel ?? ''
  )
  const [standingsOverrides, setStandingsOverrides] = useState<
    StandingsOverrideItem[]
  >(initialStandingsOverrides)

  function getTeamsForStage(
    targetStageId: string,
    overridesList: StandingsOverrideItem[] = standingsOverrides,
    teamList: ParticipatingTeamSummary[] = participatingTeams
  ): ParticipatingTeamSummary[] {
    if (!targetStageId) return teamList
    const overrideIds = new Set(
      overridesList
        .filter((ov) => (ov.stageId ?? '') === targetStageId)
        .map((ov) => ov.teamId)
    )
    const matchTeamIds = new Set(
      matches
        .filter((m) => m.stageId === targetStageId)
        .flatMap((m) => m.brResults.map((b) => b.teamId))
    )
    return teamList.filter(
      (pt) =>
        pt.stageId === targetStageId ||
        overrideIds.has(pt.teamId) ||
        matchTeamIds.has(pt.teamId)
    )
  }

  function buildInitialOverallRows(targetStageId: string) {
    const scopeOverrides = initialStandingsOverrides.filter(
      (ov) => (ov.stageId ?? '') === targetStageId
    )
    const byTeam = new Map(scopeOverrides.map((ov) => [ov.teamId, ov]))
    const scopedTeams = getTeamsForStage(targetStageId, initialStandingsOverrides)
    return scopedTeams.map((pt, idx) => {
      const hit = byTeam.get(pt.teamId)
      return {
        teamId: pt.teamId,
        teamName: pt.teamName,
        teamTag: pt.teamTag,
        rank: hit?.rank ?? idx + 1,
        matchesPlayed: hit?.matchesPlayed ?? 0,
        wwcd: hit?.wwcd ?? 0,
        elims: hit?.elims ?? 0,
        placementPoints: hit?.placementPoints ?? 0,
        bonusPoints: hit?.bonusPoints ?? 0,
        totalPoints: hit?.totalPoints ?? 0,
        lastMatchPoints:
          hit?.lastMatchPoints !== null && hit?.lastMatchPoints !== undefined
            ? String(hit.lastMatchPoints)
            : '',
      }
    })
  }

  const [overallRows, setOverallRows] = useState(() =>
    buildInitialOverallRows(initialStages[0]?.id ?? '')
  )
  const [showOverallPaste, setShowOverallPaste] = useState(false)
  const [overallPasteText, setOverallPasteText] = useState('')
  const [savingOverall, setSavingOverall] = useState(false)
  const [overallMsg, setOverallMsg] = useState<string | null>(null)
  const [overallErr, setOverallErr] = useState<string | null>(null)

  // Conclude Tournament state
  const [currentStatus, setCurrentStatus] = useState(tournamentStatus)
  const [concludeSourceUrl, setConcludeSourceUrl] = useState(
    tournamentSourceUrl ?? ''
  )
  const [concluding, setConcluding] = useState(false)
  const [concludeMsg, setConcludeMsg] = useState<string | null>(null)
  const [concludeErr, setConcludeErr] = useState<string | null>(null)

  // Series fields + Fixture Builder toggle
  const [seriesEditorMode, setSeriesEditorMode] = useState<'fixture' | 'single'>(
    'fixture'
  )
  const [teamAId, setTeamAId] = useState(participatingTeams[0]?.teamId ?? '')
  const [teamBId, setTeamBId] = useState(
    participatingTeams[1]?.teamId ?? participatingTeams[0]?.teamId ?? ''
  )
  const [teamAScore, setTeamAScore] = useState(0)
  const [teamBScore, setTeamBScore] = useState(0)
  const [seriesBestOf, setSeriesBestOf] = useState<string>('')
  const [seriesCastersText, setSeriesCastersText] = useState('')
  const [seriesMaps, setSeriesMaps] = useState<SeriesMapInput[]>([
    { map: availableMaps[0] ?? 'Map 1', teamA: 0, teamB: 0 },
  ])

  // Optional player kills/stats in match
  const [showPlayerStats, setShowPlayerStats] = useState(false)
  const [playerStatsMap, setPlayerStatsMap] = useState<
    Record<
      string,
      { playerId: string; teamId: string | null; elims: number; assists: number; damage: number; isMvp: boolean }
    >
  >({})

  const [savingMatch, setSavingMatch] = useState(false)
  const [reorderingMatches, setReorderingMatches] = useState(false)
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

  function startEditStage(s: StageItem) {
    setEditingStageId(s.id)
    setEditStageName(s.name)
    setEditStageType(
      (s.stageType as 'lobby_points' | 'bracket' | 'swiss' | 'group_stage') ||
        'lobby_points'
    )
    setEditStageTeamIds(
      participatingTeams.filter((pt) => pt.stageId === s.id).map((pt) => pt.teamId)
    )
    setEditAdvancementZones(
      Array.isArray(s.advancementZones)
        ? s.advancementZones.map((z) => ({ ...z }))
        : []
    )
    setEditStageTeamSearch('')
    setStageMsg(null)
  }

  async function onSaveEditStage(e: React.FormEvent) {
    e.preventDefault()
    if (!editingStageId || !editStageName.trim()) return
    setSavingStageEdit(true)
    setStageMsg(null)
    try {
      const existing = stages.find((s) => s.id === editingStageId)
      const cleanedZones = editAdvancementZones
        .map((z) => ({
          fromRank: Math.max(1, Number(z.fromRank) || 1),
          toRank: Math.max(1, Number(z.toRank) || 1),
          label: z.label.trim(),
          color: z.color,
        }))
        .filter((z) => z.label.length > 0 && z.toRank >= z.fromRank)

      const res = await fetch('/api/tournaments/stages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingStageId,
          tournamentId,
          name: editStageName.trim(),
          stageType: editStageType,
          advancementZones: cleanedZones.length > 0 ? cleanedZones : null,
          sortOrder: existing?.sortOrder ?? 0,
          isActive: true,
        }),
      })
      const data = (await res.json()) as { error?: string; stage?: StageItem }
      if (!res.ok || !data.stage) {
        setStageMsg(data.error ?? 'Failed to update stage')
        return
      }

      // Sync participating teams for this stage via /api/tournaments/participant-stage
      const selectedSet = new Set(editStageTeamIds)
      const changedTeams: Array<{ teamId: string; newStageId: string | null }> = []
      for (const pt of participatingTeams) {
        const wasInStage = pt.stageId === editingStageId
        const isNowInStage = selectedSet.has(pt.teamId)
        if (!wasInStage && isNowInStage) {
          changedTeams.push({ teamId: pt.teamId, newStageId: editingStageId })
        } else if (wasInStage && !isNowInStage) {
          changedTeams.push({ teamId: pt.teamId, newStageId: null })
        }
      }

      for (const ch of changedTeams) {
        const pRes = await fetch('/api/tournaments/participant-stage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tournamentId,
            teamId: ch.teamId,
            stageId: ch.newStageId,
          }),
        })
        if (pRes.ok) {
          onTeamStageUpdated?.(ch.teamId, ch.newStageId)
        }
      }

      // Rebuild overall rows immediately if user is viewing the edited stage
      const updatedTeamList = participatingTeams.map((pt) => {
        const ch = changedTeams.find((c) => c.teamId === pt.teamId)
        return ch ? { ...pt, stageId: ch.newStageId } : pt
      })
      if (overallStageId === editingStageId) {
        const scopeOverrides = standingsOverrides.filter(
          (ov) => (ov.stageId ?? '') === editingStageId
        )
        const byTeam = new Map(scopeOverrides.map((ov) => [ov.teamId, ov]))
        const scopedTeams = getTeamsForStage(
          editingStageId,
          standingsOverrides,
          updatedTeamList
        )
        setOverallRows(
          scopedTeams.map((pt, idx) => {
            const hit = byTeam.get(pt.teamId)
            return {
              teamId: pt.teamId,
              teamName: pt.teamName,
              teamTag: pt.teamTag,
              rank: hit?.rank ?? idx + 1,
              matchesPlayed: hit?.matchesPlayed ?? 0,
              wwcd: hit?.wwcd ?? 0,
              elims: hit?.elims ?? 0,
              placementPoints: hit?.placementPoints ?? 0,
              bonusPoints: hit?.bonusPoints ?? 0,
              totalPoints: hit?.totalPoints ?? 0,
              lastMatchPoints:
                hit?.lastMatchPoints !== null && hit?.lastMatchPoints !== undefined
                  ? String(hit.lastMatchPoints)
                  : '',
            }
          })
        )
      }

      if (stageId === editingStageId) {
        const scopedMatchTeams = getTeamsForStage(
          editingStageId,
          standingsOverrides,
          updatedTeamList
        )
        setBrRows((prev) => {
          const prevByTeam = new Map(prev.map((r) => [r.teamId, r]))
          return scopedMatchTeams.map((pt, idx) => {
            const existingRow = prevByTeam.get(pt.teamId)
            return existingRow
              ? { ...existingRow, teamName: pt.teamName, teamTag: pt.teamTag }
              : {
                  teamId: pt.teamId,
                  teamName: pt.teamName,
                  teamTag: pt.teamTag,
                  placement: idx + 1,
                  elims: 0,
                  bonusPoints: 0,
                }
          })
        })
      }

      setStages((prev) =>
        prev.map((s) => (s.id === editingStageId ? data.stage! : s))
      )
      setEditingStageId(null)
      setStageMsg(
        `Updated stage "${data.stage.name}" (${editStageTeamIds.length} teams assigned)`
      )
      router.refresh()
    } finally {
      setSavingStageEdit(false)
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
      const bonusPoints = cols[3] !== undefined && cols[3] !== '' ? Number(cols[3]) : 0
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
          bonusPoints: Number.isNaN(bonusPoints) ? 0 : bonusPoints,
        }
      }
    }
    setBrRows(nextRows)
    setShowBrPaste(false)
    setBrPasteText('')
  }

  function loadMatchForEdit(m: MatchItem) {
    if (isSeries) setSeriesEditorMode('single')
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
      setSeriesBestOf(
        m.seriesDetails?.bestOf ? String(m.seriesDetails.bestOf) : ''
      )
      setSeriesCastersText(
        Array.isArray(m.seriesDetails?.casters)
          ? m.seriesDetails.casters.join(', ')
          : ''
      )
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
            bonusPoints: hit?.bonusPoints ?? 0,
          }
        })
      )
      setBrEditorMode('match')
    }
    const pMap: typeof playerStatsMap = {}
    for (const ps of m.playerStats ?? []) {
      pMap[ps.playerId] = {
        playerId: ps.playerId,
        teamId: ps.teamId ?? null,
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
    setSeriesBestOf('')
    setSeriesCastersText('')
    setSeriesMaps([{ map: availableMaps[0] ?? 'Map 1', teamA: 0, teamB: 0 }])
    setBrRows(
      participatingTeams.map((pt, idx) => ({
        teamId: pt.teamId,
        teamName: pt.teamName,
        teamTag: pt.teamTag,
        placement: idx + 1,
        elims: 0,
        bonusPoints: 0,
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
            seriesDetails: {
              maps: seriesMaps.map((sm) => ({
                map: sm.map.trim() || 'Map',
                teamA: Number(sm.teamA) || 0,
                teamB: Number(sm.teamB) || 0,
                ...(sm.winner ? { winner: sm.winner } : {}),
                ...(sm.duration?.trim() ? { duration: sm.duration.trim() } : {}),
                ...(sm.mvp?.trim() ? { mvp: sm.mvp.trim() } : {}),
                ...(sm.draft
                  ? {
                      draft: {
                        teamAPicks: (sm.draft.teamAPicks ?? []).filter(Boolean),
                        teamABans: (sm.draft.teamABans ?? []).filter(Boolean),
                        teamBPicks: (sm.draft.teamBPicks ?? []).filter(Boolean),
                        teamBBans: (sm.draft.teamBBans ?? []).filter(Boolean),
                      },
                    }
                  : {}),
              })),
              ...(seriesBestOf ? { bestOf: Number(seriesBestOf) } : {}),
              ...(seriesCastersText.trim()
                ? {
                    casters: seriesCastersText
                      .split(',')
                      .map((c) => c.trim())
                      .filter(Boolean),
                  }
                : {}),
            },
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
              bonusPoints: Number(r.bonusPoints) || 0,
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
            const scored = scoreBrEntry(
              r.placement,
              r.elims,
              scoringRules,
              r.bonusPoints
            )
            return {
              teamId: r.teamId,
              placement: r.placement,
              placementPoints: scored.placementPoints,
              elims: r.elims,
              bonusPoints: scored.bonusPoints,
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

  async function onMoveMatch(index: number, direction: 'up' | 'down') {
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= matches.length || reorderingMatches) return
    const nextOrder = [...matches]
    const [moved] = nextOrder.splice(index, 1)
    nextOrder.splice(targetIdx, 0, moved)
    const renumbered = nextOrder.map((m, i) => ({ ...m, matchNumber: i + 1 }))
    setMatches(renumbered)
    setReorderingMatches(true)
    setRecalcMsg(null)
    try {
      const res = await fetch('/api/tournaments/match/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tournamentId,
          orderedMatchIds: renumbered.map((m) => m.id),
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setMatches(matches)
        setRecalcMsg(data.error ?? 'Failed to reorder matches')
        return
      }
      setRecalcMsg(
        `Reordered "${moved.title}" to #${targetIdx + 1}! Standings order updated.`
      )
      router.refresh()
    } finally {
      setReorderingMatches(false)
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

  function switchMatchStage(nextStageId: string) {
    setStageId(nextStageId)
    const scopedTeams = getTeamsForStage(nextStageId)
    setBrRows((prev) => {
      const prevByTeam = new Map(prev.map((r) => [r.teamId, r]))
      return scopedTeams.map((pt, idx) => {
        const existingRow = prevByTeam.get(pt.teamId)
        return existingRow
          ? { ...existingRow, teamName: pt.teamName, teamTag: pt.teamTag }
          : {
              teamId: pt.teamId,
              teamName: pt.teamName,
              teamTag: pt.teamTag,
              placement: idx + 1,
              elims: 0,
              bonusPoints: 0,
            }
      })
    })
  }

  function switchOverallStage(nextStageId: string) {
    setOverallStageId(nextStageId)
    const scopeOverrides = standingsOverrides.filter(
      (ov) => (ov.stageId ?? '') === nextStageId
    )
    const byTeam = new Map(scopeOverrides.map((ov) => [ov.teamId, ov]))
    const scopedTeams = getTeamsForStage(nextStageId)
    setOverallRows(
      scopedTeams.map((pt, idx) => {
        const hit = byTeam.get(pt.teamId)
        return {
          teamId: pt.teamId,
          teamName: pt.teamName,
          teamTag: pt.teamTag,
          rank: hit?.rank ?? idx + 1,
          matchesPlayed: hit?.matchesPlayed ?? 0,
          wwcd: hit?.wwcd ?? 0,
          elims: hit?.elims ?? 0,
          placementPoints: hit?.placementPoints ?? 0,
          bonusPoints: hit?.bonusPoints ?? 0,
          totalPoints: hit?.totalPoints ?? 0,
          lastMatchPoints:
            hit?.lastMatchPoints !== null && hit?.lastMatchPoints !== undefined
              ? String(hit.lastMatchPoints)
              : '',
        }
      })
    )
    setOverallMsg(null)
    setOverallErr(null)
  }

  function loadOverallFromLoggedMatches() {
    const scopeMatches = overallStageId
      ? matches.filter((m) => m.stageId === overallStageId)
      : matches
    const teamLookup = new Map(participatingTeams.map((t) => [t.teamId, t]))
    const rawElims = new Map<string, number>()
    const entries = scopeMatches.flatMap((m) =>
      m.brResults.map((b) => {
        rawElims.set(b.teamId, (rawElims.get(b.teamId) ?? 0) + b.elims)
        const tm = teamLookup.get(b.teamId)
        return {
          teamId: b.teamId,
          teamName: tm?.teamName ?? 'Unknown',
          teamTag: tm?.teamTag ?? 'TBD',
          placement: b.placement,
          elims: b.elims,
          bonusPoints: b.bonusPoints ?? 0,
          matchNumber: m.matchNumber,
        }
      })
    )
    const computed = computeBrStandings(entries, scoringRules)
    const byTeam = new Map(computed.map((c) => [c.teamId, c]))
    setOverallRows((prev) =>
      prev.map((r, idx) => {
        const hit = byTeam.get(r.teamId)
        if (!hit) return r
        return {
          ...r,
          rank: idx + 1,
          matchesPlayed: hit.matchesPlayed,
          wwcd: hit.wwcd,
          elims: rawElims.get(r.teamId) ?? hit.elimPoints,
          placementPoints: hit.placementPoints,
          bonusPoints: hit.bonusPoints,
          totalPoints: hit.totalPoints,
          lastMatchPoints:
            hit.lastMatchPoints !== null ? String(hit.lastMatchPoints) : '',
        }
      })
    )
    setOverallMsg(
      `Loaded ${scopeMatches.length} logged match(es) into the Overall editor. Review and click Save & Publish!`
    )
  }

  function applyOverallPaste() {
    const lines = overallPasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
    if (lines.length === 0) return

    const nextRows = [...overallRows]
    for (const line of lines) {
      const cols = line.split(/\t|,|;/).map((c) => c.trim())
      if (cols.length < 5) continue
      const query = cols[0].toLowerCase()
      const matchesPlayed = Number(cols[1]) || 0
      const wwcd = Number(cols[2]) || 0
      const elims = Number(cols[3]) || 0
      const placementPoints = Number(cols[4]) || 0
      const bonusPoints = cols[5] !== undefined && cols[5] !== '' ? Number(cols[5]) || 0 : 0
      const explicitTotal =
        cols[6] !== undefined && cols[6] !== ''
          ? Number(cols[6])
          : elims * scoringRules.elimPoints + placementPoints + bonusPoints
      const lastMatchVal = cols[7] !== undefined ? cols[7].replace(/^\+/, '') : ''
      const idx = nextRows.findIndex(
        (r) =>
          r.teamName.toLowerCase() === query ||
          r.teamTag.toLowerCase() === query ||
          r.teamName.toLowerCase().includes(query)
      )
      if (idx >= 0) {
        nextRows[idx] = {
          ...nextRows[idx],
          matchesPlayed: Math.max(0, matchesPlayed),
          wwcd: Math.max(0, wwcd),
          elims: Math.max(0, elims),
          placementPoints: Math.max(0, placementPoints),
          bonusPoints,
          totalPoints: Number.isNaN(explicitTotal)
            ? elims * scoringRules.elimPoints + placementPoints + bonusPoints
            : explicitTotal,
          lastMatchPoints: lastMatchVal,
        }
      }
    }
    setOverallRows(nextRows)
    setShowOverallPaste(false)
    setOverallPasteText('')
  }

  async function onSaveOverallStandings(e: React.FormEvent) {
    e.preventDefault()
    setSavingOverall(true)
    setOverallMsg(null)
    setOverallErr(null)
    try {
      const sorted = [...overallRows].sort(
        (a, b) =>
          b.totalPoints - a.totalPoints ||
          b.wwcd - a.wwcd ||
          b.placementPoints - a.placementPoints ||
          b.elims - a.elims
      )
      const payloadRows = sorted.map((r, idx) => ({
        teamId: r.teamId,
        rank: idx + 1,
        matchesPlayed: Number(r.matchesPlayed) || 0,
        wwcd: Number(r.wwcd) || 0,
        elims: Number(r.elims) || 0,
        placementPoints: Number(r.placementPoints) || 0,
        bonusPoints: Number(r.bonusPoints) || 0,
        totalPoints: Number(r.totalPoints) || 0,
        lastMatchPoints:
          r.lastMatchPoints.trim() === ''
            ? null
            : Number(r.lastMatchPoints.trim()),
      }))

      const res = await fetch('/api/tournaments/overall-standings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tournamentId,
          stageId: overallStageId || null,
          standingsMode,
          pointsTableLayout,
          pointsTableStageLabel: stageLabel.trim() || null,
          pointsTableLastMatchLabel: lastMatchLabel.trim() || null,
          rows: payloadRows,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setOverallErr(data.error ?? 'Failed to publish overall standings')
        return
      }
      setStandingsOverrides((prev) => {
        const rest = prev.filter((ov) => (ov.stageId ?? '') !== overallStageId)
        const updated = payloadRows.map((row) => ({
          id: `${overallStageId || 'all'}-${row.teamId}`,
          tournamentId,
          stageId: overallStageId || null,
          teamId: row.teamId,
          rank: row.rank,
          matchesPlayed: row.matchesPlayed,
          wwcd: row.wwcd,
          elims: row.elims,
          placementPoints: row.placementPoints,
          bonusPoints: row.bonusPoints,
          totalPoints: row.totalPoints,
          lastMatchPoints: row.lastMatchPoints,
        }))
        return [...rest, ...updated]
      })
      setOverallMsg(
        `Saved & published Overall Points Table (${payloadRows.length} squads, mode: ${standingsMode === 'manual' ? 'Published Overall' : 'Auto from Matches'}).`
      )
      router.refresh()
    } finally {
      setSavingOverall(false)
    }
  }

  async function onConcludeTournament() {
    if (
      !confirm(
        'Conclude this tournament? Final #1..#N placements will be locked onto Participating Teams, player match finishes will sync into career stats, and tournament status will become Completed.'
      )
    ) {
      return
    }
    setConcluding(true)
    setConcludeMsg(null)
    setConcludeErr(null)
    try {
      const res = await fetch('/api/tournaments/conclude', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tournamentId,
          stageId: overallStageId || null,
          sourceUrl: concludeSourceUrl.trim() || null,
        }),
      })
      const data = (await res.json()) as {
        error?: string
        championTeamId?: string | null
        rankedCount?: number
      }
      if (!res.ok) {
        setConcludeErr(data.error ?? 'Failed to conclude tournament')
        return
      }
      const champ = participatingTeams.find(
        (t) => t.teamId === data.championTeamId
      )
      setCurrentStatus('completed')
      setConcludeMsg(
        `Tournament concluded! ${data.rankedCount ?? participatingTeams.length} squad placements finalized${champ ? ` (#1: ${champ.teamName} [${champ.teamTag}])` : ''} and player career finishes synced.`
      )
      router.refresh()
    } finally {
      setConcluding(false)
    }
  }

  const liveBrStandingsPreview = useMemo(() => {
    if (isSeries) return []
    const teamLookup = new Map(participatingTeams.map((t) => [t.teamId, t]))
    if (standingsMode === 'manual') {
      const activeOverrides = standingsOverrides.filter(
        (ov) => (ov.stageId ?? '') === overallStageId
      )
      if (activeOverrides.length > 0) {
        const sorted = [...activeOverrides].sort(
          (a, b) => a.rank - b.rank || b.totalPoints - a.totalPoints
        )
        const maxLast = sorted.reduce(
          (max, r) =>
            r.lastMatchPoints !== null && r.lastMatchPoints > max
              ? r.lastMatchPoints
              : max,
          0
        )
        return sorted.map((ov, i) => {
          const team = teamLookup.get(ov.teamId)
          return {
            rank: ov.rank || i + 1,
            teamId: ov.teamId,
            teamTag: team?.teamTag ?? 'TBD',
            teamName: team?.teamName ?? 'Unknown',
            matchesPlayed: ov.matchesPlayed,
            wwcd: ov.wwcd,
            elims: ov.elims,
            placementPoints: ov.placementPoints,
            bonusPoints: ov.bonusPoints,
            totalPoints: ov.totalPoints,
            lastMatchPoints: ov.lastMatchPoints,
            isTopLastMatch:
              maxLast > 0 && ov.lastMatchPoints === maxLast,
          }
        })
      }
    }
    const scopeMatches = overallStageId
      ? matches.filter((m) => m.stageId === overallStageId)
      : matches
    const entries = scopeMatches.flatMap((m) =>
      m.brResults.map((b) => {
        const team = teamLookup.get(b.teamId)
        return {
          teamId: b.teamId,
          teamName: team?.teamName ?? 'Unknown',
          teamTag: team?.teamTag ?? 'TBD',
          placement: b.placement,
          elims: b.elims,
          bonusPoints: b.bonusPoints ?? 0,
          matchNumber: m.matchNumber,
        }
      })
    )
    return computeBrStandings(entries, scoringRules).map((row, idx) => {
      const team = teamLookup.get(row.teamId)
      return {
        rank: idx + 1,
        teamId: row.teamId,
        teamTag: team?.teamTag ?? 'TBD',
        teamName: team?.teamName ?? 'Unknown',
        matchesPlayed: row.matchesPlayed,
        wwcd: row.wwcd,
        elims: row.elimPoints,
        placementPoints: row.placementPoints,
        bonusPoints: row.bonusPoints,
        totalPoints: row.totalPoints,
        lastMatchPoints: row.lastMatchPoints,
        isTopLastMatch: row.isTopLastMatch,
      }
    })
  }, [
    isSeries,
    standingsMode,
    standingsOverrides,
    overallStageId,
    participatingTeams,
    matches,
    scoringRules,
  ])

  const relevantTeamsForStats = isSeries
    ? participatingTeams.filter(
        (t) => t.teamId === teamAId || t.teamId === teamBId
      )
    : participatingTeams

  return (
    <div className="space-y-6">
      {/* Stages Bar */}
      <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#C4B5FD]">
              Tournament Stages ({stages.length})
            </h3>
            <p className="text-[11px] text-[#9A96A8]">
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
              className="rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-1.5 text-xs text-[#F4F1FA]"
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
              className="rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1.5 text-xs text-[#F4F1FA]"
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
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-2">
              {stages.map((s) => {
                const count = participatingTeams.filter(
                  (pt) => pt.stageId === s.id
                ).length
                return (
                  <span
                    key={s.id}
                    className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs text-[#F4F1FA] ${
                      editingStageId === s.id
                        ? 'border-[#8E5CF6] bg-[#5B2FA3]/30'
                        : 'border-[#24242F] bg-[#16161F]'
                    }`}
                  >
                    <strong>{s.name}</strong>
                    <span className="text-[10px] text-[#9A96A8]">
                      ({s.stageType} · {count} team{count === 1 ? '' : 's'})
                    </span>
                    <button
                      type="button"
                      onClick={() => startEditStage(s)}
                      className="text-[#C4B5FD] hover:text-white"
                      title="Edit stage & participating teams"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStage(s.id)}
                      className="text-[#FCA5A5] hover:text-white"
                      title="Delete stage"
                    >
                      ×
                    </button>
                  </span>
                )
              })}
            </div>

            {editingStageId && (
              <form
                onSubmit={onSaveEditStage}
                className="space-y-3 rounded-xl border border-[#8E5CF6] bg-[#16161F] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      required
                      value={editStageName}
                      onChange={(e) => setEditStageName(e.target.value)}
                      placeholder="Stage name"
                      className="w-48 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1.5 text-xs text-[#F4F1FA]"
                    />
                    <select
                      value={editStageType}
                      onChange={(e) =>
                        setEditStageType(
                          e.target.value as
                            | 'lobby_points'
                            | 'bracket'
                            | 'swiss'
                            | 'group_stage'
                        )
                      }
                      className="rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1.5 text-xs text-[#F4F1FA]"
                    >
                      <option value="lobby_points">Lobby Points</option>
                      <option value="bracket">Bracket</option>
                      <option value="group_stage">Group Stage</option>
                      <option value="swiss">Swiss</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={savingStageEdit}
                      className="rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-bold text-[#06150E] disabled:opacity-60"
                    >
                      {savingStageEdit ? 'Saving...' : 'Save Stage & Teams'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingStageId(null)}
                      className="rounded-lg bg-white/10 px-3 py-1.5 text-xs text-white/80"
                    >
                      Cancel
                    </button>
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#24242F] pt-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                      Qualification / Advancement Rules ({editAdvancementZones.length})
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setEditAdvancementZones((prev) => {
                          const nextFrom =
                            prev.length > 0
                              ? Math.max(...prev.map((z) => z.toRank)) + 1
                              : 1
                          return [
                            ...prev,
                            {
                              fromRank: nextFrom,
                              toRank: nextFrom === 1 ? 12 : nextFrom + 3,
                              label: nextFrom === 1 ? 'The Conquest' : 'The Vanguard',
                              color: nextFrom === 1 ? 'sky' : 'amber',
                            },
                          ]
                        })
                      }
                      className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-1 text-[10px] font-semibold text-[#C4B5FD] hover:bg-white/15"
                    >
                      <Plus className="h-3 w-3" />
                      Add Rule
                    </button>
                  </div>
                  <p className="text-[10px] text-[#9A96A8]">
                    Shows badges next to teams in the public standings (e.g. #1–#12 → THE CONQUEST, #13–#16 → THE VANGUARD) plus the legend below the table.
                  </p>
                  {editAdvancementZones.length > 0 && (
                    <div className="space-y-1.5">
                      {editAdvancementZones.map((zone, zIdx) => (
                        <div
                          key={zIdx}
                          className="grid grid-cols-1 gap-1.5 sm:grid-cols-[72px_72px_1fr_115px_36px]"
                        >
                          <input
                            type="number"
                            min={1}
                            max={200}
                            value={zone.fromRank}
                            onChange={(e) =>
                              setEditAdvancementZones((prev) =>
                                prev.map((item, i) =>
                                  i === zIdx
                                    ? { ...item, fromRank: Number(e.target.value) || 1 }
                                    : item
                                )
                              )
                            }
                            placeholder="From"
                            aria-label="From rank"
                            className="h-8 rounded border border-[#24242F] bg-[#0B0B10] px-2 font-mono text-xs text-[#F4F1FA]"
                          />
                          <input
                            type="number"
                            min={1}
                            max={200}
                            value={zone.toRank}
                            onChange={(e) =>
                              setEditAdvancementZones((prev) =>
                                prev.map((item, i) =>
                                  i === zIdx
                                    ? { ...item, toRank: Number(e.target.value) || 1 }
                                    : item
                                )
                              )
                            }
                            placeholder="To"
                            aria-label="To rank"
                            className="h-8 rounded border border-[#24242F] bg-[#0B0B10] px-2 font-mono text-xs text-[#F4F1FA]"
                          />
                          <input
                            type="text"
                            value={zone.label}
                            onChange={(e) =>
                              setEditAdvancementZones((prev) =>
                                prev.map((item, i) =>
                                  i === zIdx ? { ...item, label: e.target.value } : item
                                )
                              )
                            }
                            placeholder="Badge label (e.g. THE CONQUEST)"
                            className="h-8 rounded border border-[#24242F] bg-[#0B0B10] px-2.5 text-xs text-[#F4F1FA]"
                          />
                          <select
                            value={zone.color}
                            onChange={(e) =>
                              setEditAdvancementZones((prev) =>
                                prev.map((item, i) =>
                                  i === zIdx
                                    ? {
                                        ...item,
                                        color: e.target.value as StageAdvancementZoneItem['color'],
                                      }
                                    : item
                                )
                              )
                            }
                            className="h-8 rounded border border-[#24242F] bg-[#0B0B10] px-2 text-xs text-[#F4F1FA]"
                          >
                            <option value="sky">Blue</option>
                            <option value="emerald">Green</option>
                            <option value="amber">Orange</option>
                            <option value="rose">Red</option>
                            <option value="purple">Purple</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setEditAdvancementZones((prev) =>
                                prev.filter((_, i) => i !== zIdx)
                              )
                            }
                            aria-label="Remove rule"
                            className="inline-flex h-8 w-full items-center justify-center rounded border border-[#5C1D2B] bg-[#3A121B] text-[#FCA5A5]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2 border-t border-[#24242F] pt-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                      Teams in this Stage ({editStageTeamIds.length} / {participatingTeams.length})
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="search"
                        placeholder="Search team..."
                        value={editStageTeamSearch}
                        onChange={(e) => setEditStageTeamSearch(e.target.value)}
                        className="w-40 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1 text-[11px] text-[#F4F1FA]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditStageTeamIds(participatingTeams.map((t) => t.teamId))
                        }
                        className="rounded bg-white/10 px-2 py-1 text-[10px] font-semibold text-[#C4B5FD] hover:bg-white/15"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditStageTeamIds([])}
                        className="rounded bg-white/10 px-2 py-1 text-[10px] font-semibold text-[#9A96A8] hover:bg-white/15"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                    {participatingTeams
                      .filter((pt) => {
                        const q = editStageTeamSearch.trim().toLowerCase()
                        if (!q) return true
                        return `${pt.teamName} ${pt.teamTag}`.toLowerCase().includes(q)
                      })
                      .map((pt) => {
                        const checked = editStageTeamIds.includes(pt.teamId)
                        const otherStage =
                          pt.stageId && pt.stageId !== editingStageId
                            ? stages.find((st) => st.id === pt.stageId)?.name
                            : null
                        return (
                          <label
                            key={pt.teamId}
                            className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                              checked
                                ? 'border-[#8E5CF6] bg-[#5B2FA3]/30 text-white'
                                : 'border-[#24242F] bg-[#0B0B10] text-[#C4B5FD] hover:border-[#6B2CD9]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setEditStageTeamIds((prev) =>
                                  prev.includes(pt.teamId)
                                    ? prev.filter((id) => id !== pt.teamId)
                                    : [...prev, pt.teamId]
                                )
                              }
                              className="h-3.5 w-3.5 accent-[#8E5CF6]"
                            />
                            <span className="truncate font-semibold">
                              {pt.teamName}{' '}
                              <span className="font-mono text-[10px] text-[#9A96A8]">
                                [{pt.teamTag}]
                              </span>
                            </span>
                            {otherStage && (
                              <span className="ml-auto shrink-0 text-[9px] text-amber-300">
                                {otherStage}
                              </span>
                            )}
                          </label>
                        )
                      })}
                  </div>
                </div>
              </form>
            )}
          </div>
        )}
        {stageMsg && <p className="text-xs text-[#6EE7B7]">{stageMsg}</p>}
      </div>

      {/* Match Entry or Overall Points Table Loadout */}
      {!isSeries && participatingTeams.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#24242F] bg-[#0F0F15] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBrEditorMode('match')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                brEditorMode === 'match'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'border border-[#24242F] bg-[#16161F] text-[#C4B5FD] hover:border-[#6B2CD9]'
              }`}
            >
              <Swords className="h-3.5 w-3.5" />
              Match-by-Match Scorer ({matches.length})
            </button>
            <button
              type="button"
              onClick={() => setBrEditorMode('overall')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                brEditorMode === 'overall'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'border border-[#24242F] bg-[#16161F] text-[#C4B5FD] hover:border-[#6B2CD9]'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Overall Points Table Loadout
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9A96A8]">
            <span>
              Public Table:{' '}
              <strong className="text-[#F4F1FA]">
                {standingsMode === 'manual'
                  ? 'Published Overall Summary'
                  : 'Auto from Logged Matches'}
              </strong>
            </span>
            <span>·</span>
            <span>
              Layout:{' '}
              <strong className="text-[#F4F1FA]">
                {pointsTableLayout === 'broadcast'
                  ? 'Broadcast Sheet'
                  : 'Dark Compact'}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* Series / Bracket Fixture Mode Toggle (Valorant, CS2, MOBA, etc.) */}
      {isSeries && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#24242F] bg-[#0F0F15] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSeriesEditorMode('fixture')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                seriesEditorMode === 'fixture'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'border border-[#24242F] bg-[#16161F] text-[#C4B5FD] hover:border-[#6B2CD9]'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Bracket Fixture Skeleton ({matches.length})
            </button>
            <button
              type="button"
              onClick={() => setSeriesEditorMode('single')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                seriesEditorMode === 'single'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'border border-[#24242F] bg-[#16161F] text-[#C4B5FD] hover:border-[#6B2CD9]'
              }`}
            >
              <Swords className="h-3.5 w-3.5" />
              Single Series Match Scorer
            </button>
          </div>
          <span className="text-[11px] text-[#9A96A8]">
            Generate, edit &amp; save full start-to-end brackets (Upper, Lower,
            Grand Final, GSL Groups, Swiss).
          </span>
        </div>
      )}

      {isSeries && seriesEditorMode === 'fixture' ? (
        <TournamentFixtureBuilder
          tournamentId={tournamentId}
          initialMatches={matches}
          stages={stages}
          participatingTeams={[
            ...participatingTeams,
            ...allGameTeams
              .filter(
                (gt) => !participatingTeams.some((pt) => pt.teamId === gt.id)
              )
              .map((gt) => ({
                teamId: gt.id,
                teamName: gt.name,
                teamTag: gt.tag,
              })),
          ]}
          availableMaps={availableMaps}
          onSynced={() => router.refresh()}
        />
      ) : participatingTeams.length === 0 ? (
        <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-6 text-xs text-[#9A96A8]">
          Add participating organizations or teams in Step 1 first — then all
          teams &amp; rosters automatically appear here for 1-click match
          scoring.
        </div>
      ) : !isSeries && brEditorMode === 'overall' ? (
        <form
          onSubmit={onSaveOverallStandings}
          className="space-y-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E29] pb-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#F4F1FA]">
                <LayoutGrid className="h-4 w-4 text-[#C4B5FD]" />
                Overall Points Table Loadout (BGMI / PUBG Broadcast Sheet)
              </h3>
              <p className="mt-0.5 text-[11px] text-[#9A96A8]">
                Publish total matches played, WWCD, elims, placement, bonus, and
                total score directly when individual matches were not all
                covered, or customize the broadcast layout.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {matches.length > 0 && (
                <button
                  type="button"
                  onClick={loadOverallFromLoggedMatches}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#24242F] bg-[#16161F] px-3 py-1.5 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  Load From Logged Matches
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowOverallPaste((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#24242F] bg-[#16161F] px-3 py-1.5 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                Paste Overall CSV
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-[#9A96A8]">
                Stage Scope
              </label>
              <select
                value={overallStageId}
                onChange={(e) => switchOverallStage(e.target.value)}
                className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                <option value="">Overall Tournament</option>
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-[#9A96A8]">
                Public Standings Source
              </label>
              <select
                value={standingsMode}
                onChange={(e) =>
                  setStandingsMode(e.target.value as 'auto' | 'manual')
                }
                className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                <option value="manual">Published Overall Summary</option>
                <option value="auto">Auto from Logged Matches</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-[#9A96A8]">
                Table Loadout Style
              </label>
              <select
                value={pointsTableLayout}
                onChange={(e) =>
                  setPointsTableLayout(e.target.value as 'broadcast' | 'compact')
                }
                className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                <option value="broadcast">Broadcast Sheet (White Card)</option>
                <option value="compact">Dark Compact Table</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-[#9A96A8]">
                Stage Heading (e.g. GRAND FINALS 2)
              </label>
              <input
                value={stageLabel}
                onChange={(e) => setStageLabel(e.target.value)}
                placeholder="GRAND FINALS"
                className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-[#9A96A8]">
                Last Match Col (e.g. M5 / M16)
              </label>
              <input
                value={lastMatchLabel}
                onChange={(e) => setLastMatchLabel(e.target.value)}
                placeholder="M5"
                className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
              />
            </div>
          </div>

          {showOverallPaste && (
            <div className="space-y-2 rounded-lg border border-[#6B2CD9] bg-[#16161F] p-3">
              <p className="text-[11px] font-semibold text-[#C4B5FD]">
                Paste lines as:{' '}
                <code>
                  Team Name or Tag, MP, WWCD, ELIMS, PLACE, BONUS, TOTAL, LAST_MATCH
                </code>{' '}
                (comma or tab separated; TOTAL optional)
              </p>
              <textarea
                rows={4}
                value={overallPasteText}
                onChange={(e) => setOverallPasteText(e.target.value)}
                placeholder={'GODL, 5, 2, 40, 28, 5, 73, +7\nRNTX, 5, 1, 35, 13, 3, 51, +8'}
                className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] p-2 font-mono text-xs text-[#F4F1FA]"
              />
              <button
                type="button"
                onClick={applyOverallPaste}
                className="rounded-lg bg-[#6B2CD9] px-3 py-1.5 text-xs font-bold text-white"
              >
                Apply Pasted Overall Standings
              </button>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-[#24242F]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#24242F] bg-[#16161F] text-[10px] font-bold uppercase text-[#C4B5FD]">
                <tr>
                  <th className="px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">Squad</th>
                  <th className="px-3 py-2.5">MP</th>
                  <th className="px-3 py-2.5">WWCD</th>
                  <th className="px-3 py-2.5">ELIMS</th>
                  <th className="px-3 py-2.5">PLACE</th>
                  <th className="px-3 py-2.5">BONUS</th>
                  <th className="px-3 py-2.5">TOTAL</th>
                  <th className="px-3 py-2.5">
                    {lastMatchLabel.trim() || 'Last M'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#22222E]">
                {overallRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-6 text-center text-xs text-[#9A96A8]"
                    >
                      No teams assigned to this stage yet. Click the pencil icon on this stage above to assign participating teams.
                    </td>
                  </tr>
                ) : overallRows.map((r, i) => (
                  <tr key={r.teamId}>
                    <td className="px-3 py-2 font-mono text-[#9A96A8]">
                      {i + 1}
                    </td>
                    <td className="px-3 py-2 font-bold text-[#F4F1FA]">
                      {r.teamName} [{r.teamTag}]
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        max={500}
                        value={r.matchesPlayed}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0
                          setOverallRows((prev) =>
                            prev.map((row, idx) =>
                              idx === i ? { ...row, matchesPlayed: v } : row
                            )
                          )
                        }}
                        className="w-16 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1 font-mono text-[#F4F1FA]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        max={200}
                        value={r.wwcd}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0
                          setOverallRows((prev) =>
                            prev.map((row, idx) =>
                              idx === i ? { ...row, wwcd: v } : row
                            )
                          )
                        }}
                        className="w-16 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1 font-mono text-[#F4F1FA]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        max={2000}
                        value={r.elims}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0
                          setOverallRows((prev) =>
                            prev.map((row, idx) =>
                              idx === i
                                ? {
                                    ...row,
                                    elims: v,
                                    totalPoints:
                                      v * scoringRules.elimPoints +
                                      row.placementPoints +
                                      row.bonusPoints,
                                  }
                                : row
                            )
                          )
                        }}
                        className="w-16 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1 font-mono text-[#F4F1FA]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        max={2000}
                        value={r.placementPoints}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0
                          setOverallRows((prev) =>
                            prev.map((row, idx) =>
                              idx === i
                                ? {
                                    ...row,
                                    placementPoints: v,
                                    totalPoints:
                                      row.elims * scoringRules.elimPoints +
                                      v +
                                      row.bonusPoints,
                                  }
                                : row
                            )
                          )
                        }}
                        className="w-16 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1 font-mono text-[#F4F1FA]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={-200}
                        max={1000}
                        value={r.bonusPoints}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0
                          setOverallRows((prev) =>
                            prev.map((row, idx) =>
                              idx === i
                                ? {
                                    ...row,
                                    bonusPoints: v,
                                    totalPoints:
                                      row.elims * scoringRules.elimPoints +
                                      row.placementPoints +
                                      v,
                                  }
                                : row
                            )
                          )
                        }}
                        className="w-16 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1 font-mono text-[#F4F1FA]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={-200}
                        max={5000}
                        value={r.totalPoints}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0
                          setOverallRows((prev) =>
                            prev.map((row, idx) =>
                              idx === i ? { ...row, totalPoints: v } : row
                            )
                          )
                        }}
                        className="w-16 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1 font-mono font-bold text-[#C4B5FD]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={-50}
                        max={200}
                        value={r.lastMatchPoints}
                        placeholder="—"
                        onChange={(e) => {
                          const v = e.target.value
                          setOverallRows((prev) =>
                            prev.map((row, idx) =>
                              idx === i
                                ? { ...row, lastMatchPoints: v }
                                : row
                            )
                          )
                        }}
                        className="w-16 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1 font-mono text-[#F4F1FA]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {overallMsg && (
            <p className="rounded-lg bg-[#123828] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
              {overallMsg}
            </p>
          )}
          {overallErr && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {overallErr}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-[#9A96A8]">
              Sorted automatically by Total → WWCD → Place Pts → Elims on save.
            </span>
            <button
              type="submit"
              disabled={savingOverall}
              className="rounded-xl bg-[#6B2CD9] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7A3CE8] disabled:opacity-60"
            >
              {savingOverall
                ? 'Publishing Standings...'
                : 'Save & Publish Overall Standings'}
            </button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={onSaveMatch}
          className="space-y-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E29] pb-3">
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
                  className="inline-flex items-center gap-1 rounded-lg border border-[#24242F] bg-[#16161F] px-3 py-1.5 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  Paste Sheet / CSV
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowPlayerStats((v) => !v)}
                className="rounded-lg border border-[#24242F] bg-[#16161F] px-3 py-1.5 text-xs font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
              >
                {showPlayerStats
                  ? 'Hide Player Stats'
                  : '+ Log Player Kills/Stats'}
              </button>
              {editingMatchId && (
                <button
                  type="button"
                  onClick={() => resetMatchForm(matches.length + 1)}
                  className="rounded-lg border border-[#24242F] bg-[#16161F] px-3 py-1.5 text-xs text-[#9A96A8]"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select
              value={stageId}
              onChange={(e) => switchMatchStage(e.target.value)}
              className="rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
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
              className="rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
            />
            {!isSeries ? (
              <select
                value={mapName}
                onChange={(e) => setMapName(e.target.value)}
                className="rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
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
                className="rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
              />
            )}
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'completed' | 'live' | 'scheduled')
              }
              className="rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
            >
              <option value="completed">Completed</option>
              <option value="live">Live Now</option>
              <option value="scheduled">Scheduled</option>
            </select>
          </div>

          {/* Quick Paste Drawer */}
          {!isSeries && showBrPaste && (
            <div className="space-y-2 rounded-lg border border-[#6B2CD9] bg-[#16161F] p-3">
              <p className="text-[11px] font-semibold text-[#C4B5FD]">
                Paste lines as: <code>Team Name or Tag, Placement, Elims[, Bonus]</code>{' '}
                (comma or tab separated from Google Sheets)
              </p>
              <textarea
                rows={4}
                value={brPasteText}
                onChange={(e) => setBrPasteText(e.target.value)}
                placeholder={'SOUL, 1, 14, 0\nGE, 2, 9, 2\nXSPARK, 3, 6, 0'}
                className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] p-2 font-mono text-xs text-[#F4F1FA]"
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
            <div className="space-y-4 rounded-xl border border-[#24242F] bg-[#16161F] p-4">
              <div className="grid grid-cols-2 items-center gap-3 md:grid-cols-5">
                <div className="md:col-span-2">
                  <SearchableSelect
                    value={teamAId}
                    onChange={setTeamAId}
                    ariaLabel="Select Team A"
                    searchPlaceholder="Search Team A..."
                    className="h-10 rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 text-xs font-semibold text-[#F4F1FA]"
                    options={participatingTeams.map((t) => ({
                      value: t.teamId,
                      label: t.teamName,
                      subtitle: t.teamTag,
                      keywords: `${t.teamName} ${t.teamTag}`,
                    }))}
                  />
                </div>
                <div className="flex items-center justify-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={teamAScore}
                    onChange={(e) => setTeamAScore(Number(e.target.value))}
                    className="w-16 rounded-lg border border-[#6B2CD9] bg-[#0B0B10] px-2 py-2 text-center font-mono text-sm font-black text-[#F4F1FA]"
                  />
                  <span className="font-bold text-[#9A96A8]">vs</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={teamBScore}
                    onChange={(e) => setTeamBScore(Number(e.target.value))}
                    className="w-16 rounded-lg border border-[#6B2CD9] bg-[#0B0B10] px-2 py-2 text-center font-mono text-sm font-black text-[#F4F1FA]"
                  />
                </div>
                <div className="md:col-span-2">
                  <SearchableSelect
                    value={teamBId}
                    onChange={setTeamBId}
                    ariaLabel="Select Team B"
                    searchPlaceholder="Search Team B..."
                    className="h-10 rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 text-xs font-semibold text-[#F4F1FA]"
                    options={participatingTeams.map((t) => ({
                      value: t.teamId,
                      label: t.teamName,
                      subtitle: t.teamTag,
                      keywords: `${t.teamName} ${t.teamTag}`,
                    }))}
                  />
                </div>
              </div>

              <div className="space-y-3 border-t border-[#24242F] pt-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-[#9A96A8]">
                      Series Format (Best Of)
                    </label>
                    <select
                      value={seriesBestOf}
                      onChange={(e) => setSeriesBestOf(e.target.value)}
                      className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1.5 text-xs text-[#F4F1FA]"
                    >
                      <option value="">Auto</option>
                      <option value="1">Bo1</option>
                      <option value="3">Bo3</option>
                      <option value="5">Bo5</option>
                      <option value="7">Bo7</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-[#9A96A8]">
                      Casters (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={seriesCastersText}
                      onChange={(e) => setSeriesCastersText(e.target.value)}
                      placeholder="e.g. Phoenix, KRONOS"
                      className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1.5 text-xs text-[#F4F1FA]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase text-[#C4B5FD]">
                    Per-Map / Game Score &amp; Hero Draft (Picks / Bans)
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setSeriesMaps((prev) => [
                        ...prev,
                        {
                          map:
                            availableMaps[prev.length % availableMaps.length] ??
                            `Game ${prev.length + 1}`,
                          teamA: 0,
                          teamB: 0,
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded border border-[#24242F] bg-[#0F0F15] px-2.5 py-1 text-[11px] font-semibold text-[#F4F1FA]"
                  >
                    <Plus className="h-3 w-3" />
                    Add Map / Game
                  </button>
                </div>
                {seriesMaps.map((sm, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-xl border border-[#24242F] bg-[#0B0B10]/60 p-3"
                  >
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                      <input
                        type="text"
                        list={`map-list-${idx}`}
                        value={sm.map}
                        onChange={(e) => {
                          const next = [...seriesMaps]
                          next[idx] = { ...sm, map: e.target.value }
                          setSeriesMaps(next)
                        }}
                        placeholder="Map (e.g. Golden Turret)"
                        className="col-span-2 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2.5 py-1.5 text-xs text-[#F4F1FA]"
                      />
                      <datalist id={`map-list-${idx}`}>
                        {availableMaps.map((m) => (
                          <option key={m} value={m} />
                        ))}
                      </datalist>
                      <input
                        type="number"
                        min={0}
                        value={sm.teamA}
                        onChange={(e) => {
                          const next = [...seriesMaps]
                          next[idx] = { ...sm, teamA: Number(e.target.value) }
                          setSeriesMaps(next)
                        }}
                        placeholder="A Score"
                        className="rounded-lg border border-[#24242F] bg-[#0F0F15] px-2.5 py-1.5 font-mono text-xs text-[#F4F1FA]"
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
                        placeholder="B Score"
                        className="rounded-lg border border-[#24242F] bg-[#0F0F15] px-2.5 py-1.5 font-mono text-xs text-[#F4F1FA]"
                      />
                      <select
                        value={sm.winner ?? ''}
                        onChange={(e) => {
                          const next = [...seriesMaps]
                          next[idx] = {
                            ...sm,
                            winner: e.target.value
                              ? (e.target.value as 'teamA' | 'teamB' | 'draw')
                              : undefined,
                          }
                          setSeriesMaps(next)
                        }}
                        className="rounded-lg border border-[#24242F] bg-[#0F0F15] px-2 py-1.5 text-xs text-[#F4F1FA]"
                      >
                        <option value="">Winner (auto)</option>
                        <option value="teamA">Team A Won</option>
                        <option value="teamB">Team B Won</option>
                      </select>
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

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={sm.duration ?? ''}
                        onChange={(e) => {
                          const next = [...seriesMaps]
                          next[idx] = { ...sm, duration: e.target.value }
                          setSeriesMaps(next)
                        }}
                        placeholder="Duration (e.g. 23:10)"
                        className="rounded-lg border border-[#24242F] bg-[#0F0F15] px-2.5 py-1.5 font-mono text-xs text-[#F4F1FA]"
                      />
                      <input
                        type="text"
                        value={sm.mvp ?? ''}
                        onChange={(e) => {
                          const next = [...seriesMaps]
                          next[idx] = { ...sm, mvp: e.target.value }
                          setSeriesMaps(next)
                        }}
                        placeholder="Game MVP (e.g. Kielvj)"
                        className="rounded-lg border border-[#24242F] bg-[#0F0F15] px-2.5 py-1.5 text-xs text-[#F4F1FA]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <CodexHeroPicker
                        label="Team A Picks"
                        tone="pick"
                        selected={(sm.draft?.teamAPicks ?? []).filter(Boolean)}
                        heroes={codexHeroes}
                        onChange={(vals) => {
                          const next = [...seriesMaps]
                          next[idx] = {
                            ...sm,
                            draft: { ...sm.draft, teamAPicks: vals },
                          }
                          setSeriesMaps(next)
                        }}
                        placeholder="Search hero from Codex (e.g. Beatrix, Yu Zhong)..."
                      />
                      <CodexHeroPicker
                        label="Team B Picks"
                        tone="pick"
                        selected={(sm.draft?.teamBPicks ?? []).filter(Boolean)}
                        heroes={codexHeroes}
                        onChange={(vals) => {
                          const next = [...seriesMaps]
                          next[idx] = {
                            ...sm,
                            draft: { ...sm.draft, teamBPicks: vals },
                          }
                          setSeriesMaps(next)
                        }}
                        placeholder="Search hero from Codex..."
                      />
                      <CodexHeroPicker
                        label="Team A Bans"
                        tone="ban"
                        selected={(sm.draft?.teamABans ?? []).filter(Boolean)}
                        heroes={codexHeroes}
                        onChange={(vals) => {
                          const next = [...seriesMaps]
                          next[idx] = {
                            ...sm,
                            draft: { ...sm.draft, teamABans: vals },
                          }
                          setSeriesMaps(next)
                        }}
                        placeholder="Search banned hero from Codex..."
                      />
                      <CodexHeroPicker
                        label="Team B Bans"
                        tone="ban"
                        selected={(sm.draft?.teamBBans ?? []).filter(Boolean)}
                        heroes={codexHeroes}
                        onChange={(vals) => {
                          const next = [...seriesMaps]
                          next[idx] = {
                            ...sm,
                            draft: { ...sm.draft, teamBBans: vals },
                          }
                          setSeriesMaps(next)
                        }}
                        placeholder="Search banned hero from Codex..."
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#24242F]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#24242F] bg-[#16161F] text-[10px] font-bold uppercase text-[#C4B5FD]">
                  <tr>
                    <th className="px-3 py-2.5">Team</th>
                    <th className="px-3 py-2.5">Placement (#)</th>
                    <th className="px-3 py-2.5">Elims ({scoringRules.elimPoints} pt/kill)</th>
                    <th className="px-3 py-2.5">Bonus</th>
                    <th className="px-3 py-2.5 text-right">Place Pts</th>
                    <th className="px-3 py-2.5 text-right">Total Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#22222E]">
                  {brRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-6 text-center text-xs text-[#9A96A8]"
                      >
                        No teams assigned to this stage yet. Click the pencil icon on this stage above to assign participating teams.
                      </td>
                    </tr>
                  ) : brRows.map((r, i) => {
                    const preview = scoreBrEntry(
                      r.placement,
                      r.elims,
                      scoringRules,
                      r.bonusPoints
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
                            className="w-20 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1 font-mono text-[#F4F1FA]"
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
                            className="w-20 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1 font-mono text-[#F4F1FA]"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min={-50}
                            max={200}
                            value={r.bonusPoints}
                            onChange={(e) => {
                              const next = [...brRows]
                              next[i] = {
                                ...r,
                                bonusPoints: Number(e.target.value) || 0,
                              }
                              setBrRows(next)
                            }}
                            className="w-20 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1 font-mono text-[#F4F1FA]"
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-[#9A96A8]">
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
            <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#16161F] p-4">
              <p className="text-xs font-bold text-[#C4B5FD]">
                Player Stats for {title}
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {relevantTeamsForStats.map((tm) => (
                  <div
                    key={tm.teamId}
                    className="space-y-1.5 rounded-lg border border-[#24242F] bg-[#0F0F15] p-3"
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
                            className="rounded border border-[#24242F] bg-[#0B0B10] px-2 py-1 font-mono text-[#F4F1FA]"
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
                            className="rounded border border-[#24242F] bg-[#0B0B10] px-2 py-1 font-mono text-[#F4F1FA]"
                            title="Assists"
                          />
                          <label className="flex items-center gap-1 text-[10px] text-[#9A96A8]">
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
      <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#F4F1FA]">
            Recorded Matches ({matches.length})
          </h3>
          {matches.length > 0 && (
            <button
              type="button"
              onClick={onRecalculateStandings}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B2CD9] bg-[#1E1E29] px-3.5 py-2 text-xs font-bold text-[#C4B5FD] hover:bg-[#6B2CD9] hover:text-white"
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
          <p className="text-xs text-[#9A96A8]">No matches scored yet.</p>
        ) : (
          <div className="space-y-2">
            {matches.map((m, idx) => {
              const stage = stages.find((s) => s.id === m.stageId)
              const tA = participatingTeams.find((t) => t.teamId === m.teamAId)
              const tB = participatingTeams.find((t) => t.teamId === m.teamBId)
              return (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#24242F] bg-[#16161F] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#1E1E29] px-2 py-0.5 text-[10px] font-bold text-[#C4B5FD]">
                        #{m.matchNumber}
                      </span>
                      {stage && (
                        <span className="rounded bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold text-white">
                          {stage.name}
                        </span>
                      )}
                      <strong className="text-[#F4F1FA]">{m.title}</strong>
                      {m.mapName && (
                        <span className="text-[#9A96A8]">· {m.mapName}</span>
                      )}
                    </div>
                    {isSeries && tA && tB ? (
                      <p className="mt-1 text-[#9A96A8]">
                        <strong className="text-[#F4F1FA]">{tA.teamTag}</strong>{' '}
                        {m.teamAScore} – {m.teamBScore}{' '}
                        <strong className="text-[#F4F1FA]">{tB.teamTag}</strong>
                      </p>
                    ) : (
                      <p className="mt-1 text-[#9A96A8]">
                        {m.brResults.length} team rows · {m.playerStats.length}{' '}
                        player stat rows
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center overflow-hidden rounded-lg border border-[#24242F] bg-[#0F0F15]">
                      <button
                        type="button"
                        disabled={idx === 0 || reorderingMatches}
                        onClick={() => void onMoveMatch(idx, 'up')}
                        className="p-1.5 text-[#C4B5FD] hover:bg-[#5B2FA3]/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                        title="Move match earlier"
                        aria-label={`Move ${m.title} up`}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === matches.length - 1 || reorderingMatches}
                        onClick={() => void onMoveMatch(idx, 'down')}
                        className="border-l border-[#24242F] p-1.5 text-[#C4B5FD] hover:bg-[#5B2FA3]/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                        title="Move match later"
                        aria-label={`Move ${m.title} down`}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => loadMatchForEdit(m)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2.5 py-1 text-xs font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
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

      {/* Live Public Points Table Preview (BR) */}
      {!isSeries && liveBrStandingsPreview.length > 0 && (
        <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#F4F1FA]">
                Live Public Points Table Preview
              </h3>
              <p className="text-[11px] text-[#9A96A8]">
                {standingsMode === 'manual'
                  ? 'Showing Published Overall Standings'
                  : `Auto-computed across ${matches.length} logged match(es)`}
                {stageLabel.trim() ? ` · ${stageLabel.trim()}` : ''}
              </p>
            </div>
            <span className="rounded bg-[#1E1E29] px-2.5 py-1 text-[10px] font-bold uppercase text-[#C4B5FD]">
              {pointsTableLayout === 'broadcast'
                ? 'Broadcast Sheet'
                : 'Compact Dark'}
            </span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-[#22222E] bg-[#0B0B10]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#22222E] text-[10px] font-bold uppercase text-[#9A96A8]">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">SQUAD</th>
                  <th className="px-2 py-2 text-center">MP</th>
                  <th className="px-2 py-2 text-center">WWCD</th>
                  <th className="px-2 py-2 text-center">ELIMS</th>
                  <th className="px-2 py-2 text-center">PLACE</th>
                  <th className="px-2 py-2 text-center">BONUS</th>
                  <th className="px-3 py-2 text-center text-[#60A5FA]">TOTAL</th>
                  <th className="px-3 py-2 text-center">
                    {lastMatchLabel.trim() || `M${Math.max(matches.length, 1)}`}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D1732]">
                {liveBrStandingsPreview.map((row) => (
                  <tr key={row.teamId}>
                    <td className="px-3 py-2 font-mono font-bold text-[#F4F1FA]">
                      {row.rank}
                    </td>
                    <td className="px-3 py-2 font-bold text-[#F4F1FA]">
                      {row.teamTag}{' '}
                      <span className="font-normal text-[#9A96A8]">
                        ({row.teamName})
                      </span>
                    </td>
                    <td className="px-2 py-2 text-center font-mono text-[#E2DCF2]">
                      {row.matchesPlayed}
                    </td>
                    <td className="px-2 py-2 text-center font-mono text-[#E2DCF2]">
                      {row.wwcd}
                    </td>
                    <td className="px-2 py-2 text-center font-mono text-[#E2DCF2]">
                      {row.elims}
                    </td>
                    <td className="px-2 py-2 text-center font-mono text-[#E2DCF2]">
                      {row.placementPoints}
                    </td>
                    <td className="px-2 py-2 text-center font-mono text-[#E2DCF2]">
                      {row.bonusPoints}
                    </td>
                    <td className="px-3 py-2 text-center font-mono font-black text-[#60A5FA]">
                      {row.totalPoints}
                    </td>
                    <td className="px-3 py-2 text-center font-mono">
                      {row.lastMatchPoints === null ? (
                        <span className="text-[#6E678C]">—</span>
                      ) : (
                        <span
                          className={
                            row.isTopLastMatch
                              ? 'rounded bg-[#F5C542] px-1.5 py-0.5 font-black text-[#1B1406]'
                              : 'text-[#E2DCF2]'
                          }
                        >
                          {row.lastMatchPoints > 0
                            ? `+${row.lastMatchPoints}`
                            : row.lastMatchPoints}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Conclude Tournament & Lock Final Rankings */}
      <div className="space-y-3 rounded-xl border border-[#5B4522] bg-[#16111F] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#FBBF24]" />
              <h3 className="text-sm font-bold text-[#F4F1FA]">
                Conclude Tournament &amp; Finalize Rankings
              </h3>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                  currentStatus === 'completed'
                    ? 'bg-[#123828] text-[#6EE7B7]'
                    : 'bg-[#2E2248] text-[#C4B5FD]'
                }`}
              >
                {currentStatus}
              </span>
            </div>
            <p className="mt-1 max-w-2xl text-xs text-[#9A96A8]">
              After finishing all matches (e.g. 16 matches) or publishing your
              final Overall Points Table, conclude this tournament in 1 click to
              lock `#1..#N` team placements, sync player career stats, and mark
              status as <strong className="text-[#F4F1FA]">completed</strong>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1">
            <label className="mb-1 block text-[10px] font-bold uppercase text-[#9A96A8]">
              Official Source / Proof URL (Optional if already set)
            </label>
            <input
              type="url"
              value={concludeSourceUrl}
              onChange={(e) => setConcludeSourceUrl(e.target.value)}
              placeholder="https://liquipedia.net/..."
              className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
            />
          </div>
          <button
            type="button"
            disabled={concluding || participatingTeams.length === 0}
            onClick={onConcludeTournament}
            className="inline-flex items-center gap-2 rounded-xl bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            {concluding
              ? 'Concluding Tournament...'
              : currentStatus === 'completed'
                ? 'Re-Conclude & Sync Final Placements'
                : 'Conclude Tournament (Mark Completed)'}
          </button>
        </div>

        {concludeMsg && (
          <p className="rounded-lg bg-[#123828] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
            {concludeMsg}
          </p>
        )}
        {concludeErr && (
          <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
            {concludeErr}
          </p>
        )}
      </div>
    </div>
  )
}
