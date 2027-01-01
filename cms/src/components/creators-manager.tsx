'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, FileSpreadsheet, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import type { GalleryImageItem, SocialProfiles } from '@esportstalks/backend'
import { ArchivedEntitiesButton } from './archived-entities-button'
import { BulkImportModal } from './bulk-import-modal'
import { GalleryUploadField } from './gallery-upload-field'
import { ImageUploadField } from './image-upload-field'
import { SocialIdentityAuditButton } from './social-identity-audit-button'
import { SocialIconsRow, SocialLinksFields } from './social-links-fields'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { ReturnedTaskBanner } from '@/components/returned-task-banner'
import {
  clearReturnedReviewQueryParam,
  fetchReturnedTaskForPage,
  resubmitReturnedTask,
  type ReturnedReviewTask,
} from '@/lib/returned-task'

const CREATOR_CATEGORIES = [
  'Content Creator',
  'Streamer',
  'YouTuber',
  'Coach / Analyst',
  'Caster',
] as const

interface OrgOption {
  id: string
  name: string
  shortCode: string
}

interface GameOption {
  id: string
  shortName: string
  name: string
}

interface CreatorItem {
  id: string
  orgId: string | null
  orgName: string | null
  orgShortCode: string | null
  primaryGameId: string | null
  gameName: string
  name: string
  realName: string | null
  category: string
  nationality: string
  photoUrl: string | null
  galleryUrls?: GalleryImageItem[]
  bio: string | null
  socials: SocialProfiles
  status: string
  sourceUrl: string | null
  primaryPlatform?: string | null
  peakViewersWeek?: number
  peakViewersMonth?: number
  avgViewersWeek?: number
  avgViewersMonth?: number
  hoursWatchedWeek?: number
  hoursWatchedMonth?: number
  isFeaturedTrending?: boolean
}

