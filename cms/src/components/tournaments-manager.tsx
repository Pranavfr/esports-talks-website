'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Search,
  Trophy,
  Award,
  Crosshair,
  Trash2,
  Rocket,
  FileText,
} from 'lucide-react'
import { readApiJson } from '@/lib/api-client'
import { MatchEntryEditor } from './match-entry-editor'
import { ArchivedEntitiesButton } from '@/components/archived-entities-button'
import { GalleryUploadField } from '@/components/gallery-upload-field'
import { ImageUploadField } from '@/components/image-upload-field'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { ReturnedTaskBanner } from '@/components/returned-task-banner'
import {
  clearReturnedReviewQueryParam,
  fetchReturnedTaskForPage,
  resubmitReturnedTask,
  type ReturnedReviewTask,
} from '@/lib/returned-task'
import type { DemoTournament, DemoTeam, GalleryImageItem } from '@esportstalks/backend'

interface GameOption {
  id: string
  name: string
  shortName: string
  slug: string
  engineType: string
  mapPool: string[]
}

interface TierOption {
  id: string
  name: string
  shortLabel: string
  badgeColor: string
}

interface TournamentSummary {
  id: string
  gameId: string
  gameName: string
  name: string
  shortName: string
  tier: string
  status: string
  seriesSlug?: string | null
  organizer: string | null
  venue: string | null
  prizePoolInr: number
  prizePoolUsd?: number
  isLan?: boolean
  isOfficialCircuit?: boolean
  sourceUrl?: string | null
  logoUrl?: string | null
  bannerUrl?: string | null
  editionYear: number | null
  participantCount: number
}

