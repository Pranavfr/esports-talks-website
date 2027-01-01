'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FileText, Pencil, Rocket, Trash2 } from 'lucide-react'
import type { GalleryImageItem } from '@esportstalks/backend'
import { isHeadToHeadEngine } from '@esportstalks/backend/engines'
import { GalleryUploadField } from '@/components/gallery-upload-field'
import { ImageUploadField } from '@/components/image-upload-field'
import { ReturnedTaskBanner } from '@/components/returned-task-banner'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { readApiJson } from '@/lib/api-client'
import {
  clearReturnedReviewQueryParam,
  fetchReturnedTaskForPage,
  resubmitReturnedTask,
  type ReturnedReviewTask,
} from '@/lib/returned-task'
import {
  TournamentMatchScorer,
  type StandingsOverrideItem,
} from './tournament-match-scorer'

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
  orgSlug?: string | null
  teamName: string
  teamTag: string
  orgName: string | null
  stageId?: string | null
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
    slug?: string
    seriesSlug?: string | null
    editionYear?: number | null
    name: string
    shortName: string
    tier: string
    status: string
    region?: string
    organizer: string | null
    venue: string | null
    isLan?: boolean
    isOfficialCircuit?: boolean
    isFeatured?: boolean
    prizePoolInr: number
    prizePoolUsd: number
    logoUrl?: string | null
    bannerUrl?: string | null
    galleryUrls?: GalleryImageItem[]
    formatSummary?: string | null
    startsAt?: Date | string | null
    endsAt?: Date | string | null
    sourceUrl: string | null
    liveStreamUrl?: string | null
    peakViewers?: number
    avgViewers?: number
    hoursWatched?: number
    airtimeMinutes?: number
    viewershipSource?: string | null
    verifiedLocked: boolean
    standingsMode?: string
    pointsTableLayout?: string
    pointsTableStageLabel?: string | null
    pointsTableLastMatchLabel?: string | null
    scoringRules: {
      elimPoints: number
      placementPoints: Record<string, number>
    }
  }
  game: {
    id: string
    name: string
    shortName: string
    engineType: string
    mapPool: string[]
  } | null
  stages: {
    id: string
    name: string
    stageType: string
    qualifyCount: number | null
    advancementZones?: {
      fromRank: number
      toRank: number
      label: string
      color: 'emerald' | 'amber' | 'rose' | 'purple' | 'sky'
    }[] | null
    sortOrder: number
  }[]
  standingsOverrides?: StandingsOverrideItem[]
  matches: {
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
    brResults: {
      teamId: string
      placement: number
      placementPoints: number
      elims: number
      bonusPoints?: number
      totalPoints: number
      isWwcd: boolean
    }[]
    playerStats: {
      playerId: string
      teamId: string | null
      elims: number
      assists: number
      damage: number
      isMvp: boolean
    }[]
  }[]
  participatingTeams: {
    participantId: string
    teamId: string
    orgId: string | null
    teamName: string
    teamTag: string
    orgName: string | null
    stageId?: string | null
    seedType: string
    finalPlacement: number | null
    prizeWonInr: number
    prizeWonUsd: number
    circuitPointsEarned: number
    sourceUrl: string | null
    players: PlayerRowState[]
  }[]
  allGameTeams: { id: string; name: string; tag: string; orgId: string | null }[]
  codexHeroes?: {
    id: string
    name: string
    slug: string
    imageUrl: string | null
    subCategory: string | null
  }[]
  allOrgs: { id: string; name: string; shortCode: string }[]
  allGamePlayers: { id: string; ign: string; realName: string | null; role: string; status: string }[]
}

