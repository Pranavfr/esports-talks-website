'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FileSpreadsheet, Lock, Pencil, Plus, Search, ShieldCheck, Trash2, Unlock } from 'lucide-react'
import type {
  GalleryImageItem,
  PlayerGearConfig,
  SocialProfiles,
  VideoEmbedItem,
} from '@esportstalks/backend'
import { ArchivedEntitiesButton } from '@/components/archived-entities-button'
import { BulkImportModal } from '@/components/bulk-import-modal'
import { DuplicateWarningBanner } from '@/components/duplicate-warning-banner'
import { GalleryUploadField } from '@/components/gallery-upload-field'
import { ImageUploadField } from '@/components/image-upload-field'
import { VideoCollectionField } from '@/components/video-upload-field'
import { ReturnedTaskBanner } from '@/components/returned-task-banner'
import { SocialIdentityAuditButton } from '@/components/social-identity-audit-button'
import {
  clearReturnedReviewQueryParam,
  fetchReturnedTaskForPage,
  resubmitReturnedTask,
  type ReturnedReviewTask,
} from '@/lib/returned-task'
import {
  SocialIconsRow,
  SocialLinksFields,
} from '@/components/social-links-fields'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { SearchableSelect } from '@/components/ui/searchable-select'

interface GameOption {
  id: string
  name: string
  shortName: string
  rolesSchema: string[]
}

interface OrgOption {
  id: string
  slug?: string | null
  name: string
  shortCode: string
  logoUrl?: string | null
}

interface PlayerSummary {
  id: string
  ign: string
  realName: string | null
  gameId: string
  gameName: string
  currentOrgId?: string | null
  currentTeamId?: string | null
  orgName: string | null
  orgShortCode?: string | null
  orgLogoUrl?: string | null
  orgSlug?: string | null
  nationality?: string
  dateOfBirth?: string | null
  role: string
  status: string
  photoUrl?: string | null
  galleryUrls?: GalleryImageItem[]
  videoUrls?: VideoEmbedItem[]
  bio?: string | null
  socials?: SocialProfiles
  statsMode?: string
  totalElims: number
  matchesPlayed: number
  baselineElims: number
  baselineMatches?: number
  statsSourceNote?: string | null
  statsSourceUrls?: string[]
  gearConfig?: PlayerGearConfig
  activeTenures?: {
    id: string
    orgId: string | null
    orgName: string
    orgShortCode: string | null
    orgLogoUrl: string | null
    orgSlug: string | null
    tenureType: string
    rosterStatus: string
  }[]
  isVerified?: boolean
  createdByEmail?: string | null
  updatedByEmail?: string | null
}