export function CreatorsManager({
  initialCreators,
  orgs,
  games,
  canArchive = false,
  canDelete = false,
  isSuperAdmin = false,
  audienceConnectionStatus,
}: {
  initialCreators: CreatorItem[]
  orgs: OrgOption[]
  games: GameOption[]
  canArchive?: boolean
  canDelete?: boolean
  isSuperAdmin?: boolean
  audienceConnectionStatus?: 'connected' | 'denied' | null
}) {
  const router = useRouter()
  const [creators, setCreators] = useState(initialCreators)
  const [filterOrgId, setFilterOrgId] = useState<string>('all')
  const [search, setSearch] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [archiveTarget, setArchiveTarget] = useState<CreatorItem | null>(null)
  const [archiving, setArchiving] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [realName, setRealName] = useState('')
  const [orgId, setOrgId] = useState<string>('')
  const [primaryGameId, setPrimaryGameId] = useState<string>('')
  const [category, setCategory] = useState<string>('Content Creator')
  const [nationality, setNationality] = useState('India')
  const [photoUrl, setPhotoUrl] = useState('')
  const [galleryUrls, setGalleryUrls] = useState<GalleryImageItem[]>([])
  const [bio, setBio] = useState('')
  const [socials, setSocials] = useState<SocialProfiles>({})
  const [status, setStatus] = useState<'active' | 'former' | 'hiatus'>('active')
  const [sourceUrl, setSourceUrl] = useState('')
  const [primaryPlatform, setPrimaryPlatform] = useState<'' | 'youtube' | 'twitch' | 'kick'>('')
  const [isFeaturedTrending, setIsFeaturedTrending] = useState(false)
  const [peakViewersWeek, setPeakViewersWeek] = useState(0)
  const [peakViewersMonth, setPeakViewersMonth] = useState(0)
  const [avgViewersWeek, setAvgViewersWeek] = useState(0)
  const [avgViewersMonth, setAvgViewersMonth] = useState(0)
  const [hoursWatchedWeek, setHoursWatchedWeek] = useState(0)
  const [hoursWatchedMonth, setHoursWatchedMonth] = useState(0)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [audienceSyncing, setAudienceSyncing] = useState(false)
  const [returnedTask, setReturnedTask] = useState<ReturnedReviewTask | null>(null)
  const [resubmitNote, setResubmitNote] = useState('')

  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.searchParams.has('audienceConnection')) {
      url.searchParams.delete('audienceConnection')
      window.history.replaceState({}, '', url.toString())
    }
  }, [])

  useEffect(() => {
    let active = true
    void (async () => {
      const task = await fetchReturnedTaskForPage(['creator'])
      if (!active || !task) return
      const p = task.payload ?? {}
      setEditingId(
        (typeof p.id === 'string' && p.id) || task.entityId || null
      )
      setName(typeof p.name === 'string' ? p.name : '')
      setRealName(typeof p.realName === 'string' ? p.realName : '')
      setOrgId(typeof p.orgId === 'string' ? p.orgId : '')
      setPrimaryGameId(
        typeof p.primaryGameId === 'string' ? p.primaryGameId : ''
      )
      setCategory(
        typeof p.category === 'string' ? p.category : 'Content Creator'
      )
      setNationality(
        typeof p.nationality === 'string' ? p.nationality : 'India'
      )
      setPhotoUrl(typeof p.photoUrl === 'string' ? p.photoUrl : '')
      setGalleryUrls(
        Array.isArray(p.galleryUrls)
          ? (p.galleryUrls as GalleryImageItem[])
          : []
      )
      setBio(typeof p.bio === 'string' ? p.bio : '')
      setSocials(
        p.socials && typeof p.socials === 'object'
          ? (p.socials as SocialProfiles)
          : {}
      )
      setStatus(
        p.status === 'former' || p.status === 'hiatus' ? p.status : 'active'
      )
      setSourceUrl(
        typeof p.sourceUrl === 'string'
          ? p.sourceUrl
          : (task.sourceUrl ?? '')
      )
      setReturnedTask(task)
      setResubmitNote('')
      setErrorMsg(null)
      setModalOpen(true)
    })()
    return () => {
      active = false
    }
  }, [])

  function openNewModal() {
    setEditingId(null)
    setName('')
    setRealName('')
    setOrgId('')
    setPrimaryGameId('')
    setCategory('Content Creator')
    setNationality('India')
    setPhotoUrl('')
    setGalleryUrls([])
    setBio('')
    setSocials({})
    setStatus('active')
    setSourceUrl('')
    setPrimaryPlatform('')
    setIsFeaturedTrending(false)
    setPeakViewersWeek(0)
    setPeakViewersMonth(0)
    setAvgViewersWeek(0)
    setAvgViewersMonth(0)
    setHoursWatchedWeek(0)
    setHoursWatchedMonth(0)
    setErrorMsg(null)
    setModalOpen(true)
  }

  function startEdit(c: CreatorItem) {
    setEditingId(c.id)
    setName(c.name)
    setRealName(c.realName ?? '')
    setOrgId(c.orgId ?? '')
    setPrimaryGameId(c.primaryGameId ?? '')
    setCategory(c.category)
    setNationality(c.nationality || 'India')
    setPhotoUrl(c.photoUrl ?? '')
    setGalleryUrls(c.galleryUrls ?? [])
    setBio(c.bio ?? '')
    setSocials(c.socials ?? {})
    setStatus((c.status as 'active' | 'former' | 'hiatus') ?? 'active')
    setSourceUrl(c.sourceUrl ?? '')
    setPrimaryPlatform(
      c.primaryPlatform === 'youtube' || c.primaryPlatform === 'twitch' || c.primaryPlatform === 'kick'
        ? c.primaryPlatform
        : ''
    )
    setIsFeaturedTrending(Boolean(c.isFeaturedTrending))
    setPeakViewersWeek(c.peakViewersWeek ?? 0)
    setPeakViewersMonth(c.peakViewersMonth ?? 0)
    setAvgViewersWeek(c.avgViewersWeek ?? 0)
    setAvgViewersMonth(c.avgViewersMonth ?? 0)
    setHoursWatchedWeek(c.hoursWatchedWeek ?? 0)
    setHoursWatchedMonth(c.hoursWatchedMonth ?? 0)
    setErrorMsg(null)
    setModalOpen(true)
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setErrorMsg(null)
    try {
      const payloadBody = {
        ...(editingId ? { id: editingId } : {}),
        orgId: orgId || null,
        primaryGameId: primaryGameId || null,
        name,
        realName: realName || null,
        category,
        nationality,
        photoUrl: photoUrl || null,
        galleryUrls,
        bio: bio || null,
        socials,
        status,
        sourceUrl: sourceUrl || null,
        primaryPlatform: primaryPlatform || null,
        isFeaturedTrending,
        peakViewersWeek: Math.max(0, Math.round(Number(peakViewersWeek) || 0)),
        peakViewersMonth: Math.max(0, Math.round(Number(peakViewersMonth) || 0)),
        avgViewersWeek: Math.max(0, Math.round(Number(avgViewersWeek) || 0)),
        avgViewersMonth: Math.max(0, Math.round(Number(avgViewersMonth) || 0)),
        hoursWatchedWeek: Math.max(0, Math.round(Number(hoursWatchedWeek) || 0)),
        hoursWatchedMonth: Math.max(0, Math.round(Number(hoursWatchedMonth) || 0)),
      }

      if (returnedTask) {
        const res = await resubmitReturnedTask({
          id: returnedTask.id,
          payload: payloadBody,
          sourceUrl: sourceUrl || returnedTask.sourceUrl || null,
          resubmitNote,
        })
        if (!res.ok) {
          setErrorMsg(res.error ?? 'Failed to resubmit creator')
          return
        }
        setReturnedTask(null)
        setResubmitNote('')
        clearReturnedReviewQueryParam()
        setModalOpen(false)
        router.refresh()
        return
      }

      const res = await fetch('/api/creators', {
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
        setErrorMsg(data.error ?? 'Failed to save creator')
        return
      }
      if (data.queued) {
        setErrorMsg(null)
        alert(
          data.message ??
            'Creator submitted to Review Queue for Lead Approval!'
        )
        setModalOpen(false)
        return
      }
      const listRes = await fetch('/api/creators')
      const listData = (await listRes.json()) as { creators?: CreatorItem[] }
      if (listData.creators) setCreators(listData.creators)
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  async function syncAudienceCounts() {
    setAudienceSyncing(true)
    try {
      const response = await fetch('/api/sync-creator-audience', { method: 'POST' })
      const result = (await response.json()) as {
        error?: string
        platforms?: {
          platform: string
          updated: number
          failed: number
          skippedReason?: string
          issues?: string[]
        }[]
      }
      if (!response.ok) {
        alert(result.error ?? 'Failed to sync creator audience counts.')
        return
      }
      const summary = (result.platforms ?? [])
        .map((item) => {
          const issues = item.issues?.length ? `\n${item.issues.join('\n')}` : ''
          return `${item.platform}: ${item.updated} updated, ${item.failed} failed${item.skippedReason ? ` (${item.skippedReason})` : ''}${issues}`
        })
        .join('\n\n')
      alert(summary || 'No creator audience data was synced.')
      router.refresh()
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to sync creator audience counts.')
    } finally {
      setAudienceSyncing(false)
    }
  }

  async function confirmArchive() {
    if (!archiveTarget) return
    setArchiving(true)
    try {
      const res = await fetch('/api/archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityType: 'creator', id: archiveTarget.id }),
      })
      if (res.ok) {
        setCreators((prev) => prev.filter((item) => item.id !== archiveTarget.id))
        setArchiveTarget(null)
      }
    } finally {
      setArchiving(false)
    }
  }

  const visibleCreators = useMemo(() => {
    const q = search.trim().toLowerCase()
    return creators.filter((c) => {
      if (filterOrgId === 'independent' && c.orgId) return false
      if (
        filterOrgId !== 'all' &&
        filterOrgId !== 'independent' &&
        c.orgId !== filterOrgId
      ) {
        return false
      }
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        (c.realName ?? '').toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        (c.orgName ?? '').toLowerCase().includes(q) ||
        (c.bio ?? '').toLowerCase().includes(q) ||
        Object.values(c.socials ?? {}).some((u) =>
          (u ?? '').toLowerCase().includes(q)
        )
      )
    })
  }, [creators, filterOrgId, search])

  return (
    <div className="space-y-6">
      {audienceConnectionStatus && (
        <div
          role="status"
          className="rounded-lg border border-[#6B2CD9]/50 bg-[#16161F] px-4 py-3 text-sm text-[#DDD6FE]"
        >
          {audienceConnectionStatus === 'connected'
            ? 'Platform account connected. Sync audience counts to load the latest data.'
            : 'Platform authorization was cancelled.'}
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
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search creator name, category, or org..."
              className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pl-10 pr-4 text-sm text-[#F4F1FA]"
            />
          </div>

          <div className="w-full sm:w-56">
            <SearchableSelect
              value={filterOrgId}
              onChange={setFilterOrgId}
              ariaLabel="Filter creators by organization"
              searchPlaceholder="Search organization..."
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              options={[
                { value: 'all', label: 'All Organizations' },
                { value: 'independent', label: 'Independent' },
                ...orgs.map((o) => ({
                  value: o.id,
                  label: o.name,
                  subtitle: o.shortCode,
                  keywords: `${o.name} ${o.shortCode}`,
                })),
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-md bg-[#16161F] px-3 py-2 font-mono text-xs font-semibold text-[#9A96A8]">
            {visibleCreators.length} creators
          </span>
          {isSuperAdmin && <SocialIdentityAuditButton scope="creator" />}
          {canArchive && <ArchivedEntitiesButton entityType="creator" />}
          <button
            type="button"
            onClick={() => void syncAudienceCounts()}
            disabled={audienceSyncing}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#2E2E3D] bg-[#16161F] px-3.5 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${audienceSyncing ? 'animate-spin' : ''}`} />
            <span>{audienceSyncing ? 'Syncing audience...' : 'Sync Audience Counts'}</span>
          </button>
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
            onClick={openNewModal}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 text-sm font-semibold text-white transition hover:bg-[#5A22BD]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Creator</span>
          </button>
        </div>
      </div>

      {/* Creators Grid */}
      {visibleCreators.length === 0 ? (
        <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-10 text-center text-sm text-[#9A96A8]">
          No creators match the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleCreators.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-xl border border-[#24242F] bg-[#0F0F15] p-5 transition hover:border-[#6B2CD9]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#6B2CD9] px-2.5 py-0.5 text-[11px] font-bold text-white">
                    {c.category}
                  </span>
                  <span className="rounded-full border border-[#24242F] bg-[#16161F] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#9A96A8]">
                    {c.status}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  {c.photoUrl ? (
                    <img
                      src={c.photoUrl}
                      alt={c.name}
                      className="h-12 w-12 shrink-0 rounded-lg border border-[#24242F] bg-[#0A0A0F] object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#24242F] bg-[#16161F] font-display text-sm font-bold text-[#C4B5FD]">
                      {c.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-lg font-bold text-[#F4F1FA]">
                      {c.name}
                    </h2>
                    <p className="truncate text-xs text-[#9A96A8]">
                      {c.realName ?? '—'} ·{' '}
                      {c.orgName ? `${c.orgName}` : 'Independent'} ·{' '}
                      {c.gameName}
                    </p>
                  </div>
                </div>

                {c.bio && (
                  <p className="mt-3 line-clamp-2 text-xs text-[#9A96A8]">
                    {c.bio}
                  </p>
                )}
              </div>

              <div className="mt-4 space-y-3 border-t border-[#24242F] pt-3.5">
                <SocialIconsRow socials={c.socials} />
                {(c.socials?.twitch || c.socials?.kick) && (
                  <div className="flex flex-wrap gap-2">
                    {c.socials.twitch && (
                      <a
                        href={`/api/creators/${encodeURIComponent(c.id)}/connect/twitch`}
                        className="rounded-md border border-[#24242F] bg-[#16161F] px-2.5 py-1.5 text-[10px] font-semibold text-[#C4B5FD] transition hover:border-[#9146FF]"
                      >
                        Connect Twitch
                      </a>
                    )}
                    {c.socials.kick && (
                      <a
                        href={`/api/creators/${encodeURIComponent(c.id)}/connect/kick`}
                        className="rounded-md border border-[#24242F] bg-[#16161F] px-2.5 py-1.5 text-[10px] font-semibold text-[#A7F3D0] transition hover:border-[#53FC18]"
                      >
                        Connect Kick
                      </a>
                    )}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(c)}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
                  >
                    <Pencil className="h-3.5 w-3.5 text-[#C4B5FD]" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setArchiveTarget(c)}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#3A121B] px-3 text-xs font-semibold text-[#FCA5A5] transition hover:bg-[#B3223A] hover:text-white"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>Archive</span>
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm(`Permanently delete creator "${c.name}"?`)) return
                        const res = await fetch(`/api/creators?id=${encodeURIComponent(c.id)}`, { method: 'DELETE' })
                        if (res.ok) {
                          setCreators((prev) => prev.filter((item) => item.id !== c.id))
                          router.refresh()
                        } else {
                          const data = (await res.json().catch(() => ({}))) as { error?: string }
                          alert(data.error ?? 'Failed to delete creator')
                        }
                      }}
                      aria-label={`Delete ${c.name}`}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3 text-xs font-semibold text-[#FCA5A5] transition hover:bg-[#5B1A29]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Creator Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setReturnedTask(null)
          clearReturnedReviewQueryParam()
        }}
        title={editingId ? `Edit Creator: ${name}` : 'Add Content Creator / Staff'}
        subtitle="Manage creator profile, organization link, R2 photo, and social channels."
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setModalOpen(false)
                setReturnedTask(null)
                clearReturnedReviewQueryParam()
              }}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="creator-form"
              disabled={saving}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : returnedTask
                  ? 'Save & Resubmit'
                  : editingId
                    ? 'Update Creator'
                    : 'Save Creator'}
            </button>
          </>
        }
      >
        <form id="creator-form" onSubmit={onSubmit} className="space-y-4">
          <ReturnedTaskBanner
            task={returnedTask}
            resubmitNote={resubmitNote}
            onResubmitNoteChange={setResubmitNote}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Creator Name
              </label>
              <input
                required
                placeholder="e.g. Mortal"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Real Name
              </label>
              <input
                placeholder="Optional"
                value={realName}
                onChange={(e) => setRealName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                {CREATOR_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Organization
              </label>
              <SearchableSelect
                value={orgId}
                onChange={setOrgId}
                ariaLabel="Creator organization"
                searchPlaceholder="Search org name or tag..."
                className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
                options={[
                  { value: '', label: 'Independent / None' },
                  ...orgs.map((o) => ({
                    value: o.id,
                    label: o.name,
                    subtitle: o.shortCode,
                    keywords: `${o.name} ${o.shortCode}`,
                  })),
                ]}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Primary Game
              </label>
              <SearchableSelect
                value={primaryGameId}
                onChange={setPrimaryGameId}
                ariaLabel="Creator primary game"
                searchPlaceholder="Search game..."
                className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
                options={[
                  { value: '', label: 'Multi-Game' },
                  ...games.map((g) => ({
                    value: g.id,
                    label: g.shortName,
                  })),
                ]}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as 'active' | 'former' | 'hiatus')
                }
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="active">Active</option>
                <option value="hiatus">Hiatus</option>
                <option value="former">Former</option>
              </select>
            </div>
          </div>

          <ImageUploadField
            label="Profile Photo (R2)"
            value={photoUrl}
            onChange={setPhotoUrl}
            folder="players"
          />

          <GalleryUploadField
            label="Creator Photo Gallery"
            value={galleryUrls}
            onChange={setGalleryUrls}
            folder="creators"
          />

          <SocialLinksFields socials={socials} onChange={setSocials} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Nationality
              </label>
              <input
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Verification Source URL
              </label>
              <input
                type="url"
                placeholder="https://..."
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#2E2E3D]/60 bg-[#0F0B1D] p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#C4B5FD]">
                Homepage Trending &amp; Viewership (YouTube / Twitch / Kick)
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#E4DDF7]">
                <input
                  type="checkbox"
                  checked={isFeaturedTrending}
                  onChange={(e) => setIsFeaturedTrending(e.target.checked)}
                  className="h-4 w-4 rounded border-[#2E2E3D] accent-[#8B5CF6]"
                />
                Feature in Trending
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">Primary Platform</label>
                <select
                  value={primaryPlatform}
                  onChange={(e) => setPrimaryPlatform(e.target.value as '' | 'youtube' | 'twitch' | 'kick')}
                  className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
                >
                  <option value="">Auto / Unassigned</option>
                  <option value="youtube">YouTube</option>
                  <option value="twitch">Twitch</option>
                  <option value="kick">Kick</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">Peak Viewers (Week)</label>
                <input
                  type="number"
                  min={0}
                  value={peakViewersWeek}
                  onChange={(e) => setPeakViewersWeek(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 font-mono text-sm text-[#F4F1FA]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase text-[#9A96A8]">Peak Viewers (Month)</label>
                <input
                  type="number"
                  min={0}
                  value={peakViewersMonth}
                  onChange={(e) => setPeakViewersMonth(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 font-mono text-sm text-[#F4F1FA]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
              Bio
            </label>
            <textarea
              rows={2}
              placeholder="Creator bio and streaming schedule..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] p-3 text-sm text-[#F4F1FA]"
            />
          </div>

          {errorMsg && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {errorMsg}
            </p>
          )}
        </form>
      </ModalDialog>

      <BulkImportModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        mode="creators"
        games={games.map((g) => ({ ...g, rolesSchema: [] }))}
        orgs={orgs}
        existing={creators.map((c) => ({ name: c.name }))}
        onImported={async () => {
          const listRes = await fetch('/api/creators')
          const listData = (await listRes.json().catch(() => ({}))) as {
            creators?: CreatorItem[]
          }
          if (listData.creators) setCreators(listData.creators)
          router.refresh()
        }}
      />

      {/* Archive Confirmation Modal */}
      <ModalDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        title="Archive Creator"
        subtitle="You can restore archived creators later if needed."
        footer={
          <>
            <button
              type="button"
              onClick={() => setArchiveTarget(null)}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={archiving}
              onClick={confirmArchive}
              className="h-11 rounded-lg bg-[#B3223A] px-5 text-sm font-semibold text-white hover:bg-[#991B30] disabled:opacity-60"
            >
              {archiving ? 'Archiving...' : 'Confirm Archive'}
            </button>
          </>
        }
      >
        <p className="rounded-lg border border-[#24242F] bg-[#0A0A0F] p-4 text-sm text-[#9A96A8]">
          Archive <strong className="text-[#F4F1FA]">{archiveTarget?.name}</strong>?
        </p>
      </ModalDialog>
    </div>
  )
}