export function TournamentDeskManager({
  desk,
  tiers,
  defaultEditOpen = false,
  canDelete = false,
}: {
  desk: DeskData
  tiers: { id: string; name: string }[]
  defaultEditOpen?: boolean
  canDelete?: boolean
}) {
  const router = useRouter()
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
  const [selectedStageId, setSelectedStageId] = useState<string>('')
  const [addingMsg, setAddingMsg] = useState<string | null>(null)

  // Mass save state
  const [proofUrl, setProofUrl] = useState(desk.tournament.sourceUrl ?? '')
  const [liveStreamUrlVal, setLiveStreamUrlVal] = useState(desk.tournament.liveStreamUrl ?? '')
  const [peakViewersVal, setPeakViewersVal] = useState(desk.tournament.peakViewers ?? 0)
  const [avgViewersVal, setAvgViewersVal] = useState(desk.tournament.avgViewers ?? 0)
  const [hoursWatchedVal, setHoursWatchedVal] = useState(desk.tournament.hoursWatched ?? 0)
  const [airtimeMinutesVal, setAirtimeMinutesVal] = useState(desk.tournament.airtimeMinutes ?? 0)
  const [viewershipSourceVal, setViewershipSourceVal] = useState(
    desk.tournament.viewershipSource ?? ''
  )
  const [savingAll, setSavingAll] = useState(false)
  const [saveMsg, setSaveMsg] = useState<string | null>(null)

  // Metadata & Scoring Rules edit state
  const toDateInput = (val?: Date | string | null) => {
    if (!val) return ''
    const d = new Date(val)
    return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10)
  }
  const [statusVal, setStatusVal] = useState(desk.tournament.status)
  const [tierVal, setTierVal] = useState(desk.tournament.tier)
  const [startsAtVal, setStartsAtVal] = useState(() =>
    toDateInput(desk.tournament.startsAt)
  )
  const [endsAtVal, setEndsAtVal] = useState(() =>
    toDateInput(desk.tournament.endsAt)
  )
  const [verifiedLocked, setVerifiedLocked] = useState(
    desk.tournament.verifiedLocked
  )
  const [showDetailsEditor, setShowDetailsEditor] = useState(defaultEditOpen)
  const [nameVal, setNameVal] = useState(desk.tournament.name)
  const [shortNameVal, setShortNameVal] = useState(desk.tournament.shortName)
  const [slugVal, setSlugVal] = useState(desk.tournament.slug ?? '')
  const [seriesSlugVal, setSeriesSlugVal] = useState(
    desk.tournament.seriesSlug ?? ''
  )
  const [editionYearVal, setEditionYearVal] = useState(
    desk.tournament.editionYear ? String(desk.tournament.editionYear) : ''
  )
  const [regionVal, setRegionVal] = useState(desk.tournament.region ?? 'IN')
  const [organizerVal, setOrganizerVal] = useState(
    desk.tournament.organizer ?? ''
  )
  const [venueVal, setVenueVal] = useState(desk.tournament.venue ?? 'Online')
  const [prizeInrVal, setPrizeInrVal] = useState(desk.tournament.prizePoolInr)
  const [prizeUsdVal, setPrizeUsdVal] = useState(desk.tournament.prizePoolUsd)
  const [logoUrlVal, setLogoUrlVal] = useState(desk.tournament.logoUrl ?? '')
  const [bannerUrlVal, setBannerUrlVal] = useState(
    desk.tournament.bannerUrl ?? ''
  )
  const [galleryUrlsVal, setGalleryUrlsVal] = useState<GalleryImageItem[]>(
    desk.tournament.galleryUrls ?? []
  )
  const [formatSummaryVal, setFormatSummaryVal] = useState(
    desk.tournament.formatSummary ?? ''
  )
  const [isLanVal, setIsLanVal] = useState(Boolean(desk.tournament.isLan))
  const [isOfficialCircuitVal, setIsOfficialCircuitVal] = useState(
    Boolean(desk.tournament.isOfficialCircuit)
  )
  const [isFeaturedVal, setIsFeaturedVal] = useState(
    Boolean(desk.tournament.isFeatured)
  )
  const [standingsModeVal, setStandingsModeVal] = useState<'auto' | 'manual'>(
    desk.tournament.standingsMode === 'manual' ? 'manual' : 'auto'
  )
  const [pointsTableLayoutVal, setPointsTableLayoutVal] = useState<
    'broadcast' | 'compact'
  >(
    desk.tournament.pointsTableLayout === 'compact' ? 'compact' : 'broadcast'
  )
  const [pointsTableStageLabelVal, setPointsTableStageLabelVal] = useState(
    desk.tournament.pointsTableStageLabel ?? ''
  )
  const [pointsTableLastMatchLabelVal, setPointsTableLastMatchLabelVal] =
    useState(desk.tournament.pointsTableLastMatchLabel ?? '')
  const [savingDetails, setSavingDetails] = useState(false)
  const [showScoringEditor, setShowScoringEditor] = useState(false)
  const [elimPts, setElimPts] = useState(
    desk.tournament.scoringRules?.elimPoints ?? 1
  )
  const [placementPtsText, setPlacementPtsText] = useState(() =>
    Object.entries(desk.tournament.scoringRules?.placementPoints ?? { '1': 10, '2': 6, '3': 5 })
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([k, v]) => `${k}:${v}`)
      .join(', ')
  )
  const [metaMsg, setMetaMsg] = useState<string | null>(null)
  const [returnedTask, setReturnedTask] = useState<ReturnedReviewTask | null>(null)
  const [resubmitNote, setResubmitNote] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const task = await fetchReturnedTaskForPage(['tournament'])
      if (!active || !task) return
      const p = task.payload ?? {}
      if (typeof p.slug === 'string') setSlugVal(p.slug)
      if (typeof p.seriesSlug === 'string' || p.seriesSlug === null) {
        setSeriesSlugVal(typeof p.seriesSlug === 'string' ? p.seriesSlug : '')
      }
      if (p.editionYear !== undefined) {
        setEditionYearVal(p.editionYear === null ? '' : String(p.editionYear))
      }
      if (typeof p.name === 'string') setNameVal(p.name)
      if (typeof p.shortName === 'string') setShortNameVal(p.shortName)
      if (typeof p.tier === 'string') setTierVal(p.tier)
      if (typeof p.status === 'string') setStatusVal(p.status)
      if (typeof p.region === 'string') setRegionVal(p.region)
      if (typeof p.organizer === 'string') setOrganizerVal(p.organizer)
      if (typeof p.venue === 'string') setVenueVal(p.venue)
      if (typeof p.prizePoolInr === 'number') setPrizeInrVal(p.prizePoolInr)
      if (typeof p.prizePoolUsd === 'number') setPrizeUsdVal(p.prizePoolUsd)
      if (p.logoUrl !== undefined) {
        setLogoUrlVal(typeof p.logoUrl === 'string' ? p.logoUrl : '')
      }
      if (p.bannerUrl !== undefined) {
        setBannerUrlVal(typeof p.bannerUrl === 'string' ? p.bannerUrl : '')
      }
      if (Array.isArray(p.galleryUrls)) {
        setGalleryUrlsVal(p.galleryUrls as GalleryImageItem[])
      }
      if (p.formatSummary !== undefined) {
        setFormatSummaryVal(typeof p.formatSummary === 'string' ? p.formatSummary : '')
      }
      if (typeof p.isLan === 'boolean') setIsLanVal(p.isLan)
      if (typeof p.isOfficialCircuit === 'boolean') {
        setIsOfficialCircuitVal(p.isOfficialCircuit)
      }
      if (typeof p.isFeatured === 'boolean') setIsFeaturedVal(p.isFeatured)
      if (p.sourceUrl !== undefined) {
        setProofUrl(typeof p.sourceUrl === 'string' ? p.sourceUrl : '')
      }
      if (p.liveStreamUrl === null || typeof p.liveStreamUrl === 'string') {
        setLiveStreamUrlVal(typeof p.liveStreamUrl === 'string' ? p.liveStreamUrl : '')
      }
      if (typeof p.peakViewers === 'number') setPeakViewersVal(p.peakViewers)
      if (typeof p.avgViewers === 'number') setAvgViewersVal(p.avgViewers)
      if (typeof p.hoursWatched === 'number') setHoursWatchedVal(p.hoursWatched)
      if (typeof p.airtimeMinutes === 'number') setAirtimeMinutesVal(p.airtimeMinutes)
      if (p.viewershipSource === null || typeof p.viewershipSource === 'string') {
        setViewershipSourceVal(
          typeof p.viewershipSource === 'string' ? p.viewershipSource : ''
        )
      }
      setReturnedTask(task)
      setResubmitNote('')
      setShowDetailsEditor(true)
    })()
    return () => {
      active = false
    }
  }, [])
  const [activeTab, setActiveTab] = useState<'teams' | 'matches' | 'mass'>(
    'teams'
  )

  // Stand-in picker per team
  const [standInByTeam, setStandInByTeam] = useState<Record<string, string>>({})
  const [showMassPaste, setShowMassPaste] = useState(false)
  const [massPasteText, setMassPasteText] = useState('')

  const alreadyParticipatingOrgIds = new Set(
    teamsState.map((t) => t.orgId).filter(Boolean)
  )

  function toggleOrg(id: string) {
    setSelectedOrgIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  function applyMassPaste() {
    const lines = massPasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
    if (lines.length === 0) return
    let matchedTeams = 0
    let matchedPlayers = 0

    setTeamsState((prev) =>
      prev.map((team) => {
        let updatedTeam = { ...team }
        for (const line of lines) {
          const cols = line
            .split(/[\t,]+/)
            .map((c) => c.trim())
            .filter((c) => c.length > 0)
          if (cols.length < 2) continue
          const token = cols[0].toLowerCase()
          if (
            team.teamTag.toLowerCase() === token ||
            team.teamName.toLowerCase() === token
          ) {
            const rank = Number(cols[1])
            const prize = cols[2] ? Number(cols[2]) : team.prizeWonInr
            const pts = cols[3] ? Number(cols[3]) : team.circuitPointsEarned
            updatedTeam = {
              ...updatedTeam,
              finalPlacement: Number.isFinite(rank) && rank > 0 ? rank : updatedTeam.finalPlacement,
              prizeWonInr: Number.isFinite(prize) ? prize : updatedTeam.prizeWonInr,
              circuitPointsEarned: Number.isFinite(pts) ? pts : updatedTeam.circuitPointsEarned,
            }
            matchedTeams++
          }
        }
        updatedTeam = {
          ...updatedTeam,
          players: updatedTeam.players.map((p) => {
            for (const line of lines) {
              const cols = line
                .split(/[\t,]+/)
                .map((c) => c.trim())
                .filter((c) => c.length > 0)
              if (cols.length < 2) continue
              if (p.ign.toLowerCase() === cols[0].toLowerCase()) {
                const n1 = Number(cols[1])
                const n2 = cols[2] !== undefined ? Number(cols[2]) : NaN
                const n3 = cols[3] !== undefined ? Number(cols[3]) : NaN
                const n4 = cols[4] !== undefined ? Number(cols[4]) : NaN
                matchedPlayers++
                if (cols.length === 2) {
                  return {
                    ...p,
                    elims: Number.isFinite(n1) ? n1 : p.elims,
                  }
                }
                return {
                  ...p,
                  matchesPlayed: Number.isFinite(n1) ? n1 : p.matchesPlayed,
                  elims: Number.isFinite(n2) ? n2 : p.elims,
                  assists: Number.isFinite(n3) ? n3 : p.assists,
                  mvps: Number.isFinite(n4) ? n4 : p.mvps,
                }
              }
            }
            return p
          }),
        }
        return updatedTeam
      })
    )

    setSaveMsg(
      `Applied pasted rows: matched ${matchedTeams} team placement row(s) and ${matchedPlayers} player stat row(s). Review below and click Save All.`
    )
    setShowMassPaste(false)
    setMassPasteText('')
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
        stageId: selectedStageId || null,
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
      setAddingMsg('Removed team from tournament.')
    }
  }

  async function handleChangeTeamStage(teamId: string, newStageId: string) {
    const res = await fetch('/api/tournaments/participant-stage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tournamentId: desk.tournament.id,
        teamId,
        stageId: newStageId || null,
      }),
    })
    if (res.ok) {
      setTeamsState((prev) =>
        prev.map((t) =>
          t.teamId === teamId ? { ...t, stageId: newStageId || null } : t
        )
      )
      setAddingMsg('Updated team stage assignment.')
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

  async function saveTournamentMetadata(successLabel: string) {
    setMetaMsg(null)
    setSavingDetails(true)
    try {
      const placementPoints: Record<string, number> = {}
      for (const pair of placementPtsText.split(',')) {
        const [rankStr, ptsStr] = pair.split(':').map((x) => x.trim())
        const r = Number(rankStr)
        const pts = Number(ptsStr)
        if (Number.isInteger(r) && r >= 1 && !Number.isNaN(pts) && pts >= 0) {
          placementPoints[String(r)] = pts
        }
      }
      const payloadBody = {
        id: desk.tournament.id,
        gameId: desk.tournament.gameId,
        slug: slugVal.trim() || undefined,
        seriesSlug: seriesSlugVal.trim() || null,
        editionYear: editionYearVal ? Number(editionYearVal) : null,
        name: nameVal.trim() || desk.tournament.name,
        shortName: shortNameVal.trim() || desk.tournament.shortName,
        tier: tierVal,
        status: statusVal,
        region: regionVal.trim() || 'IN',
        organizer: organizerVal.trim() || 'EsportsTalks',
        venue: venueVal.trim() || 'Online',
        isLan: isLanVal,
        isOfficialCircuit: isOfficialCircuitVal,
        isFeatured: isFeaturedVal,
        prizePoolInr: Number(prizeInrVal) || 0,
        prizePoolUsd: Number(prizeUsdVal) || 0,
        logoUrl: logoUrlVal.trim() || null,
        bannerUrl: bannerUrlVal.trim() || null,
        galleryUrls: galleryUrlsVal,
        formatSummary: formatSummaryVal.trim() || null,
        startsAt: startsAtVal || null,
        endsAt: endsAtVal || null,
        scoringRules: {
          elimPoints: Number(elimPts) || 0,
          placementPoints:
            Object.keys(placementPoints).length > 0
              ? placementPoints
              : desk.tournament.scoringRules.placementPoints,
        },
        standingsMode: standingsModeVal,
        pointsTableLayout: pointsTableLayoutVal,
        pointsTableStageLabel: pointsTableStageLabelVal.trim() || null,
        pointsTableLastMatchLabel:
          pointsTableLastMatchLabelVal.trim() || null,
        sourceUrl: proofUrl.trim() || desk.tournament.sourceUrl,
        liveStreamUrl: liveStreamUrlVal.trim() || null,
        peakViewers: Math.max(0, Math.round(Number(peakViewersVal) || 0)),
        avgViewers: Math.max(0, Math.round(Number(avgViewersVal) || 0)),
        hoursWatched: Math.max(0, Math.round(Number(hoursWatchedVal) || 0)),
        airtimeMinutes: Math.max(0, Math.round(Number(airtimeMinutesVal) || 0)),
        viewershipSource: viewershipSourceVal.trim() || null,
      }

      if (returnedTask) {
        const res = await resubmitReturnedTask({
          id: returnedTask.id,
          payload: payloadBody,
          sourceUrl: payloadBody.sourceUrl ?? null,
          resubmitNote,
        })
        if (!res.ok) {
          setMetaMsg(res.error ?? 'Failed to resubmit tournament update')
          return
        }
        setReturnedTask(null)
        setResubmitNote('')
        clearReturnedReviewQueryParam()
        setShowDetailsEditor(false)
        setMetaMsg('Tournament changes revised & resubmitted to Review Queue!')
        router.refresh()
        return
      }

      const res = await fetch('/api/tournaments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      })
      const data = (await res.json()) as {
        error?: string
        queued?: boolean
        message?: string
      }
      if (!res.ok) {
        setMetaMsg(data.error ?? 'Failed')
        return
      }
      if (data.queued) {
        setMetaMsg(data.message ?? 'Update queued for Lead Approval.')
        return
      }
      setMetaMsg(successLabel)
      router.refresh()
    } finally {
      setSavingDetails(false)
    }
  }

  async function handleSaveMeta() {
    await saveTournamentMetadata('Tournament schedule & settings saved!')
  }

  async function handlePushDraftToSite(
    targetStatus: 'upcoming' | 'live' | 'completed'
  ) {
    setMetaMsg(null)
    const res = await fetch('/api/tournaments/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: desk.tournament.id,
        status: targetStatus,
      }),
    })
    const parsed = await readApiJson<{
      queued?: boolean
      message?: string
    }>(res, 'Failed to push tournament live')
    if (!parsed.ok) {
      setMetaMsg(parsed.error ?? 'Failed to push tournament live')
      return
    }
    const data = parsed.data ?? {}
    if (data.queued) {
      setMetaMsg(data.message ?? 'Publish request submitted to Review Queue!')
      return
    }
    setStatusVal(targetStatus)
    setMetaMsg(
      `Tournament pushed live to the public site as ${targetStatus.toUpperCase()}!`
    )
    router.refresh()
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

  const orgIdsWithLineup = new Set(
    desk.allGameTeams.map((t) => t.orgId).filter(Boolean)
  )
  const filteredOrgs = desk.allOrgs.filter(
    (o) =>
      orgIdsWithLineup.has(o.id) &&
      (!orgSearch.trim() ||
        o.name.toLowerCase().includes(orgSearch.toLowerCase()) ||
        o.shortCode.toLowerCase().includes(orgSearch.toLowerCase()))
  )

  return (
    <div className="space-y-6">
      {statusVal === 'draft' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-200">
            <FileText className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              <strong>Draft Mode:</strong> This tournament is hidden from the
              public website while you add teams, rosters, and matches.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handlePushDraftToSite('upcoming')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-bold text-white transition hover:bg-emerald-500"
            >
              <Rocket className="h-3.5 w-3.5" />
              <span>Push as Upcoming</span>
            </button>
            <button
              type="button"
              onClick={() => void handlePushDraftToSite('live')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-400/50 bg-[#0F0F15] px-3.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/20"
            >
              <span>Push Live Now</span>
            </button>
          </div>
        </div>
      )}

      {/* Quick Status, Tier & Lock Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={tierVal}
            onChange={(e) => setTierVal(e.target.value)}
            className="rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 py-1.5 text-[#F4F1FA]"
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
            className="h-11 rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 text-sm text-[#F4F1FA]"
          >
            <option value="draft">Draft (Hidden from Site)</option>
            <option value="upcoming">Upcoming</option>
            <option value="live">Live</option>
            <option value="completed">Past (Completed)</option>
          </select>
          <div className="flex items-center gap-1.5">
            <label className="text-[11px] font-semibold text-[#9A96A8]">
              Start
            </label>
            <input
              type="date"
              aria-label="Tournament start date"
              value={startsAtVal}
              onChange={(e) => setStartsAtVal(e.target.value)}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label className="text-[11px] font-semibold text-[#9A96A8]">
              End
            </label>
            <input
              type="date"
              aria-label="Tournament end date"
              value={endsAtVal}
              onChange={(e) => setEndsAtVal(e.target.value)}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveMeta}
            className="h-11 rounded-lg bg-[#6B2CD9] px-4 text-sm font-semibold text-white transition hover:bg-[#5A22BD]"
          >
            Save Schedule &amp; Status
          </button>
          {metaMsg && (
            <span className="text-xs font-semibold text-[#C4B5FD]">{metaMsg}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDetailsEditor((v) => !v)}
            className={`inline-flex h-11 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition ${
              showDetailsEditor
                ? 'border-[#6B2CD9] bg-[#6B2CD9]/25 text-white'
                : 'border-[#24242F] bg-[#16161F] text-[#C4B5FD] hover:border-[#6B2CD9]'
            }`}
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>{showDetailsEditor ? 'Hide Details' : 'Edit Details'}</span>
          </button>
          {!isHeadToHeadEngine(desk.game?.engineType) && (
            <button
              type="button"
              onClick={() => setShowScoringEditor((v) => !v)}
              className="h-11 rounded-lg border border-[#24242F] bg-[#16161F] px-3.5 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
            >
              {showScoringEditor ? 'Hide Points Rules' : 'Scoring Rules'}
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleLock}
            className={`h-11 rounded-lg border px-4 text-xs font-bold transition ${
              verifiedLocked
                ? 'border-[#FFC93C] bg-[#FFC93C] text-[#231048]'
                : 'border-[#24242F] bg-[#0F0F15] text-[#F4F1FA] hover:bg-[#2A2146]'
            }`}
          >
            {verifiedLocked ? 'Verified & Locked (Unlock)' : 'Unlocked (Lock)'}
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={async () => {
                if (!confirm(`Permanently delete tournament "${desk.tournament.name}"? This cannot be undone.`)) return
                const res = await fetch(`/api/tournaments?id=${encodeURIComponent(desk.tournament.id)}`, { method: 'DELETE' })
                if (res.ok) {
                  router.push('/tournaments')
                  router.refresh()
                } else {
                  const data = (await res.json().catch(() => ({}))) as { error?: string }
                  alert(data.error ?? 'Failed to delete tournament')
                }
              }}
              className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-4 text-xs font-bold text-[#FCA5A5] transition hover:bg-[#5B1A29]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Tournament
            </button>
          )}
        </div>
      </div>

      {showDetailsEditor && (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            await saveTournamentMetadata('Tournament details saved!')
          }}
          className="space-y-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-5"
        >
          <ReturnedTaskBanner
            task={returnedTask}
            resubmitNote={resubmitNote}
            onResubmitNoteChange={setResubmitNote}
          />
          <div className="flex items-center justify-between border-b border-[#24242F] pb-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#F4F1FA]">
                Edit Tournament Details
              </h2>
              <p className="text-xs text-[#9A96A8]">
                Update tournament name, slug, organizer, venue, prize pools, logos, banners, and proof URL.
              </p>
            </div>
            <button
              type="submit"
              disabled={savingDetails}
              className="h-10 rounded-lg bg-[#6B2CD9] px-4 text-xs font-bold text-white transition hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {savingDetails ? 'Saving...' : 'Save Tournament Details'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
                Tournament Full Name
              </label>
              <input
                required
                value={nameVal}
                onChange={(e) => setNameVal(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
                Short Name
              </label>
              <input
                required
                value={shortNameVal}
                onChange={(e) => setShortNameVal(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
                URL Slug
              </label>
              <input
                value={slugVal}
                onChange={(e) => setSlugVal(e.target.value)}
                placeholder="e.g. chennai-esports-global-championship"
                className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 font-mono text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
                Series Slug
              </label>
              <input
                value={seriesSlugVal}
                onChange={(e) => setSeriesSlugVal(e.target.value)}
                placeholder="e.g. bmps"
                className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 font-mono text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
                Edition Year
              </label>
              <input
                type="number"
                value={editionYearVal}
                onChange={(e) => setEditionYearVal(e.target.value)}
                placeholder="2026"
                className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
                Organizer
              </label>
              <input
                required
                value={organizerVal}
                onChange={(e) => setOrganizerVal(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
                Venue
              </label>
              <input
                value={venueVal}
                onChange={(e) => setVenueVal(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
                Region
              </label>
              <input
                value={regionVal}
                onChange={(e) => setRegionVal(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
                Prize Pool (INR)
              </label>
              <input
                type="number"
                min={0}
                value={prizeInrVal}
                onChange={(e) => setPrizeInrVal(Number(e.target.value))}
                className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 font-mono text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
                Prize Pool (USD)
              </label>
              <input
                type="number"
                min={0}
                value={prizeUsdVal}
                onChange={(e) => setPrizeUsdVal(Number(e.target.value))}
                className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 font-mono text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
                Official / Proof Source URL
              </label>
              <input
                type="url"
                value={proofUrl}
                onChange={(e) => setProofUrl(e.target.value)}
                placeholder="https://liquipedia.net/..."
                className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <div className="md:col-span-3">
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
                YouTube Live Stream Link (auto-shows on /live when status is Live)
              </label>
              <input
                type="url"
                value={liveStreamUrlVal}
                onChange={(e) => setLiveStreamUrlVal(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... or https://youtube.com/live/..."
                className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <div className="md:col-span-3 rounded-xl border border-[#2C244A] bg-[#0F0B1D] p-3.5">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-[#C4B5FD]">
                Broadcast Viewership
              </p>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">
                    Peak Viewers
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={peakViewersVal}
                    onChange={(e) => setPeakViewersVal(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 font-mono text-xs text-[#F4F1FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">
                    Average Viewers
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={avgViewersVal}
                    onChange={(e) => setAvgViewersVal(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 font-mono text-xs text-[#F4F1FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">
                    Watch Hours
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={hoursWatchedVal}
                    onChange={(e) => setHoursWatchedVal(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 font-mono text-xs text-[#F4F1FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">
                    Airtime (minutes)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={airtimeMinutesVal}
                    onChange={(e) => setAirtimeMinutesVal(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 font-mono text-xs text-[#F4F1FA]"
                  />
                </div>
              </div>
              <div className="mt-3">
                <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">
                  Viewership Source
                </label>
                <input
                  value={viewershipSourceVal}
                  maxLength={80}
                  onChange={(e) => setViewershipSourceVal(e.target.value)}
                  placeholder="e.g. escharts, manual, live_stream"
                  className="h-9 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <ImageUploadField
              label="Tournament Logo (R2)"
              value={logoUrlVal}
              onChange={setLogoUrlVal}
              folder="tournaments"
            />
            <ImageUploadField
              label="Tournament Banner / Poster (R2)"
              value={bannerUrlVal}
              onChange={setBannerUrlVal}
              folder="tournaments"
            />
          </div>

          <GalleryUploadField
            label="Tournament Photo Gallery"
            value={galleryUrlsVal}
            onChange={setGalleryUrlsVal}
            folder="tournaments"
          />

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase text-[#9A96A8]">
              Format Summary
            </label>
            <textarea
              rows={2}
              value={formatSummaryVal}
              onChange={(e) => setFormatSummaryVal(e.target.value)}
              placeholder="e.g. 16 Invited + 16 Qualified Teams across 3 LAN stages..."
              className="w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] p-3 text-xs text-[#F4F1FA]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#2C244A] bg-[#0A0A0F]/60 p-3 md:grid-cols-4">
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">
                Points Table Source
              </label>
              <select
                value={standingsModeVal}
                onChange={(e) =>
                  setStandingsModeVal(e.target.value as 'auto' | 'manual')
                }
                className="h-9 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-2.5 text-xs text-[#F4F1FA]"
              >
                <option value="auto">Auto from Matches</option>
                <option value="manual">Published Overall Summary</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">
                Points Table Loadout
              </label>
              <select
                value={pointsTableLayoutVal}
                onChange={(e) =>
                  setPointsTableLayoutVal(
                    e.target.value as 'broadcast' | 'compact'
                  )
                }
                className="h-9 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-2.5 text-xs text-[#F4F1FA]"
              >
                <option value="broadcast">Broadcast Sheet (White Card)</option>
                <option value="compact">Dark Compact Table</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">
                Broadcast Stage Heading
              </label>
              <input
                value={pointsTableStageLabelVal}
                onChange={(e) => setPointsTableStageLabelVal(e.target.value)}
                placeholder="e.g. GRAND FINALS 2"
                className="h-9 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-2.5 text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">
                Last Match Col Label
              </label>
              <input
                value={pointsTableLastMatchLabelVal}
                onChange={(e) =>
                  setPointsTableLastMatchLabelVal(e.target.value)
                }
                placeholder="e.g. M5 or M16"
                className="h-9 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] px-2.5 text-xs text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-[#F4F1FA]">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isLanVal}
                onChange={(e) => setIsLanVal(e.target.checked)}
                className="h-4 w-4 accent-[#6B2CD9]"
              />
              LAN Event
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isOfficialCircuitVal}
                onChange={(e) => setIsOfficialCircuitVal(e.target.checked)}
                className="h-4 w-4 accent-[#6B2CD9]"
              />
              Official Circuit
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isFeaturedVal}
                onChange={(e) => setIsFeaturedVal(e.target.checked)}
                className="h-4 w-4 accent-[#6B2CD9]"
              />
              Featured on Homepage
            </label>
          </div>
        </form>
      )}

      {showScoringEditor && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-[#C4B5FD]">
              Points Per Elimination
            </label>
            <input
              type="number"
              min={0}
              max={20}
              value={elimPts}
              onChange={(e) => setElimPts(Number(e.target.value))}
              className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-bold text-[#C4B5FD]">
              Placement Points (rank:pts, comma separated)
            </label>
            <div className="flex gap-2">
              <input
                value={placementPtsText}
                onChange={(e) => setPlacementPtsText(e.target.value)}
                className="flex-1 rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <button
                type="button"
                onClick={handleSaveMeta}
                className="rounded-lg bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white"
              >
                Save Rules
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workflow Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#24242F] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('teams')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'teams'
              ? 'bg-[#6B2CD9] text-white'
              : 'border border-[#24242F] bg-[#0F0F15] text-[#9A96A8] hover:text-[#F4F1FA]'
          }`}
        >
          1. Participating Teams ({teamsState.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('matches')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'matches'
              ? 'bg-[#6B2CD9] text-white'
              : 'border border-[#24242F] bg-[#0F0F15] text-[#9A96A8] hover:text-[#F4F1FA]'
          }`}
        >
          2. Match &amp; {isHeadToHeadEngine(desk.game?.engineType) ? 'Series' : 'Lobby'} Scorer ({desk.matches.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mass')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'mass'
              ? 'bg-[#6B2CD9] text-white'
              : 'border border-[#24242F] bg-[#0F0F15] text-[#9A96A8] hover:text-[#F4F1FA]'
          }`}
        >
          3. Mass Placements &amp; Player Kills
        </button>
      </div>

      {activeTab === 'matches' && (
        <TournamentMatchScorer
          tournamentId={desk.tournament.id}
          gameEngineType={desk.game?.engineType ?? 'battle_royale'}
          mapPool={desk.game?.mapPool ?? []}
          scoringRules={desk.tournament.scoringRules}
          initialStages={desk.stages}
          initialMatches={desk.matches}
          allGameTeams={desk.allGameTeams}
          codexHeroes={desk.codexHeroes ?? []}
          tournamentStatus={desk.tournament.status}
          tournamentSourceUrl={desk.tournament.sourceUrl}
          initialStandingsMode={desk.tournament.standingsMode ?? 'auto'}
          initialPointsTableLayout={
            desk.tournament.pointsTableLayout ?? 'broadcast'
          }
          initialPointsTableStageLabel={
            desk.tournament.pointsTableStageLabel ?? null
          }
          initialPointsTableLastMatchLabel={
            desk.tournament.pointsTableLastMatchLabel ?? null
          }
          initialStandingsOverrides={desk.standingsOverrides ?? []}
          participatingTeams={Array.from(
            new Map(teamsState.map((t) => [t.teamId, t])).values()
          ).map((t) => ({
            teamId: t.teamId,
            teamName: t.teamName,
            teamTag: t.teamTag,
            stageId: t.stageId ?? null,
            players: t.players.map((p) => ({
              playerId: p.playerId,
              ign: p.ign,
              role: p.role,
            })),
          }))}
          onTeamStageUpdated={(teamId, newStageId) => {
            setTeamsState((prev) =>
              prev.map((t) =>
                t.teamId === teamId ? { ...t, stageId: newStageId || null } : t
              )
            )
          }}
        />
      )}

      {/* Step 1: Bulk Add Participating Orgs / Teams */}
      {activeTab === 'teams' && (
      <div className="space-y-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#F4F1FA]">
              Step 1 · Add Participating Organizations / Teams ({desk.game?.shortName})
            </h2>
            <p className="text-[11px] text-[#9A96A8]">
              Select organizations or teams competing in this tournament. Players
              from each organization in {desk.game?.shortName} load automatically
              below.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {desk.stages.length > 0 && (
              <select
                value={selectedStageId}
                onChange={(e) => setSelectedStageId(e.target.value)}
                className="rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 py-1.5 text-xs text-[#F4F1FA]"
                title="Assign selected teams to a tournament stage"
              >
                <option value="">All / General Stage</option>
                {desk.stages.map((st) => (
                  <option key={st.id} value={st.id}>
                    Stage: {st.name}
                  </option>
                ))}
              </select>
            )}
            <select
              value={seedType}
              onChange={(e) =>
                setSeedType(e.target.value as 'qualified' | 'invited')
              }
              className="rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 py-1.5 text-xs text-[#F4F1FA]"
            >
              <option value="qualified">Qualified</option>
              <option value="invited">Invited</option>
            </select>
            <button
              type="button"
              onClick={handleBulkAdd}
              className="rounded-xl bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white hover:bg-[#5A22BD]"
            >
              + Add Selected ({selectedOrgIds.length + selectedTeamIds.length})
            </button>
          </div>
        </div>

        <input
          value={orgSearch}
          onChange={(e) => setOrgSearch(e.target.value)}
          placeholder="Filter organizations..."
          className="w-full max-w-sm rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 py-1.5 text-xs text-[#F4F1FA]"
        />

        {filteredOrgs.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#24242F] bg-[#0A0A0F] p-6 text-center text-xs text-[#9A96A8]">
            No organizations have a {desk.game?.shortName ?? 'game'} lineup yet.
            Add this game under <strong>Organizations</strong> first.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {filteredOrgs.map((o) => {
              const existingTeam = teamsState.find((t) => t.orgId === o.id)
              const added = Boolean(existingTeam)
              const checked = selectedOrgIds.includes(o.id)
              const assignedStage = existingTeam?.stageId
                ? desk.stages.find((s) => s.id === existingTeam.stageId)?.name
                : null
              return (
                <label
                  key={o.id}
                  title={added ? 'Click to unselect & remove from tournament' : 'Select to add'}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs transition ${
                    added
                      ? 'border-[#12694A] bg-[#123828] text-[#6EE7B7] hover:border-rose-400/60 hover:bg-rose-950/50 hover:text-rose-200'
                      : checked
                        ? 'border-[#6B2CD9] bg-[#6B2CD9] text-white'
                        : 'border-[#24242F] bg-[#0F0F15] text-[#F4F1FA] hover:bg-[#2A2146]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={added || checked}
                    onChange={() => {
                      if (existingTeam) {
                        void handleRemoveTeam(existingTeam.teamId)
                      } else {
                        toggleOrg(o.id)
                      }
                    }}
                  />
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {o.name} [{o.shortCode}]
                    {assignedStage && (
                      <span className="ml-1 text-[10px] font-normal text-amber-300">
                        · {assignedStage}
                      </span>
                    )}
                  </span>
                </label>
              )
            })}
          </div>
        )}

        {addingMsg && <p className="text-xs text-[#C4B5FD]">{addingMsg}</p>}
      </div>
      )}

      {/* Step 3: Mass Update Positions & Player Kills */}
      {activeTab === 'mass' && (
      <form onSubmit={handleMassSave} className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-5">
          <div className="min-w-[260px] flex-1">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
              Tournament Verification / Proof URL (Applies to entire batch)
            </label>
            <input
              required
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              placeholder="https://liquipedia.net/... or official broadcast/standings link"
              className="h-11 w-full rounded-lg border border-[#24242F] bg-[#0F0F15] px-3.5 text-sm text-[#F4F1FA] placeholder-[#8B82A8]"
            />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <button
              type="button"
              onClick={() => setShowMassPaste((v) => !v)}
              disabled={teamsState.length === 0}
              className="h-11 rounded-lg border border-[#24242F] bg-[#16161F] px-3.5 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] disabled:opacity-50"
            >
              {showMassPaste ? 'Hide CSV Paste' : 'Paste CSV / Sheets'}
            </button>
            <button
              type="button"
              onClick={() =>
                setTeamsState((prev) =>
                  [...prev].sort(
                    (a, b) => (a.finalPlacement ?? 999) - (b.finalPlacement ?? 999)
                  )
                )
              }
              disabled={teamsState.length === 0}
              className="h-11 rounded-lg border border-[#24242F] bg-[#16161F] px-3.5 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] disabled:opacity-50"
            >
              Sort by Rank
            </button>
            <button
              type="submit"
              disabled={savingAll || teamsState.length === 0}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white transition hover:bg-[#5A22BD] disabled:opacity-50"
            >
              {savingAll
                ? 'Saving All...'
                : 'Save All Positions & Player Kills'}
            </button>
          </div>
        </div>
        {showMassPaste && (
          <div className="space-y-2 rounded-xl border border-[#2E2E3D] bg-[#0F0F15] p-4">
            <p className="text-xs font-semibold text-[#C4B5FD]">
              Paste team placements (`TEAM_TAG, rank, prize_inr, circuit_pts`) or
              player stats (`PLAYER_IGN, kills` or `PLAYER_IGN, matches, kills, assists, mvps`) — one row per line:
            </p>
            <textarea
              rows={5}
              value={massPasteText}
              onChange={(e) => setMassPasteText(e.target.value)}
              placeholder={"SOUL, 1, 2500000, 100\nGODL, 2, 1200000, 75\nJonathan, 24, 42, 11, 2\nManya, 24, 28, 18, 1"}
              className="w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] p-3 font-mono text-xs text-[#F4F1FA]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowMassPaste(false)}
                className="h-9 rounded-lg border border-[#24242F] px-3 text-xs font-semibold text-[#9A96A8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyMassPaste}
                className="h-9 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white hover:bg-[#5A22BD]"
              >
                Apply Pasted Rows
              </button>
            </div>
          </div>
        )}
        {saveMsg && (
          <p className="rounded-xl border border-[#6B2CD9] bg-[#16161F] px-4 py-2 text-xs font-semibold text-[#F4F1FA]">
            {saveMsg}
          </p>
        )}

        {teamsState.length === 0 ? (
          <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-8 text-center text-sm text-[#9A96A8]">
            No participating teams added yet. Select organizations above and
            click <strong>+ Add Selected</strong> to populate the mass-update
            table.
          </div>
        ) : (
          <div className="space-y-4">
            {teamsState.map((team, teamIdx) => (
              <div
                key={team.teamId}
                className="overflow-hidden rounded-xl border border-[#24242F] bg-[#0F0F15]"
              >
                {/* Team Position & Prize Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#24242F] bg-[#16161F] p-4">
                  <div>
                    <p className="text-sm font-black text-[#F4F1FA]">
                      {team.teamName}{' '}
                      <span className="font-mono text-xs text-[#C4B5FD]">
                        [{team.teamTag}]
                      </span>
                    </p>
                    <p className="text-[11px] text-[#9A96A8]">
                      {team.players.length} player(s) loaded from{' '}
                      {team.orgName ?? team.teamName} in {desk.game?.shortName}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <label className="flex items-center gap-1 text-[#F4F1FA]">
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
                        className="w-16 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2 py-1 font-mono text-[#F4F1FA]"
                      />
                    </label>

                    <label className="flex items-center gap-1 text-[#F4F1FA]">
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
                        className="w-24 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2 py-1 font-mono text-[#F4F1FA]"
                      />
                    </label>

                    <label className="flex items-center gap-1 text-[#F4F1FA]">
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
                        className="w-20 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2 py-1 font-mono text-[#F4F1FA]"
                      />
                    </label>

                    {desk.stages.length > 0 && (
                      <label className="flex items-center gap-1 text-[#F4F1FA]">
                        Stage
                        <select
                          value={team.stageId ?? ''}
                          onChange={(e) =>
                            void handleChangeTeamStage(team.teamId, e.target.value)
                          }
                          className="rounded-lg border border-[#24242F] bg-[#0F0F15] px-2 py-1 text-xs text-[#F4F1FA]"
                        >
                          <option value="">All / General</option>
                          {desk.stages.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRemoveTeam(team.teamId)}
                      className="rounded-lg border border-[#7F1D1D] px-2.5 py-1 text-[11px] font-semibold text-[#FCA5A5] hover:bg-[#3A121B]"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {/* Auto-loaded Players Kills Matrix */}
                <div className="overflow-x-auto p-3">
                  {team.players.length === 0 ? (
                    <p className="px-2 py-2 text-xs text-[#9A96A8]">
                      No players linked to this organization in{' '}
                      {desk.game?.shortName} yet. Add players in{' '}
                      <Link
                        href={
                          team.orgSlug
                            ? `/orgs/${team.orgSlug}`
                            : team.orgId
                              ? `/orgs/${team.orgId}`
                              : `/players`
                        }
                        className="text-[#C4B5FD] underline"
                      >
                        Organization / Players
                      </Link>{' '}
                      or pick a stand-in below.
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="text-[10px] font-bold uppercase tracking-wider text-[#9A96A8]">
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
                      <tbody className="divide-y divide-[#22222E]">
                        {team.players.map((p, pIdx) => (
                          <tr key={p.playerId}>
                            <td className="px-2 py-2 font-bold text-[#F4F1FA]">
                              <Link
                                href={`/players/${p.playerId}`}
                                className="hover:text-[#D8B4FE]"
                              >
                                {p.ign}
                              </Link>
                            </td>
                            <td className="px-2 py-2 text-[#9A96A8]">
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
                                className="w-20 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2 py-1 font-mono text-[#F4F1FA]"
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
                                className="w-20 rounded-lg border border-[#6B2CD9] bg-[#0F0F15] px-2 py-1 font-mono font-bold text-[#F4F1FA]"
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
                                className="w-20 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2 py-1 font-mono text-[#F4F1FA]"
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
                                className="w-24 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2 py-1 font-mono text-[#F4F1FA]"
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
                                className="w-16 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2 py-1 font-mono text-[#F4F1FA]"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {/* Quick Add Stand-in / Substitute Player */}
                  {desk.allGamePlayers.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[#24242F] pt-2 text-xs">
                      <div className="min-w-[200px] flex-1">
                        <SearchableSelect
                          value={
                            standInByTeam[team.teamId] ||
                            desk.allGamePlayers[0]?.id ||
                            ''
                          }
                          onChange={(pid) =>
                            setStandInByTeam((prev) => ({
                              ...prev,
                              [team.teamId]: pid,
                            }))
                          }
                          ariaLabel="Select stand-in player"
                          searchPlaceholder="Search player IGN or role..."
                          className="h-9 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2.5 text-xs text-[#F4F1FA]"
                          options={desk.allGamePlayers.map((gp) => ({
                            value: gp.id,
                            label: gp.ign,
                            subtitle: gp.role,
                            keywords: `${gp.ign} ${gp.role}`,
                          }))}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => addStandInPlayer(teamIdx)}
                        className="rounded-lg border border-[#6B2CD9] bg-[#6B2CD9] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#6B2CD9]"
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
      )}
    </div>
  )
}