export function PlayersManager({
  initialPlayers,
  games,
  orgs,
  defaultGameId,
  allowedGameIds = null,
  canEdit = true,
  canVerify = false,
  canArchive = false,
  canDelete = false,
  isSuperAdmin = false,
  serverPagination,
}: {
  initialPlayers: PlayerSummary[]
  games: GameOption[]
  orgs: OrgOption[]
  defaultGameId?: string
  allowedGameIds?: string[] | null
  canEdit?: boolean
  canVerify?: boolean
  canArchive?: boolean
  canDelete?: boolean
  isSuperAdmin?: boolean
  serverPagination?: {
    page: number
    totalPages: number
    totalCount: number
    q: string
    gameId: string
  }
}) {
  const router = useRouter()
  const editableGames = allowedGameIds
    ? games.filter((g) => allowedGameIds.includes(g.id))
    : games
  const [players, setPlayers] = useState(initialPlayers)
  const [filterGame, setFilterGame] = useState(
    serverPagination?.gameId ?? defaultGameId ?? (allowedGameIds ? (editableGames[0]?.id ?? 'all') : 'all')
  )
  const [search, setSearch] = useState(serverPagination?.q ?? '')
  const [healthFilter, setHealthFilter] = useState<'all' | 'missing_photo' | 'free_agent'>('all')
  const [page, setPage] = useState(serverPagination?.page ?? 1)
  const pageSize = 24

  useEffect(() => {
    setPlayers(initialPlayers)
  }, [initialPlayers])

  useEffect(() => {
    if (serverPagination) {
      setPage(serverPagination.page)
      setSearch(serverPagination.q)
      setFilterGame(serverPagination.gameId)
    }
  }, [serverPagination])

  function navigateServerPlayers(next: { gameId?: string; q?: string; page?: number }) {
    if (!serverPagination) return
    const params = new URLSearchParams()
    const g = next.gameId ?? filterGame
    const qVal = (next.q ?? search).trim()
    const pVal = next.page ?? 1
    if (g && g !== 'all') params.set('gameId', g)
    if (qVal) params.set('q', qVal)
    if (pVal > 1) params.set('page', String(pVal))
    const qs = params.toString()
    router.push(qs ? `/players?${qs}` : '/players')
  }

  useEffect(() => {
    if (!serverPagination) return
    if (search.trim() === serverPagination.q.trim()) return
    const timer = setTimeout(() => {
      navigateServerPlayers({ q: search, page: 1 })
    }, 300)
    return () => clearTimeout(timer)
  }, [search])
  const [modalOpen, setModalOpen] = useState(false)
  const [editingPlayer, setEditingPlayer] = useState<PlayerSummary | null>(null)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bannerMsg, setBannerMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const initialGame =
    editableGames.find((g) => g.id === defaultGameId) ??
    editableGames[0] ??
    games[0]
  const [gameId, setGameId] = useState(initialGame?.id ?? '')
  const selectedGame = games.find((g) => g.id === gameId)
  const rawGameRoles = (selectedGame?.rolesSchema ?? []).filter(Boolean)
  const roles = rawGameRoles.length > 0 ? rawGameRoles : ['Player']

  const [currentOrgId, setCurrentOrgId] = useState('')
  const [ign, setIgn] = useState('')
  const [realName, setRealName] = useState('')
  const [nationality, setNationality] = useState('India')
  const [role, setRole] = useState(roles[0] ?? 'Player')
  const [status, setStatus] = useState('active')
  const [photoUrl, setPhotoUrl] = useState('')
  const [galleryUrls, setGalleryUrls] = useState<GalleryImageItem[]>([])
  const [videoUrls, setVideoUrls] = useState<VideoEmbedItem[]>([])
  const [socials, setSocials] = useState<SocialProfiles>({})
  const [baselineElims, setBaselineElims] = useState(0)
  const [baselineMatches, setBaselineMatches] = useState(0)
  const [statsSourceNote, setStatsSourceNote] = useState('')
  const [statsSourceUrl, setStatsSourceUrl] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [returnedTask, setReturnedTask] = useState<ReturnedReviewTask | null>(null)
  const [resubmitNote, setResubmitNote] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const task = await fetchReturnedTaskForPage(['player'])
      if (!active || !task) return
      const p = task.payload ?? {}
      const targetId =
        (typeof p.id === 'string' && p.id) || task.entityId || undefined
      const basePlayer = targetId
        ? players.find((item) => item.id === targetId) ?? null
        : null
      const gId =
        (typeof p.gameId === 'string' && p.gameId) ||
        basePlayer?.gameId ||
        games[0]?.id ||
        ''
      const g = games.find((x) => x.id === gId)
      const gRoles = (g?.rolesSchema ?? []).filter(Boolean)
      const pRole = typeof p.role === 'string' ? p.role : basePlayer?.role ?? ''
      setEditingPlayer(
        basePlayer ??
          (targetId
            ? {
                id: targetId,
                ign: typeof p.ign === 'string' ? p.ign : '',
                realName: typeof p.realName === 'string' ? p.realName : null,
                gameId: gId,
                gameName: g?.shortName ?? '',
                orgName: null,
                role: pRole || gRoles[0] || 'Player',
                status: typeof p.status === 'string' ? p.status : 'active',
                totalElims: 0,
                matchesPlayed: 0,
                baselineElims: 0,
              }
            : null)
      )
      setGameId(gId)
      setCurrentOrgId(
        typeof p.currentOrgId === 'string'
          ? p.currentOrgId
          : (basePlayer?.currentOrgId ?? '')
      )
      setIgn(typeof p.ign === 'string' ? p.ign : (basePlayer?.ign ?? ''))
      setRealName(
        typeof p.realName === 'string' ? p.realName : (basePlayer?.realName ?? '')
      )
      setNationality(
        typeof p.nationality === 'string'
          ? p.nationality
          : (basePlayer?.nationality ?? 'India')
      )
      setRole(
        pRole && (gRoles.length === 0 || gRoles.includes(pRole))
          ? pRole
          : (gRoles[0] ?? 'Player')
      )
      setStatus(
        typeof p.status === 'string' ? p.status : (basePlayer?.status ?? 'active')
      )
      setPhotoUrl(
        typeof p.photoUrl === 'string' ? p.photoUrl : (basePlayer?.photoUrl ?? '')
      )
      setGalleryUrls(
        Array.isArray(p.galleryUrls)
          ? (p.galleryUrls as GalleryImageItem[])
          : (basePlayer?.galleryUrls ?? [])
      )
      setVideoUrls(
        Array.isArray(p.videoUrls)
          ? (p.videoUrls as VideoEmbedItem[])
          : (basePlayer?.videoUrls ?? [])
      )
      setSocials(
        p.socials && typeof p.socials === 'object'
          ? (p.socials as SocialProfiles)
          : (basePlayer?.socials ?? {})
      )
      setBaselineElims(
        typeof p.baselineElims === 'number'
          ? p.baselineElims
          : (basePlayer?.baselineElims ?? 0)
      )
      setBaselineMatches(
        typeof p.baselineMatches === 'number'
          ? p.baselineMatches
          : (basePlayer?.baselineMatches ?? 0)
      )
      setStatsSourceNote(
        typeof p.statsSourceNote === 'string'
          ? p.statsSourceNote
          : (basePlayer?.statsSourceNote ?? '')
      )
      setStatsSourceUrl(
        Array.isArray(p.statsSourceUrls)
          ? (p.statsSourceUrls as string[]).join(', ')
          : ((basePlayer?.statsSourceUrls ?? []).join(', '))
      )
      setReturnedTask(task)
      setResubmitNote('')
      setMsg(null)
      setModalOpen(true)
    })()
    return () => {
      active = false
    }
  }, [games, players])

  function openCreateModal() {
    const g =
      editableGames.find((x) => x.id === (filterGame !== 'all' ? filterGame : defaultGameId)) ??
      editableGames[0] ??
      games[0]
    const gRoles = (g?.rolesSchema ?? []).filter(Boolean)
    setEditingPlayer(null)
    setGameId(g?.id ?? '')
    setCurrentOrgId('')
    setIgn('')
    setRealName('')
    setNationality('India')
    setRole(gRoles[0] ?? 'Player')
    setStatus('active')
    setPhotoUrl('')
    setGalleryUrls([])
    setVideoUrls([])
    setSocials({})
    setBaselineElims(0)
    setBaselineMatches(0)
    setStatsSourceNote('')
    setStatsSourceUrl('')
    setMsg(null)
    setModalOpen(true)
  }

  function openEditModal(p: PlayerSummary) {
    const g = games.find((x) => x.id === p.gameId)
    const gRoles = (g?.rolesSchema ?? []).filter(Boolean)
    setEditingPlayer(p)
    setGameId(p.gameId)
    setCurrentOrgId(p.currentOrgId ?? '')
    setIgn(p.ign)
    setRealName(p.realName ?? '')
    setNationality(p.nationality || 'India')
    setRole(
      gRoles.length === 0 || gRoles.includes(p.role) ? p.role : gRoles[0]
    )
    setStatus(p.status || 'active')
    setPhotoUrl(p.photoUrl ?? '')
    setGalleryUrls(p.galleryUrls ?? [])
    setVideoUrls(p.videoUrls ?? [])
    setSocials(p.socials ?? {})
    setBaselineElims(p.baselineElims ?? 0)
    setBaselineMatches(p.baselineMatches ?? 0)
    setStatsSourceNote(p.statsSourceNote ?? '')
    setStatsSourceUrl((p.statsSourceUrls ?? []).join(', '))
    setMsg(null)
    setModalOpen(true)
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    try {
      const urls = statsSourceUrl
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

      const payloadBody = {
        ...(editingPlayer ? { id: editingPlayer.id } : {}),
        gameId,
        currentOrgId: currentOrgId || null,
        ...(editingPlayer &&
        editingPlayer.gameId === gameId &&
        (editingPlayer.currentOrgId ?? '') === currentOrgId
          ? { currentTeamId: editingPlayer.currentTeamId ?? null }
          : {}),
        ign,
        realName,
        nationality,
        dateOfBirth: editingPlayer?.dateOfBirth ?? null,
        role,
        status,
        photoUrl: photoUrl || null,
        galleryUrls,
        videoUrls,
        bio: editingPlayer?.bio ?? null,
        socials,
        statsMode:
          (editingPlayer?.statsMode as
            | 'hybrid'
            | 'tracked_only'
            | 'manual_override'
            | undefined) ?? 'hybrid',
        baselineElims,
        baselineMatches,
        statsSourceNote: statsSourceNote || null,
        statsSourceUrls: urls,
        gearConfig: editingPlayer?.gearConfig ?? {},
      }

      if (returnedTask) {
        const res = await resubmitReturnedTask({
          id: returnedTask.id,
          payload: payloadBody,
          sourceUrl: urls[0] ?? returnedTask.sourceUrl ?? null,
          resubmitNote,
        })
        if (!res.ok) {
          setMsg(res.error ?? 'Failed to resubmit returned task')
          return
        }
        setReturnedTask(null)
        setResubmitNote('')
        clearReturnedReviewQueryParam()
        setBannerMsg('Player submission revised & resubmitted to Review Queue!')
        setEditingPlayer(null)
        setModalOpen(false)
        router.refresh()
        return
      }

      const res = await fetch('/api/players', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      })
      const data = (await res.json()) as {
        error?: string
        queued?: boolean
        message?: string
        player?: PlayerSummary
      }
      if (!res.ok) {
        setMsg(data.error ?? 'Validation error')
        return
      }
      if (data.queued) {
        setBannerMsg(
          data.message ?? 'Player submitted to Review Queue for Lead Approval!'
        )
        setEditingPlayer(null)
        setIgn('')
        setRealName('')
        setModalOpen(false)
        return
      }
      if (!data.player) {
        setMsg('Validation error')
        return
      }
      const g = games.find((x) => x.id === gameId)
      const o = orgs.find((x) => x.id === currentOrgId)
      const updatedRecord: PlayerSummary = {
        ...data.player!,
        gameName: g?.shortName ?? 'Game',
        orgName: o?.name ?? null,
        orgShortCode: o?.shortCode ?? null,
        orgLogoUrl: o?.logoUrl ?? null,
        orgSlug: o?.slug ?? null,
        photoUrl: photoUrl || null,
        galleryUrls,
        videoUrls,
        socials,
      }
      setPlayers((prev) =>
        editingPlayer
          ? prev.map((item) =>
              item.id === editingPlayer.id ? updatedRecord : item
            )
          : [updatedRecord, ...prev]
      )
      setEditingPlayer(null)
      setIgn('')
      setRealName('')
      setPhotoUrl('')
      setGalleryUrls([])
      setVideoUrls([])
      setSocials({})
      setBaselineElims(0)
      setBaselineMatches(0)
      setStatsSourceNote('')
      setStatsSourceUrl('')
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  const filtered = serverPagination
    ? players
    : players.filter((p) => {
        const matchesGame = filterGame === 'all' || p.gameId === filterGame
        const q = search.trim().toLowerCase()
        const matchesQuery =
          !q ||
          p.ign.toLowerCase().includes(q) ||
          (p.realName ?? '').toLowerCase().includes(q) ||
          (p.orgName ?? '').toLowerCase().includes(q)
        return matchesGame && matchesQuery
      })

  const healthFiltered = useMemo(() => {
    if (healthFilter === 'all') return filtered
    if (healthFilter === 'missing_photo') return filtered.filter((p) => !p.photoUrl?.trim())
    return filtered.filter((p) => !p.orgName && !p.currentOrgId)
  }, [filtered, healthFilter])

  const totalCount = serverPagination ? serverPagination.totalCount : healthFiltered.length
  const totalPages = serverPagination
    ? serverPagination.totalPages
    : Math.max(1, Math.ceil(healthFiltered.length / pageSize))
  const safePage = serverPagination ? serverPagination.page : Math.min(page, totalPages)
  const paged = useMemo(
    () =>
      serverPagination
        ? healthFiltered
        : healthFiltered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [serverPagination, healthFiltered, safePage]
  )

  async function toggleVerifyPlayer(p: PlayerSummary) {
    const next = !p.isVerified
    const res = await fetch('/api/verify-entity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entityType: 'player', id: p.id, verified: next }),
    })
    if (res.ok) {
      setPlayers((prev) =>
        prev.map((item) => (item.id === p.id ? { ...item, isVerified: next } : item))
      )
      setBannerMsg(
        next ? `Locked "${p.ign}" as Verified.` : `Unlocked "${p.ign}".`
      )
    }
  }

  return (
    <div className="space-y-6">
      {bannerMsg && (
        <div className="flex items-center justify-between rounded-xl border border-[#6B2CD9] bg-[#16161F] px-4 py-3 text-xs font-semibold text-[#C4B5FD]">
          <span>{bannerMsg}</span>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-[#9A96A8] hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:px-5">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A96A8]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search player IGN, real name, or org..."
              className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pl-10 pr-4 text-sm text-[#F4F1FA]"
            />
          </div>

          <div className="w-full sm:w-44">
            <SearchableSelect
              value={filterGame}
              onChange={(gid) => {
                setFilterGame(gid)
                setPage(1)
                if (serverPagination) {
                  navigateServerPlayers({ gameId: gid, page: 1 })
                }
              }}
              ariaLabel="Filter players by game"
              searchPlaceholder="Search game..."
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              options={[
                ...(!allowedGameIds ? [{ value: 'all', label: 'All Games' }] : []),
                ...editableGames.map((g) => ({
                  value: g.id,
                  label: g.shortName,
                  subtitle: g.name,
                  keywords: `${g.shortName} ${g.name}`,
                })),
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-[#16161F] px-3 py-2 font-mono text-xs font-semibold text-[#9A96A8]">
            {totalCount} players
          </span>
          {(
            [
              ['all', 'All'],
              ['missing_photo', 'Missing Photo'],
              ['free_agent', 'Free Agents'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setHealthFilter(k)
                setPage(1)
              }}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                healthFilter === k
                  ? 'bg-amber-500 text-black'
                  : 'border border-[#24242F] bg-[#0A0A0F] text-slate-300 hover:border-amber-400/50'
              }`}
            >
              {lbl}
            </button>
          ))}
          {isSuperAdmin && <SocialIdentityAuditButton scope="player" />}
          {canArchive && <ArchivedEntitiesButton entityType="player" />}
          {canEdit && (
            <>
              <button
                type="button"
                onClick={() => setBulkOpen(true)}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#2E2E3D] bg-[#16161F] px-3.5 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Bulk Import</span>
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 text-sm font-semibold text-white transition hover:bg-[#5A22BD]"
              >
                <Plus className="h-4 w-4" />
                <span>Add Player</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Full-width 3-col Players Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {paged.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between rounded-xl border border-[#24242F] bg-[#0F0F15] p-5 transition hover:border-[#6B2CD9]"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold text-white">
                    {p.gameName} · {p.role}
                  </span>
                  {p.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#123828] px-2 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                      <ShieldCheck className="h-3 w-3" />
                      Verified
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs font-bold text-[#F4F1FA]">
                  {p.totalElims} finishes
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <Link
                  prefetch={false}
                  href={`/players/${p.id}`}
                  className="group flex min-w-0 flex-1 items-center gap-3"
                >
                  {p.photoUrl ? (
                    <img
                      src={p.photoUrl}
                      alt={p.ign}
                      className="h-12 w-12 shrink-0 rounded-lg border border-[#24242F] bg-[#0A0A0F] object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#24242F] bg-[#16161F] font-display text-sm font-bold text-[#C4B5FD]">
                      {p.ign.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-lg font-bold text-[#F4F1FA] group-hover:text-[#D8B4FE]">
                      {p.ign}
                    </h2>
                    <p className="truncate text-xs text-[#9A96A8]">
                      {p.realName ?? '—'} · {p.orgName ?? 'Free Agent'}
                    </p>
                  </div>
                </Link>

                {((p.activeTenures && p.activeTenures.length > 0) || p.orgName) && (
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                    {p.activeTenures && p.activeTenures.length > 0 ? (
                      p.activeTenures.map((tn) => (
                        <Link
                          prefetch={false}
                          key={tn.id}
                          href={tn.orgSlug ? `/orgs/${tn.orgSlug}` : '/orgs'}
                          title={`${tn.orgName} · ${tn.tenureType} (${tn.rosterStatus})`}
                          className={`flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10px] transition hover:border-[#6B2CD9] ${
                            tn.rosterStatus === 'loaned_out' || tn.rosterStatus === 'benched'
                              ? 'border-[#24242F]/80 bg-[#0A0A0F]/70 text-[#9A96A8]'
                              : 'border-[#24242F] bg-[#0A0A0F] text-[#C4B5FD]'
                          }`}
                        >
                          {tn.orgLogoUrl && (
                            <img
                              src={tn.orgLogoUrl}
                              alt={tn.orgName}
                              className="h-5 w-5 shrink-0 rounded object-cover"
                            />
                          )}
                          <span className="font-mono font-bold">
                            {tn.orgShortCode || tn.orgName}
                          </span>
                          {(tn.tenureType === 'loan' ||
                            tn.tenureType === 'stand_in' ||
                            tn.rosterStatus === 'loaned_out' ||
                            tn.rosterStatus === 'benched') && (
                            <span className="rounded bg-[#16161F] px-1 py-0.5 text-[8px] font-bold uppercase text-[#FDE68A]">
                              {tn.rosterStatus === 'loaned_out'
                                ? 'Parent'
                                : tn.rosterStatus === 'benched'
                                  ? 'Bench'
                                  : tn.tenureType === 'loan'
                                    ? 'Loan'
                                    : 'Stand-in'}
                            </span>
                          )}
                        </Link>
                      ))
                    ) : (
                      p.orgName && (
                        <Link
                          prefetch={false}
                          href={p.orgSlug ? `/orgs/${p.orgSlug}` : '/orgs'}
                          title={p.orgName}
                          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-2 py-1.5 transition hover:border-[#6B2CD9]"
                        >
                          {p.orgLogoUrl && (
                            <img
                              src={p.orgLogoUrl}
                              alt={p.orgName}
                              className="h-6 w-6 shrink-0 rounded object-cover"
                            />
                          )}
                          {p.orgShortCode && (
                            <span className="font-mono text-[10px] font-bold text-[#C4B5FD]">
                              {p.orgShortCode}
                            </span>
                          )}
                        </Link>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-3 border-t border-[#24242F] pt-3.5">
              <SocialIconsRow socials={p.socials} />
              {(p.updatedByEmail || p.createdByEmail) && (
                <p className="truncate text-[10px] text-[#8B82A8]">
                  Updated by {p.updatedByEmail || p.createdByEmail}
                </p>
              )}
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-[#24242F] bg-[#16161F] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#9A96A8]">
                  {p.status.replace('_', ' ')}
                </span>
                <div className="flex items-center gap-2">
                  {canVerify && (
                    <button
                      type="button"
                      onClick={() => toggleVerifyPlayer(p)}
                      title={p.isVerified ? 'Unlock Verified Record' : 'Verify & Lock Record'}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs transition ${
                        p.isVerified
                          ? 'border-[#166534] bg-[#123828] text-[#6EE7B7]'
                          : 'border-[#24242F] bg-[#16161F] text-[#9A96A8] hover:text-white'
                      }`}
                    >
                      {p.isVerified ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                    </button>
                  )}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#24242F] bg-[#16161F] px-2.5 text-[11px] font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
                    >
                      <Pencil className="h-3 w-3 text-[#C4B5FD]" />
                      <span>Edit</span>
                    </button>
                  )}
                  <Link
                    prefetch={false}
                    href={`/players/${p.id}`}
                    className="text-xs font-semibold text-[#C4B5FD] hover:text-white"
                  >
                    Open Career Lab →
                  </Link>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm(`Permanently delete player "${p.ign}"?`)) return
                        const res = await fetch(`/api/players?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' })
                        if (res.ok) {
                          setPlayers((prev) => prev.filter((item) => item.id !== p.id))
                          router.refresh()
                        } else {
                          const data = (await res.json().catch(() => ({}))) as { error?: string }
                          alert(data.error ?? 'Failed to delete player')
                        }
                      }}
                      aria-label={`Delete ${p.ign}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-2.5 text-[11px] font-semibold text-[#FCA5A5] transition hover:bg-[#5B1A29]"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-[#24242F] bg-[#0F0F15] px-4 py-3 text-xs text-[#9A96A8]">
          <span>
            Page {safePage} of {totalPages} ({totalCount} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => {
                const next = Math.max(1, safePage - 1)
                if (serverPagination) navigateServerPlayers({ page: next })
                else setPage(next)
              }}
              className="h-8 rounded-lg border border-[#24242F] px-3 font-semibold text-[#F4F1FA] disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => {
                const next = Math.min(totalPages, safePage + 1)
                if (serverPagination) navigateServerPlayers({ page: next })
                else setPage(next)
              }}
              className="h-8 rounded-lg border border-[#24242F] px-3 font-semibold text-[#F4F1FA] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <BulkImportModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        mode="players"
        games={editableGames}
        orgs={orgs}
        existing={players.map((p) => ({ ign: p.ign, gameId: p.gameId }))}
        onImported={() => router.refresh()}
      />

      {/* Create / Edit Player Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingPlayer(null)
          setReturnedTask(null)
          clearReturnedReviewQueryParam()
        }}
        title={
          editingPlayer
            ? `Edit Player: ${editingPlayer.ign}`
            : 'Create Player Profile'
        }
        subtitle="Update player details, game-specific role, R2 profile photo, gallery, and social channels."
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setModalOpen(false)
                setEditingPlayer(null)
                setReturnedTask(null)
                clearReturnedReviewQueryParam()
              }}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-player-form"
              disabled={saving}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : returnedTask
                  ? 'Save & Resubmit'
                  : editingPlayer
                    ? 'Save Changes'
                    : 'Create Player'}
            </button>
          </>
        }
      >
        <form
          id="create-player-form"
          onSubmit={onSubmit}
          className="space-y-4"
        >
          <ReturnedTaskBanner
            task={returnedTask}
            resubmitNote={resubmitNote}
            onResubmitNoteChange={setResubmitNote}
          />
          <DuplicateWarningBanner
            type="player"
            query={ign || realName}
            excludeId={editingPlayer?.id}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Game
              </label>
              <SearchableSelect
                value={gameId}
                onChange={(gid) => {
                  setGameId(gid)
                  const g = games.find((x) => x.id === gid)
                  const gRoles = (g?.rolesSchema ?? []).filter(Boolean)
                  setRole(gRoles[0] ?? 'Player')
                }}
                ariaLabel="Player game"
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
                Organization
              </label>
              <SearchableSelect
                value={currentOrgId}
                onChange={setCurrentOrgId}
                ariaLabel="Player organization"
                searchPlaceholder="Search org name or tag..."
                className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
                options={[
                  { value: '', label: 'Free Agent' },
                  ...orgs.map((o) => ({
                    value: o.id,
                    label: o.name,
                    subtitle: o.shortCode,
                    keywords: `${o.name} ${o.shortCode}`,
                  })),
                ]}
              />
              {(() => {
                const chosenOrg = orgs.find((x) => x.id === currentOrgId)
                if (!chosenOrg?.logoUrl) return null
                return (
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-[#C4B5FD]">
                    <img
                      src={chosenOrg.logoUrl}
                      alt={chosenOrg.name}
                      className="h-5 w-5 rounded border border-[#24242F] bg-[#0A0A0F] object-cover"
                    />
                    <span className="truncate">{chosenOrg.name}</span>
                  </div>
                )
              })()}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Player IGN
              </label>
              <input
                required
                placeholder="e.g. Jonathan"
                value={ign}
                onChange={(e) => setIgn(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Real Name
              </label>
              <input
                placeholder="Full name"
                value={realName}
                onChange={(e) => setRealName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Role ({selectedGame?.shortName ?? 'Game'})
              </label>
              <select
                value={roles.includes(role) ? role : roles[0]}
                onChange={(e) => setRole(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DuplicateWarningBanner type="player" query={ign || realName} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Nationality
              </label>
              <input
                placeholder="India"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="active">Active</option>
                <option value="benched">Benched</option>
                <option value="loaned">Loaned</option>
                <option value="free_agent">Free Agent</option>
                <option value="retired">Retired</option>
              </select>
            </div>
          </div>

          <ImageUploadField
            label="Player Profile Photo (R2)"
            value={photoUrl}
            onChange={setPhotoUrl}
            folder="players"
          />

          <GalleryUploadField
            label="Player Photo Gallery"
            value={galleryUrls}
            onChange={setGalleryUrls}
            folder="players"
          />

          <VideoCollectionField
            label="Player Highlight Videos & Fragmovies"
            value={videoUrls}
            onChange={setVideoUrls}
            folder="player-videos"
            hint="Upload MP4/WebM clips or paste YouTube / Kick links displayed on the player's public profile."
          />

          <SocialLinksFields socials={socials} onChange={setSocials} />

          <div className="space-y-3 rounded-lg border border-[#24242F] bg-[#16161F] p-4">
            <p className="text-xs font-semibold text-[#C4B5FD]">
              Optional Direct Finishes Baseline (Requires Proof if &gt; 0)
            </p>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={0}
                placeholder="Total Finishes"
                value={baselineElims}
                onChange={(e) => setBaselineElims(Number(e.target.value))}
                className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              />
              <input
                type="number"
                min={0}
                placeholder="Matches Played"
                value={baselineMatches}
                onChange={(e) => setBaselineMatches(Number(e.target.value))}
                className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <input
              placeholder="Source justification note (e.g. KRAFTON BMPS + Liquipedia)"
              value={statsSourceNote}
              onChange={(e) => setStatsSourceNote(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            />
            <input
              placeholder="Proof URLs (https://..., comma-separated)"
              value={statsSourceUrl}
              onChange={(e) => setStatsSourceUrl(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            />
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