export function TournamentsManager({
  initialTournaments,
  games,
  tiers,
  teams,
  matchEntryTournaments,
  defaultGameId,
  allowedGameIds = null,
  canArchive = false,
  canDelete = false,
}: {
  initialTournaments: TournamentSummary[]
  games: GameOption[]
  tiers: TierOption[]
  teams: DemoTeam[]
  matchEntryTournaments: DemoTournament[]
  defaultGameId?: string
  allowedGameIds?: string[] | null
  canArchive?: boolean
  canDelete?: boolean
}) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'list' | 'placements' | 'scorer'>(
    'list'
  )
  const [tournaments, setTournaments] = useState(initialTournaments)
  const [search, setSearch] = useState('')
  const [gameFilter, setGameFilter] = useState(defaultGameId || 'all')
  const [tierFilter, setTierFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [yearFilter, setYearFilter] = useState('all')
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [creatingMode, setCreatingMode] = useState<'draft' | 'publish' | null>(null)
  const creating = creatingMode !== null
  const [publishingId, setPublishingId] = useState<string | null>(null)
  const [publishTargetMap, setPublishTargetMap] = useState<
    Record<string, 'upcoming' | 'live' | 'completed'>
  >({})
  const [listNotice, setListNotice] = useState<{
    ok: boolean
    text: string
  } | null>(null)

  const editableGames = allowedGameIds
    ? games.filter((g) => allowedGameIds.includes(g.id))
    : games

  const [gameId, setGameId] = useState(
    defaultGameId || editableGames[0]?.id || games[0]?.id || ''
  )
  const [name, setName] = useState('')
  const [shortName, setShortName] = useState('')
  const [tier, setTier] = useState(tiers[0]?.name ?? 'S-Tier')
  const [status, setStatus] = useState<
    'draft' | 'upcoming' | 'live' | 'completed'
  >('completed')
  const [seriesSlug, setSeriesSlug] = useState('')
  const [editionYear, setEditionYear] = useState(2026)
  const [organizer, setOrganizer] = useState('')
  const [venue, setVenue] = useState('Online')
  const [prizePoolInr, setPrizePoolInr] = useState(0)
  const [prizePoolUsd, setPrizePoolUsd] = useState(0)
  const [isLan, setIsLan] = useState(false)
  const [isOfficialCircuit, setIsOfficialCircuit] = useState(false)
  const [logoUrl, setLogoUrl] = useState('')
  const [bannerUrl, setBannerUrl] = useState('')
  const [galleryUrls, setGalleryUrls] = useState<GalleryImageItem[]>([])
  const [sourceUrl, setSourceUrl] = useState('')
  const [liveStreamUrl, setLiveStreamUrl] = useState('')
  const [peakViewers, setPeakViewers] = useState(0)
  const [avgViewers, setAvgViewers] = useState(0)
  const [hoursWatched, setHoursWatched] = useState(0)
  const [airtimeMinutes, setAirtimeMinutes] = useState(0)
  const [viewershipSource, setViewershipSource] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [returnedTask, setReturnedTask] = useState<ReturnedReviewTask | null>(null)
  const [resubmitNote, setResubmitNote] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const task = await fetchReturnedTaskForPage(['tournament'])
      if (!active || !task) return
      const p = task.payload ?? {}
      if (typeof p.gameId === 'string') setGameId(p.gameId)
      setName(typeof p.name === 'string' ? p.name : '')
      setShortName(typeof p.shortName === 'string' ? p.shortName : '')
      if (typeof p.tier === 'string') setTier(p.tier)
      if (
        p.status === 'draft' ||
        p.status === 'upcoming' ||
        p.status === 'live' ||
        p.status === 'completed'
      ) {
        setStatus(p.status)
      }
      setSeriesSlug(typeof p.seriesSlug === 'string' ? p.seriesSlug : '')
      if (typeof p.editionYear === 'number') setEditionYear(p.editionYear)
      setOrganizer(typeof p.organizer === 'string' ? p.organizer : '')
      setVenue(typeof p.venue === 'string' ? p.venue : 'Online')
      if (typeof p.prizePoolInr === 'number') setPrizePoolInr(p.prizePoolInr)
      if (typeof p.prizePoolUsd === 'number') setPrizePoolUsd(p.prizePoolUsd)
      setIsLan(Boolean(p.isLan))
      setIsOfficialCircuit(Boolean(p.isOfficialCircuit))
      setLogoUrl(typeof p.logoUrl === 'string' ? p.logoUrl : '')
      setBannerUrl(typeof p.bannerUrl === 'string' ? p.bannerUrl : '')
      setGalleryUrls(
        Array.isArray(p.galleryUrls)
          ? (p.galleryUrls as GalleryImageItem[])
          : []
      )
      setSourceUrl(
        typeof p.sourceUrl === 'string'
          ? p.sourceUrl
          : (task.sourceUrl ?? '')
      )
      setReturnedTask(task)
      setResubmitNote('')
      setMsg(null)
      setCreateModalOpen(true)
    })()
    return () => {
      active = false
    }
  }, [])

  // Past tournament final placement form
  const scopedTournaments = allowedGameIds
    ? tournaments.filter((t) => allowedGameIds.includes(t.gameId))
    : tournaments
  const [plTournamentId, setPlTournamentId] = useState(
    scopedTournaments[0]?.id ?? tournaments[0]?.id ?? ''
  )
  const selectedPlTournament = tournaments.find((t) => t.id === plTournamentId)
  const plGameTeams = teams.filter(
    (tm) => !selectedPlTournament || tm.gameId === selectedPlTournament.gameId
  )
  const [plTeamId, setPlTeamId] = useState(plGameTeams[0]?.id ?? '')
  const [plRank, setPlRank] = useState(1)
  const [plPrizeInr, setPlPrizeInr] = useState(0)
  const [plCircuitPts, setPlCircuitPts] = useState(0)
  const [plSourceUrl, setPlSourceUrl] = useState('')
  const [plMsg, setPlMsg] = useState<string | null>(null)

  const statusCounts = useMemo(() => {
    let draft = 0
    let live = 0
    let upcoming = 0
    let completed = 0
    for (const t of tournaments) {
      if (t.status === 'draft') draft += 1
      else if (t.status === 'live') live += 1
      else if (t.status === 'upcoming') upcoming += 1
      else completed += 1
    }
    return { total: tournaments.length, draft, live, upcoming, completed }
  }, [tournaments])

  const editionYears = useMemo(() => {
    const set = new Set<number>()
    for (const t of tournaments) {
      if (t.editionYear) set.add(t.editionYear)
    }
    return Array.from(set).sort((a, b) => b - a)
  }, [tournaments])

  const filteredTournaments = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tournaments.filter((t) => {
      if (gameFilter !== 'all' && t.gameId !== gameFilter) return false
      if (tierFilter !== 'all' && t.tier !== tierFilter) return false
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (yearFilter !== 'all' && String(t.editionYear ?? '') !== yearFilter)
        return false
      if (!q) return true
      return (
        t.name.toLowerCase().includes(q) ||
        t.shortName.toLowerCase().includes(q) ||
        t.gameName.toLowerCase().includes(q) ||
        (t.organizer ?? '').toLowerCase().includes(q) ||
        (t.venue ?? '').toLowerCase().includes(q)
      )
    })
  }, [tournaments, search, gameFilter, tierFilter, statusFilter, yearFilter])

  const hasFilters =
    Boolean(search.trim()) ||
    gameFilter !== 'all' ||
    tierFilter !== 'all' ||
    statusFilter !== 'all' ||
    yearFilter !== 'all'

  async function submitTournament(targetStatus?: 'draft') {
    const effectiveStatus = targetStatus ?? status
    const isDraft = effectiveStatus === 'draft'
    const cleanName = name.trim()
    if (cleanName.length < 3) {
      setMsg('Tournament name must be at least 3 characters.')
      return
    }
    const cleanShort =
      shortName.trim() || (isDraft ? cleanName.slice(0, 32).trim() : '')
    if (cleanShort.length < 2) {
      setMsg('Short name must be at least 2 characters.')
      return
    }
    const cleanOrganizer = organizer.trim() || (isDraft ? 'TBD' : '')
    if (cleanOrganizer.length < 2) {
      setMsg('Organizer is required.')
      return
    }

    setCreatingMode(isDraft ? 'draft' : 'publish')
    setMsg(null)
    setListNotice(null)
    try {
      const payloadBody = {
        ...(typeof returnedTask?.payload?.id === 'string'
          ? { id: returnedTask.payload.id }
          : returnedTask?.entityId
            ? { id: returnedTask.entityId }
            : {}),
        gameId,
        name: cleanName,
        shortName: cleanShort,
        tier,
        status: effectiveStatus,
        seriesSlug: seriesSlug || null,
        editionYear,
        organizer: cleanOrganizer,
        venue: venue.trim() || 'Online',
        prizePoolInr,
        prizePoolUsd,
        isLan,
        isOfficialCircuit,
        logoUrl: logoUrl || null,
        bannerUrl: bannerUrl || null,
        galleryUrls,
        sourceUrl,
        liveStreamUrl: liveStreamUrl.trim() || null,
        peakViewers: Math.max(0, Math.round(Number(peakViewers) || 0)),
        avgViewers: Math.max(0, Math.round(Number(avgViewers) || 0)),
        hoursWatched: Math.max(0, Math.round(Number(hoursWatched) || 0)),
        airtimeMinutes: Math.max(0, Math.round(Number(airtimeMinutes) || 0)),
        viewershipSource: viewershipSource.trim() || null,
      }

      if (returnedTask) {
        const res = await resubmitReturnedTask({
          id: returnedTask.id,
          payload: payloadBody,
          sourceUrl: sourceUrl || returnedTask.sourceUrl || null,
          resubmitNote,
        })
        if (!res.ok) {
          setMsg(res.error ?? 'Failed to resubmit tournament')
          return
        }
        setReturnedTask(null)
        setResubmitNote('')
        clearReturnedReviewQueryParam()
        setCreateModalOpen(false)
        router.refresh()
        return
      }

      const res = await fetch('/api/tournaments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      })
      const parsed = await readApiJson<{
        queued?: boolean
        message?: string
        tournament?: TournamentSummary
      }>(res, 'Failed to save tournament')
      if (!parsed.ok) {
        setMsg(parsed.error ?? 'Failed to save tournament')
        return
      }
      const data = parsed.data ?? {}
      if (data.queued) {
        setMsg(
          data.message ??
            'Submitted to Review Queue! A Lead will approve it to go live.'
        )
        return
      }
      if (!data.tournament) {
        setMsg('Failed to save tournament')
        return
      }
      const g = games.find((x) => x.id === gameId)
      setTournaments((prev) => [
        {
          ...data.tournament!,
          gameName: g?.shortName ?? 'Game',
          participantCount: 0,
        },
        ...prev,
      ])
      setListNotice({
        ok: true,
        text:
          effectiveStatus === 'draft'
            ? `Saved "${cleanName}" as Draft (hidden from public site).`
            : `Created "${cleanName}" (${effectiveStatus}).`,
      })
      setName('')
      setShortName('')
      setLogoUrl('')
      setBannerUrl('')
      setGalleryUrls([])
      setSourceUrl('')
      setCreateModalOpen(false)
      router.refresh()
    } finally {
      setCreatingMode(null)
    }
  }

  async function onCreateTournament(e: React.FormEvent) {
    e.preventDefault()
    await submitTournament()
  }

  async function handlePublishTournamentDraft(
    t: TournamentSummary,
    targetStatus: 'upcoming' | 'live' | 'completed'
  ) {
    setPublishingId(t.id)
    setListNotice(null)
    try {
      const res = await fetch('/api/tournaments/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: t.id, status: targetStatus }),
      })
      const parsed = await readApiJson<{
        queued?: boolean
        message?: string
        tournament?: TournamentSummary
      }>(res, `Failed to push "${t.name}" to the site.`)
      if (!parsed.ok) {
        setListNotice({
          ok: false,
          text: parsed.error ?? `Failed to push "${t.name}" to the site.`,
        })
        return
      }
      const data = parsed.data ?? {}
      if (data.queued) {
        setListNotice({
          ok: true,
          text:
            data.message ??
            `Submitted "${t.name}" publish request to Review Queue!`,
        })
        return
      }
      setTournaments((prev) =>
        prev.map((row) =>
          row.id === t.id ? { ...row, status: targetStatus } : row
        )
      )
      setListNotice({
        ok: true,
        text: `Pushed "${t.name}" directly to the public site as ${targetStatus.toUpperCase()}!`,
      })
      router.refresh()
    } finally {
      setPublishingId(null)
    }
  }

  async function onAddPlacement(e: React.FormEvent) {
    e.preventDefault()
    setPlMsg(null)
    const res = await fetch('/api/tournaments/placement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tournamentId: plTournamentId,
        teamId: plTeamId,
        finalPlacement: Number(plRank),
        prizeWonInr: Number(plPrizeInr),
        circuitPointsEarned: Number(plCircuitPts),
        sourceUrl: plSourceUrl,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setPlMsg(
      res.ok ? 'Placement & prize recorded with proof!' : data.error ?? 'Failed'
    )
  }

  return (
    <div className="space-y-6">
      {/* Tab Bar + Create CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#24242F] bg-[#0F0F15] px-6 py-2">
        <div className="flex flex-wrap items-center gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className={`relative flex h-14 items-center gap-2 text-sm font-semibold transition ${
              activeTab === 'list'
                ? 'text-[#F4F1FA]'
                : 'text-[#9A96A8] hover:text-[#F4F1FA]'
            }`}
          >
            <Trophy className="h-4 w-4" />
            <span>Tournaments</span>
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                activeTab === 'list'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'bg-[#16161F] text-[#9A96A8]'
              }`}
            >
              {tournaments.length}
            </span>
            {activeTab === 'list' && (
              <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#6B2CD9]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('placements')}
            className={`relative flex h-14 items-center gap-2 text-sm font-semibold transition ${
              activeTab === 'placements'
                ? 'text-[#F4F1FA]'
                : 'text-[#9A96A8] hover:text-[#F4F1FA]'
            }`}
          >
            <Award className="h-4 w-4" />
            <span>Past Placements</span>
            {activeTab === 'placements' && (
              <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#6B2CD9]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('scorer')}
            className={`relative flex h-14 items-center gap-2 text-sm font-semibold transition ${
              activeTab === 'scorer'
                ? 'text-[#F4F1FA]'
                : 'text-[#9A96A8] hover:text-[#F4F1FA]'
            }`}
          >
            <Crosshair className="h-4 w-4" />
            <span>Live Match Scorer</span>
            {activeTab === 'scorer' && (
              <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#6B2CD9]" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 py-2">
          {canArchive && <ArchivedEntitiesButton entityType="tournament" />}
          <button
            type="button"
            onClick={() => {
              setMsg(null)
              setCreateModalOpen(true)
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white transition hover:bg-[#5A22BD]"
          >
            <Plus className="h-4 w-4" />
            <span>Create Tournament</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Tournaments Grid */}
      {activeTab === 'list' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:px-5">
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A96A8]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tournament, organizer, venue, or game..."
                  className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pl-10 pr-4 text-xs text-[#F4F1FA]"
                />
              </div>

              <div className="w-full sm:w-44">
                <SearchableSelect
                  value={gameFilter}
                  onChange={setGameFilter}
                  ariaLabel="Filter tournaments by game"
                  searchPlaceholder="Search game..."
                  className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
                  options={[
                    { value: 'all', label: 'All Games' },
                    ...editableGames.map((g) => ({
                      value: g.id,
                      label: g.shortName,
                      subtitle: g.name,
                      keywords: `${g.shortName} ${g.name}`,
                    })),
                  ]}
                />
              </div>

              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              >
                <option value="all">All Tiers</option>
                {tiers.map((tr) => (
                  <option key={tr.id} value={tr.name}>
                    {tr.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              >
                <option value="all">All Statuses</option>
                <option value="draft">Drafts ({statusCounts.draft})</option>
                <option value="live">Live ({statusCounts.live})</option>
                <option value="upcoming">Upcoming ({statusCounts.upcoming})</option>
                <option value="completed">Completed ({statusCounts.completed})</option>
              </select>

              {editionYears.length > 0 && (
                <select
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
                >
                  <option value="all">All Years</option>
                  {editionYears.map((yr) => (
                    <option key={yr} value={String(yr)}>
                      {yr}
                    </option>
                  ))}
                </select>
              )}

              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setGameFilter('all')
                    setTierFilter('all')
                    setStatusFilter('all')
                    setYearFilter('all')
                  }}
                  className="h-10 rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>

            <span className="rounded-md bg-[#16161F] px-3 py-2 font-mono text-xs font-semibold text-[#9A96A8]">
              {filteredTournaments.length} tournaments
            </span>
          </div>

          {/* Quick Status / Draft Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: 'all', label: 'All Events', count: statusCounts.total },
                  { key: 'draft', label: 'Drafts', count: statusCounts.draft },
                  { key: 'live', label: 'Live', count: statusCounts.live },
                  { key: 'upcoming', label: 'Upcoming', count: statusCounts.upcoming },
                  { key: 'completed', label: 'Completed', count: statusCounts.completed },
                ] as const
              ).map((pill) => {
                const active = statusFilter === pill.key
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setStatusFilter(pill.key)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? pill.key === 'draft'
                          ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                          : 'border-[#6B2CD9] bg-[#6B2CD9] text-white'
                        : 'border-[#24242F] bg-[#0F0F15] text-[#9A96A8] hover:border-[#6B2CD9] hover:text-white'
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active ? 'bg-black/25 text-white' : 'bg-[#16161F] text-[#C4B5FD]'
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                )
              })}
            </div>
            {listNotice && (
              <span
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  listNotice.ok
                    ? 'bg-[#123828] text-[#6EE7B7]'
                    : 'bg-[#3A121B] text-[#FCA5A5]'
                }`}
              >
                {listNotice.text}
              </span>
            )}
          </div>

          {filteredTournaments.length === 0 ? (
            <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-10 text-center text-xs text-[#9A96A8]">
              No tournaments match the selected filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredTournaments.map((t) => {
              const checks = [
                Boolean(t.logoUrl),
                Boolean(t.bannerUrl),
                Boolean((t.prizePoolUsd ?? 0) > 0 || (t.prizePoolInr ?? 0) > 0),
                Boolean(t.organizer?.trim()),
                Boolean(t.venue?.trim()),
                Boolean(t.sourceUrl?.trim()),
              ]
              const score = Math.round((checks.filter(Boolean).length / checks.length) * 100)
              return (
              <div
                key={t.id}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#24242F] bg-[#0F0F15] p-5 transition hover:border-[#6B2CD9]"
              >
                <Link prefetch={false} href={`/tournaments/${t.id}`} className="block">
                  {t.bannerUrl && (
                    <img
                      src={t.bannerUrl}
                      alt={t.name}
                      className="mb-4 h-36 w-full rounded-lg border border-[#24242F] bg-[#0A0A0F] object-cover"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-[#16161F] px-2.5 py-1 text-[11px] font-bold text-[#C4B5FD]">
                        {t.gameName} · {t.tier}
                      </span>
                      <span
                        title="Data completeness (logo, banner, prize pool, organizer, venue, source)"
                        className={`rounded-md px-2 py-1 font-mono text-[10px] font-bold ${
                          score >= 83
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : score >= 50
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {score}%
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        t.status === 'draft'
                          ? 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                          : t.status === 'live'
                            ? 'bg-[#FFC93C] text-[#231048]'
                            : t.status === 'completed'
                              ? 'bg-[#123828] text-[#6EE7B7]'
                              : 'bg-[#16161F] text-[#9A96A8]'
                      }`}
                    >
                      {t.status === 'draft' ? 'Draft · Hidden' : t.status}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    {t.logoUrl ? (
                      <img
                        src={t.logoUrl}
                        alt={t.shortName}
                        className="h-12 w-12 shrink-0 rounded-lg border border-[#24242F] bg-[#0A0A0F] object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#24242F] bg-[#16161F] text-[#C4B5FD]">
                        <Trophy className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-lg font-bold leading-snug text-[#F4F1FA] group-hover:text-[#D8B4FE]">
                        {t.name}
                      </h2>
                      <p className="mt-0.5 truncate text-xs text-[#9A96A8]">
                        {t.organizer ?? 'Organizer'} · {t.venue ?? 'Online'}
                      </p>
                    </div>
                  </div>
                </Link>
                <div className="mt-3 flex items-center justify-end border-t border-[#24242F]/70 pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setGameId(t.gameId)
                      setName(`${t.name} (${(t.editionYear ?? 2026) + 1})`)
                      setShortName(t.shortName)
                      setTier(t.tier)
                      setStatus('upcoming')
                      setSeriesSlug(t.seriesSlug ?? '')
                      setEditionYear((t.editionYear ?? 2026) + 1)
                      setOrganizer(t.organizer ?? '')
                      setVenue(t.venue ?? 'Online')
                      setPrizePoolInr(t.prizePoolInr ?? 0)
                      setPrizePoolUsd(t.prizePoolUsd ?? 0)
                      setIsLan(Boolean(t.isLan))
                      setIsOfficialCircuit(Boolean(t.isOfficialCircuit))
                      setLogoUrl(t.logoUrl ?? '')
                      setBannerUrl(t.bannerUrl ?? '')
                      setSourceUrl('')
                      setMsg(`Cloned settings from "${t.name}". Update dates/name and save!`)
                      setCreateModalOpen(true)
                    }}
                    className="rounded-md border border-[#24242F] bg-[#16161F] px-2.5 py-1 text-[10px] font-semibold text-slate-300 transition hover:border-[#8B5CF6] hover:text-white"
                  >
                    Clone Next Edition
                  </button>
                </div>

                {t.status === 'draft' && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5">
                    <select
                      aria-label={`Publish status for ${t.name}`}
                      value={publishTargetMap[t.id] ?? 'upcoming'}
                      onChange={(e) =>
                        setPublishTargetMap((prev) => ({
                          ...prev,
                          [t.id]: e.target.value as
                            | 'upcoming'
                            | 'live'
                            | 'completed',
                        }))
                      }
                      className="h-8 rounded-md border border-amber-500/40 bg-[#0A0A0F] px-2 text-[11px] font-semibold text-[#F4F1FA]"
                    >
                      <option value="upcoming">Publish as Upcoming</option>
                      <option value="live">Publish as Live</option>
                      <option value="completed">Publish as Completed</option>
                    </select>
                    <button
                      type="button"
                      disabled={publishingId === t.id}
                      onClick={() =>
                        void handlePublishTournamentDraft(
                          t,
                          publishTargetMap[t.id] ?? 'upcoming'
                        )
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-600 px-3 text-[11px] font-bold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                    >
                      <Rocket className="h-3 w-3" />
                      <span>
                        {publishingId === t.id ? 'Pushing...' : 'Push to Site'}
                      </span>
                    </button>
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#24242F] pt-3.5 text-xs">
                  <span className="font-mono font-semibold text-[#C4B5FD]">
                    ₹{t.prizePoolInr.toLocaleString('en-IN')} ·{' '}
                    {t.participantCount} teams
                  </span>
                  <div className="flex items-center gap-2.5">
                    <Link
                      prefetch={false}
                      href={`/tournaments/${t.id}?edit=1`}
                      className="font-semibold text-[#9A96A8] hover:text-white"
                    >
                      Edit
                    </Link>
                    <Link
                      prefetch={false}
                      href={`/tournaments/${t.id}`}
                      className="font-bold text-[#F4F1FA] group-hover:text-[#C4B5FD]"
                    >
                      Mass Desk →
                    </Link>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm(`Permanently delete tournament "${t.name}"?`)) return
                          const res = await fetch(`/api/tournaments?id=${encodeURIComponent(t.id)}`, { method: 'DELETE' })
                          if (res.ok) {
                            setTournaments((prev) => prev.filter((item) => item.id !== t.id))
                            router.refresh()
                          } else {
                            const data = (await res.json().catch(() => ({}))) as { error?: string }
                            alert(data.error ?? 'Failed to delete tournament')
                          }
                        }}
                        aria-label={`Delete ${t.name}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-2.5 text-[11px] font-semibold text-[#FCA5A5] transition hover:bg-[#5B1A29]"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
              )
            })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Past Placements */}
      {activeTab === 'placements' && (
        <form
          onSubmit={onAddPlacement}
          className="space-y-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-6"
        >
          <div className="border-b border-[#24242F] pb-3">
            <h2 className="font-display text-lg font-bold text-[#F4F1FA]">
              Record Past Tournament Team Placement &amp; Prize
            </h2>
            <p className="mt-0.5 text-xs text-[#9A96A8]">
              Requires a verification proof URL.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Tournament
              </label>
              <SearchableSelect
                value={plTournamentId}
                onChange={(nextTid) => {
                  setPlTournamentId(nextTid)
                  const nextT = tournaments.find((t) => t.id === nextTid)
                  const matching = teams.filter(
                    (tm) => !nextT || tm.gameId === nextT.gameId
                  )
                  setPlTeamId(matching[0]?.id ?? '')
                }}
                ariaLabel="Select tournament"
                searchPlaceholder="Search tournament..."
                className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
                options={scopedTournaments.map((t) => ({
                  value: t.id,
                  label: t.shortName,
                  subtitle: t.gameName,
                  keywords: `${t.name} ${t.shortName} ${t.gameName}`,
                }))}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Team
              </label>
              <SearchableSelect
                value={plTeamId}
                onChange={setPlTeamId}
                ariaLabel="Select team"
                searchPlaceholder="Search team name or tag..."
                className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
                options={plGameTeams.map((t) => ({
                  value: t.id,
                  label: t.name,
                  subtitle: t.tag,
                  keywords: `${t.name} ${t.tag}`,
                }))}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Final Rank #
              </label>
              <input
                type="number"
                min={1}
                value={plRank}
                onChange={(e) => setPlRank(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 font-mono text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Prize Won (INR)
              </label>
              <input
                type="number"
                min={0}
                value={plPrizeInr}
                onChange={(e) => setPlPrizeInr(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 font-mono text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Circuit Points
              </label>
              <input
                type="number"
                min={0}
                value={plCircuitPts}
                onChange={(e) => setPlCircuitPts(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 font-mono text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Proof URL
              </label>
              <input
                required
                placeholder="https://..."
                value={plSourceUrl}
                onChange={(e) => setPlSourceUrl(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD]"
            >
              Save Final Placement
            </button>
            {plMsg && (
              <span className="rounded-lg bg-[#123828] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
                {plMsg}
              </span>
            )}
          </div>
        </form>
      )}

      {/* Tab 3: Live Match Scorer */}
      {activeTab === 'scorer' && (
        <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#F4F1FA]">
            Live Battle Royale Match Scorer
          </h2>
          <MatchEntryEditor
            tournaments={matchEntryTournaments}
            teams={teams}
            games={games}
          />
        </div>
      )}

      {/* Create Tournament Modal */}
      <ModalDialog
        open={createModalOpen}
        onClose={() => {
          setCreateModalOpen(false)
          setReturnedTask(null)
          clearReturnedReviewQueryParam()
        }}
        title="Create Tournament"
        subtitle="Add Past, Live, or Upcoming tournament with R2 poster and tier."
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setCreateModalOpen(false)
                setReturnedTask(null)
                clearReturnedReviewQueryParam()
              }}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            {!returnedTask && (
              <button
                type="button"
                disabled={creating}
                onClick={() => void submitTournament('draft')}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/15 px-4 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-60"
              >
                <FileText className="h-4 w-4" />
                <span>
                  {creatingMode === 'draft' ? 'Saving Draft...' : 'Save as Draft'}
                </span>
              </button>
            )}
            <button
              type="submit"
              form="create-tournament-form"
              disabled={creating}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {creatingMode === 'publish'
                ? 'Creating...'
                : returnedTask
                  ? 'Save & Resubmit'
                  : 'Create Tournament'}
            </button>
          </>
        }
      >
        <form
          id="create-tournament-form"
          onSubmit={onCreateTournament}
          className="space-y-4"
        >
          <ReturnedTaskBanner
            task={returnedTask}
            resubmitNote={resubmitNote}
            onResubmitNoteChange={setResubmitNote}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Game
              </label>
              <SearchableSelect
                value={gameId}
                onChange={setGameId}
                ariaLabel="Tournament game"
                searchPlaceholder="Search game..."
                className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
                options={editableGames.map((g) => ({
                  value: g.id,
                  label: g.shortName,
                  subtitle: g.name,
                  keywords: `${g.shortName} ${g.name}`,
                }))}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Tier
              </label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                {tiers.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(
                    e.target.value as 'draft' | 'upcoming' | 'live' | 'completed'
                  )
                }
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="completed">Past (Completed)</option>
                <option value="live">Live Now</option>
                <option value="upcoming">Upcoming</option>
                <option value="draft">Draft (Hidden from Site)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Tournament Name
              </label>
              <input
                required
                placeholder="e.g. BMPS 2026"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Short Name
              </label>
              <input
                required
                placeholder="e.g. BMPS 2026"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <input
              placeholder="Series (e.g. bmps)"
              value={seriesSlug}
              onChange={(e) => setSeriesSlug(e.target.value)}
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            />
            <input
              type="number"
              placeholder="Year"
              value={editionYear}
              onChange={(e) => setEditionYear(Number(e.target.value))}
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            />
            <input
              required
              placeholder="Organizer"
              value={organizer}
              onChange={(e) => setOrganizer(e.target.value)}
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            />
            <input
              placeholder="Venue"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Prize Pool (INR)
              </label>
              <input
                type="number"
                min={0}
                value={prizePoolInr}
                onChange={(e) => setPrizePoolInr(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 font-mono text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Prize Pool (USD)
              </label>
              <input
                type="number"
                min={0}
                value={prizePoolUsd}
                onChange={(e) => setPrizePoolUsd(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 font-mono text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ImageUploadField
              label="Tournament Logo (R2)"
              value={logoUrl}
              onChange={setLogoUrl}
              folder="tournaments"
            />
            <ImageUploadField
              label="Tournament Poster / Banner (R2)"
              value={bannerUrl}
              onChange={setBannerUrl}
              folder="tournaments"
            />
          </div>

          <GalleryUploadField
            label="Tournament Photo Gallery"
            value={galleryUrls}
            onChange={setGalleryUrls}
            folder="tournaments"
          />

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
              YouTube Live Stream Link (Optional — auto-shows on /live when status is Live)
            </label>
            <input
              type="url"
              value={liveStreamUrl}
              onChange={(e) => setLiveStreamUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... or https://youtube.com/live/..."
              className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          <div className="rounded-xl border border-[#2E2E3D]/60 bg-[#0F0B1D] p-3.5">
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#C4B5FD]">
              Broadcast Viewership Telemetry (Powers Homepage Peak Viewership Card)
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">Peak Viewers</label>
                <input
                  type="number"
                  min={0}
                  value={peakViewers}
                  onChange={(e) => setPeakViewers(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 font-mono text-sm text-[#F4F1FA]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">Avg Viewers</label>
                <input
                  type="number"
                  min={0}
                  value={avgViewers}
                  onChange={(e) => setAvgViewers(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 font-mono text-sm text-[#F4F1FA]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">Hours Watched</label>
                <input
                  type="number"
                  min={0}
                  value={hoursWatched}
                  onChange={(e) => setHoursWatched(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 font-mono text-sm text-[#F4F1FA]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">Airtime (min)</label>
                <input
                  type="number"
                  min={0}
                  value={airtimeMinutes}
                  onChange={(e) => setAirtimeMinutes(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 font-mono text-sm text-[#F4F1FA]"
                />
              </div>
            </div>
            <div className="mt-2.5">
              <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">Viewership Source</label>
              <input
                value={viewershipSource}
                onChange={(e) => setViewershipSource(e.target.value)}
                placeholder="e.g. escharts, manual, live_stream"
                className="h-9 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
              Verification URL (Required for Completed)
            </label>
            <input
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://liquipedia.net/..."
              className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          <div className="flex gap-6 text-sm text-[#F4F1FA]">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isLan}
                onChange={(e) => setIsLan(e.target.checked)}
                className="h-4 w-4 accent-[#6B2CD9]"
              />
              LAN Event
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isOfficialCircuit}
                onChange={(e) => setIsOfficialCircuit(e.target.checked)}
                className="h-4 w-4 accent-[#6B2CD9]"
              />
              Official Circuit
            </label>
          </div>

          {msg && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {msg}
            </p>
          )}
        </form>
      </ModalDialog>
    </div>
  )
}
