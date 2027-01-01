'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FileSpreadsheet, Globe2, Lock, Plus, Search, ShieldCheck, Trash2, Unlock } from 'lucide-react'
import type { GalleryImageItem, SocialProfiles } from '@esportstalks/backend'
import { ESPORTS_REGIONS } from '@/lib/regions'
import { ArchivedEntitiesButton } from '@/components/archived-entities-button'
import { BulkImportModal } from '@/components/bulk-import-modal'
import { DuplicateWarningBanner } from '@/components/duplicate-warning-banner'
import { GalleryUploadField } from '@/components/gallery-upload-field'
import { ImageUploadField } from '@/components/image-upload-field'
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

interface GameOption {
  id: string
  name: string
  shortName: string
  logoUrl?: string | null
  accentColor?: string
}

interface OrgSummary {
  id: string
  slug: string
  name: string
  shortCode: string
  region: string
  country: string
  foundedYear: number | null
  disbandedYear?: number | null
  headquarters?: string | null
  ceo?: string | null
  founders?: string[]
  sponsors?: string[]
  logoUrl?: string | null
  bannerUrl?: string | null
  socials?: SocialProfiles
  status: string
  aliases: { id: string; aliasName: string }[]
  teams: { id: string; name: string; tag: string; gameName: string }[]
  playerCount: number
  isVerified?: boolean
  createdByEmail?: string | null
  updatedByEmail?: string | null
}

export function OrgsManager({
  initialOrgs,
  games = [],
  canEdit = true,
  canVerify = false,
  canArchive = false,
  canDelete = false,
  isSuperAdmin = false,
}: {
  initialOrgs: OrgSummary[]
  games?: GameOption[]
  canEdit?: boolean
  canVerify?: boolean
  canArchive?: boolean
  canDelete?: boolean
  isSuperAdmin?: boolean
}) {
  const router = useRouter()
  const [orgs, setOrgs] = useState(initialOrgs)
  const [search, setSearch] = useState('')
  const [regionFilter, setRegionFilter] = useState('all')
  const [healthFilter, setHealthFilter] = useState<'all' | 'missing_logo' | 'missing_country' | 'unverified'>('all')
  const [groupByRegion, setGroupByRegion] = useState(false)
  const [page, setPage] = useState(1)
  const pageSize = 24
  const [modalOpen, setModalOpen] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bannerMsg, setBannerMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [shortCode, setShortCode] = useState('')
  const [country, setCountry] = useState('India')
  const [region, setRegion] = useState('IN')
  const [customRegion, setCustomRegion] = useState('')
  const [selectedGameIds, setSelectedGameIds] = useState<string[]>([])
  const [foundedYear, setFoundedYear] = useState('')
  const [disbandedYear, setDisbandedYear] = useState('')
  const [headquarters, setHeadquarters] = useState('')
  const [ceo, setCeo] = useState('')
  const [foundersText, setFoundersText] = useState('')
  const [sponsorsText, setSponsorsText] = useState('')
  const [aliasesText, setAliasesText] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [bannerUrl, setBannerUrl] = useState('')
  const [galleryUrls, setGalleryUrls] = useState<GalleryImageItem[]>([])
  const [socials, setSocials] = useState<SocialProfiles>({})
  const [bio, setBio] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [returnedTask, setReturnedTask] = useState<ReturnedReviewTask | null>(null)
  const [resubmitNote, setResubmitNote] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const task = await fetchReturnedTaskForPage(['org'])
      if (!active || !task) return
      const p = task.payload ?? {}
      setName(typeof p.name === 'string' ? p.name : '')
      setSlug(typeof p.slug === 'string' ? p.slug : '')
      setShortCode(typeof p.shortCode === 'string' ? p.shortCode : '')
      setCountry(typeof p.country === 'string' ? p.country : 'India')
      const rCode = typeof p.region === 'string' ? p.region : 'IN'
      if (ESPORTS_REGIONS.some((reg) => reg.code === rCode)) {
        setRegion(rCode)
        setCustomRegion('')
      } else {
        setRegion('__CUSTOM__')
        setCustomRegion(rCode)
      }
      setFoundedYear(
        p.foundedYear !== null && p.foundedYear !== undefined
          ? String(p.foundedYear)
          : ''
      )
      setDisbandedYear(
        p.disbandedYear !== null && p.disbandedYear !== undefined
          ? String(p.disbandedYear)
          : ''
      )
      setHeadquarters(typeof p.headquarters === 'string' ? p.headquarters : '')
      setCeo(typeof p.ceo === 'string' ? p.ceo : '')
      setFoundersText(
        Array.isArray(p.founders) ? (p.founders as string[]).join(', ') : ''
      )
      setSponsorsText(
        Array.isArray(p.sponsors) ? (p.sponsors as string[]).join(', ') : ''
      )
      setAliasesText(
        Array.isArray(p.aliases) ? (p.aliases as string[]).join(', ') : ''
      )
      setSelectedGameIds(
        Array.isArray(p.gameIds) ? (p.gameIds as string[]) : []
      )
      setWebsiteUrl(typeof p.websiteUrl === 'string' ? p.websiteUrl : '')
      setLogoUrl(typeof p.logoUrl === 'string' ? p.logoUrl : '')
      setBannerUrl(typeof p.bannerUrl === 'string' ? p.bannerUrl : '')
      setGalleryUrls(
        Array.isArray(p.galleryUrls)
          ? (p.galleryUrls as GalleryImageItem[])
          : []
      )
      setSocials(
        p.socials && typeof p.socials === 'object'
          ? (p.socials as SocialProfiles)
          : {}
      )
      setBio(typeof p.bio === 'string' ? p.bio : '')
      setReturnedTask(task)
      setResubmitNote('')
      setMsg(null)
      setModalOpen(true)
    })()
    return () => {
      active = false
    }
  }, [])

  const regionCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const o of orgs) {
      const code = (o.region || 'IN').trim().toUpperCase()
      map.set(code, (map.get(code) ?? 0) + 1)
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [orgs])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orgs.filter((o) => {
      const orgRegion = (o.region || 'IN').trim().toUpperCase()
      if (regionFilter !== 'all' && orgRegion !== regionFilter) return false
      if (healthFilter === 'missing_logo' && o.logoUrl && o.logoUrl.trim()) return false
      if (healthFilter === 'missing_country' && o.country && o.country.trim()) return false
      if (healthFilter === 'unverified' && o.isVerified) return false
      if (!q) return true
      return (
        o.name.toLowerCase().includes(q) ||
        o.shortCode.toLowerCase().includes(q) ||
        o.country.toLowerCase().includes(q) ||
        orgRegion.toLowerCase().includes(q)
      )
    })
  }, [orgs, search, regionFilter, healthFilter])

  const groupedByRegion = useMemo(() => {
    const groups = new Map<string, OrgSummary[]>()
    for (const o of filtered) {
      const code = (o.region || 'IN').trim().toUpperCase()
      const list = groups.get(code) ?? []
      list.push(o)
      groups.set(code, list)
    }
    return Array.from(groups.entries()).sort(
      (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])
    )
  }, [filtered])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  )

  async function toggleVerifyOrg(o: OrgSummary) {
    const next = !o.isVerified
    const res = await fetch('/api/verify-entity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entityType: 'org', id: o.id, verified: next }),
    })
    if (res.ok) {
      setOrgs((prev) =>
        prev.map((item) => (item.id === o.id ? { ...item, isVerified: next } : item))
      )
      setBannerMsg(
        next ? `Locked "${o.name}" as Verified.` : `Unlocked "${o.name}".`
      )
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    try {
      const aliases = aliasesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      const founders = foundersText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      const sponsors = sponsorsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

      const resolvedRegion =
        region === '__CUSTOM__'
          ? (customRegion.trim().toUpperCase() || 'GLOBAL')
          : region

      const payloadBody = {
        ...(typeof returnedTask?.payload?.id === 'string'
          ? { id: returnedTask.payload.id }
          : returnedTask?.entityId
            ? { id: returnedTask.entityId }
            : {}),
        name,
        slug: slug.trim() || undefined,
        shortCode,
        country,
        region: resolvedRegion,
        foundedYear: foundedYear ? Number(foundedYear) : null,
        disbandedYear: disbandedYear ? Number(disbandedYear) : null,
        headquarters: headquarters || null,
        ceo: ceo || null,
        founders,
        sponsors,
        logoUrl: logoUrl || null,
        bannerUrl: bannerUrl || null,
        galleryUrls,
        websiteUrl,
        socials,
        bio,
        aliases,
        gameIds: selectedGameIds,
      }

      if (returnedTask) {
        const res = await resubmitReturnedTask({
          id: returnedTask.id,
          payload: payloadBody,
          sourceUrl: returnedTask.sourceUrl,
          resubmitNote,
        })
        if (!res.ok) {
          setMsg(res.error ?? 'Failed to resubmit organization')
          return
        }
        setReturnedTask(null)
        setResubmitNote('')
        clearReturnedReviewQueryParam()
        setBannerMsg('Organization revised & resubmitted to Review Queue!')
        setModalOpen(false)
        router.refresh()
        return
      }

      const res = await fetch('/api/orgs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      })
      const data = (await res.json()) as {
        error?: string
        queued?: boolean
        message?: string
        org?: { id: string; slug: string; name: string; shortCode: string }
      }
      if (!res.ok) {
        setMsg(data.error ?? 'Failed to save organization')
        return
      }
      if (data.queued) {
        setBannerMsg(
          data.message ??
            'Organization submitted to Review Queue for Lead Approval!'
        )
        setName('')
        setShortCode('')
        setModalOpen(false)
        return
      }
      if (!data.org) {
        setMsg('Failed to save organization')
        return
      }
      setOrgs((prev) => [
        ...prev.filter((o) => o.id !== data.org!.id),
        {
          ...data.org!,
          region: resolvedRegion,
          country,
          foundedYear: foundedYear ? Number(foundedYear) : null,
          disbandedYear: disbandedYear ? Number(disbandedYear) : null,
          headquarters: headquarters || null,
          ceo: ceo || null,
          founders,
          sponsors,
          logoUrl: logoUrl || null,
          bannerUrl: bannerUrl || null,
          socials,
          status: 'active',
          aliases: aliases.map((a, idx) => ({ id: String(idx), aliasName: a })),
          teams: selectedGameIds.map((gid, idx) => {
            const gm = games.find((g) => g.id === gid)
            return {
              id: `temp-${idx}`,
              name,
              tag: shortCode.toUpperCase(),
              gameName: gm?.shortName ?? 'Game',
            }
          }),
          playerCount: 0,
        },
      ])
      setName('')
      setSlug('')
      setShortCode('')
      setCustomRegion('')
      setSelectedGameIds([])
      setFoundedYear('')
      setDisbandedYear('')
      setHeadquarters('')
      setCeo('')
      setFoundersText('')
      setLogoUrl('')
      setBannerUrl('')
      setGalleryUrls([])
      setSponsorsText('')
      setAliasesText('')
      setWebsiteUrl('')
      setLogoUrl('')
      setBannerUrl('')
      setSocials({})
      setBio('')
      setModalOpen(false)
    } finally {
      setSaving(false)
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

      {/* Toolbar & Region Filter Strip */}
      <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A96A8]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search organizations by name, tag, region, or country..."
              className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pl-10 pr-4 text-sm text-[#F4F1FA]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setGroupByRegion((v) => !v)}
              className={`inline-flex h-11 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition ${
                groupByRegion
                  ? 'border-[#8B5CF6] bg-[#231048] text-white'
                  : 'border-[#24242F] bg-[#16161F] text-[#C4B5FD] hover:border-[#6B2CD9]'
              }`}
            >
              <Globe2 className="h-4 w-4" />
              <span>{groupByRegion ? 'Grouped by Region' : 'Divide by Region'}</span>
            </button>
            <span className="inline-flex h-11 items-center rounded-lg border border-[#24242F] bg-[#16161F] px-3.5 font-mono text-xs font-semibold text-[#9A96A8]">
              {filtered.length} {filtered.length === 1 ? 'org' : 'orgs'}
            </span>
            {isSuperAdmin && <SocialIdentityAuditButton scope="org" />}
            {canArchive && <ArchivedEntitiesButton entityType="org" />}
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
                  onClick={() => {
                    setMsg(null)
                    setModalOpen(true)
                  }}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 text-sm font-semibold text-white transition hover:bg-[#5A22BD]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Organization</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Region Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#24242F]/70 pt-3">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
            Regions:
          </span>
          <button
            type="button"
            onClick={() => {
              setRegionFilter('all')
              setPage(1)
            }}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              regionFilter === 'all'
                ? 'bg-[#6B2CD9] text-white'
                : 'border border-[#24242F] bg-[#0A0A0F] text-[#9A96A8] hover:text-white'
            }`}
          >
            All ({orgs.length})
          </button>
          {regionCounts.map(([code, count]) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setRegionFilter(code)
                setPage(1)
              }}
              className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition ${
                regionFilter === code
                  ? 'bg-[#6B2CD9] text-white'
                  : 'border border-[#24242F] bg-[#0A0A0F] text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white'
              }`}
            >
              {code} ({count})
            </button>
          ))}
        </div>

        {/* Asset Health Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#24242F]/50 pt-2.5">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
            Data Health:
          </span>
          {(
            [
              ['all', 'All', orgs.length],
              ['missing_logo', 'Missing Logo', orgs.filter((o) => !o.logoUrl?.trim()).length],
              ['missing_country', 'Missing Country', orgs.filter((o) => !o.country?.trim()).length],
              ['unverified', 'Unverified', orgs.filter((o) => !o.isVerified).length],
            ] as const
          ).map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setHealthFilter(key)
                setPage(1)
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                healthFilter === key
                  ? 'bg-amber-500 text-black'
                  : 'border border-[#24242F] bg-[#0A0A0F] text-slate-300 hover:border-amber-400/50 hover:text-white'
              }`}
            >
              {label} ({count})
            </button>
          ))}
        </div>
      </div>

      {/* Full-width 3-col Organizations Grid (Flat or Divided by Region) */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-12 text-center">
          <p className="font-display text-base font-bold text-[#F4F1FA]">
            No organizations found
          </p>
          <p className="mt-1 text-xs text-[#9A96A8]">
            {search.trim() || regionFilter !== 'all'
              ? 'Try clearing your search or region filter.'
              : 'Click "Add Organization" above to create your first organization.'}
          </p>
        </div>
      ) : groupByRegion && regionFilter === 'all' ? (
        <div className="space-y-8">
          {groupedByRegion.map(([regCode, regOrgs]) => (
            <section key={regCode} className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#24242F] pb-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#6B2CD9] px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                    {regCode}
                  </span>
                  <h2 className="font-display text-base font-bold text-[#F4F1FA]">
                    Region: {regCode}
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#9A96A8]">
                  {regOrgs.length} {regOrgs.length === 1 ? 'org' : 'orgs'}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {regOrgs.map((o) => (
                  <div
                    key={o.id}
                    className="flex h-full flex-col justify-between rounded-xl border border-[#24242F] bg-[#0F0F15] p-5 transition hover:border-[#6B2CD9]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-[#16161F] px-2.5 py-1 font-mono font-bold text-[#C4B5FD]">
                            [{o.shortCode}]
                          </span>
                          <span className="rounded bg-[#0A0A0F] px-2 py-0.5 font-mono text-[10px] font-bold text-[#9A96A8]">
                            {o.region}
                          </span>
                          {o.isVerified && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#123828] px-2 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                              <ShieldCheck className="h-3 w-3" />
                              Verified
                            </span>
                          )}
                        </div>
                        <span className="truncate text-[11px] font-medium text-[#9A96A8]">
                          {o.playerCount} {o.playerCount === 1 ? 'player' : 'players'}
                        </span>
                      </div>

                      <Link
                        prefetch={false}
                        href={`/orgs/${o.slug || o.id}`}
                        className="group mt-4 flex items-center gap-3.5"
                      >
                        {o.logoUrl ? (
                          <img
                            src={o.logoUrl}
                            alt={o.name}
                            className="h-12 w-12 shrink-0 rounded-lg border border-[#24242F] bg-[#0A0A0F] object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#24242F] bg-[#16161F] font-display text-sm font-bold text-[#C4B5FD]">
                            {o.shortCode}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h2 className="truncate font-display text-lg font-bold leading-snug text-[#F4F1FA] group-hover:text-[#D8B4FE]">
                            {o.name}
                          </h2>
                          <p className="mt-0.5 truncate text-[11px] text-[#9A96A8]">
                            {o.aliases.length > 0
                              ? `Formerly: ${o.aliases.map((a) => a.aliasName).join(', ')}`
                              : `${o.region} · ${o.teams.length} ${o.teams.length === 1 ? 'roster' : 'rosters'}`}
                          </p>
                        </div>
                      </Link>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#24242F]/60 pt-3">
                      <Link
                        prefetch={false}
                        href={`/orgs/${o.slug || o.id}`}
                        className="inline-flex h-9 items-center rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
                      >
                        Manage Rosters →
                      </Link>
                      <span className="font-mono text-[10px] text-[#8B82A8]">
                        /{o.slug}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {paged.map((o) => (
            <div
              key={o.id}
              className="flex h-full flex-col justify-between rounded-xl border border-[#24242F] bg-[#0F0F15] p-5 transition hover:border-[#6B2CD9]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md bg-[#16161F] px-2.5 py-1 font-mono font-bold text-[#C4B5FD]">
                      [{o.shortCode}]
                    </span>
                    <span className="rounded bg-[#0A0A0F] px-2 py-0.5 font-mono text-[10px] font-bold text-[#9A96A8]">
                      {o.region}
                    </span>
                    {o.isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#123828] px-2 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                        <ShieldCheck className="h-3 w-3" />
                        Verified
                      </span>
                    )}
                  </div>
                  <span className="truncate text-[11px] font-medium text-[#9A96A8]">
                    {o.playerCount} {o.playerCount === 1 ? 'player' : 'players'}
                  </span>
                </div>

                <Link
                  prefetch={false}
                  href={`/orgs/${o.slug || o.id}`}
                  className="group mt-4 flex items-center gap-3.5"
                >
                  {o.logoUrl ? (
                    <img
                      src={o.logoUrl}
                      alt={o.name}
                      className="h-12 w-12 shrink-0 rounded-lg border border-[#24242F] bg-[#0A0A0F] object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#24242F] bg-[#16161F] font-display text-sm font-bold text-[#C4B5FD]">
                      {o.shortCode}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-display text-lg font-bold leading-snug text-[#F4F1FA] group-hover:text-[#D8B4FE]">
                      {o.name}
                    </h2>
                    <p className="mt-0.5 truncate text-[11px] text-[#9A96A8]">
                      {o.aliases.length > 0
                        ? `Formerly: ${o.aliases.map((a) => a.aliasName).join(', ')}`
                        : `${o.region} · ${o.teams.length} ${o.teams.length === 1 ? 'roster' : 'rosters'}`}
                    </p>
                    {o.founders && o.founders.length > 0 && (
                      <p className="mt-0.5 truncate text-[11px] text-[#C4B5FD]">
                        Founders: {o.founders.join(', ')}
                      </p>
                    )}
                  </div>
                </Link>
              </div>

              <div className="mt-5 space-y-3 border-t border-[#24242F] pt-4">
                <div className="flex min-h-[24px] flex-wrap items-center gap-1.5">
                  {o.teams.length > 0 ? (
                    o.teams.map((t) => (
                      <span
                        key={t.id}
                        className="rounded-md bg-[#6B2CD9] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white"
                      >
                        {t.gameName}
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] text-[#7E749E]">
                      No game rosters linked yet
                    </span>
                  )}
                </div>

                <SocialIconsRow socials={o.socials} />

                {(o.updatedByEmail || o.createdByEmail || o.slug) && (
                  <p className="truncate text-[10px] text-[#8B82A8]">
                    <span className="font-mono text-[#9A96A8]">/{o.slug}</span>
                    {(o.updatedByEmail || o.createdByEmail) &&
                      ` · Updated by ${o.updatedByEmail || o.createdByEmail}`}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 border-t border-[#24242F]/60 pt-3">
                  <div className="flex items-center gap-2">
                    <Link
                      prefetch={false}
                      href={`/orgs/${o.slug || o.id}`}
                      className="inline-flex h-9 items-center rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
                    >
                      Manage Rosters →
                    </Link>
                    {canVerify && (
                      <button
                        type="button"
                        onClick={() => toggleVerifyOrg(o)}
                        title={o.isVerified ? 'Unlock Verified Org' : 'Verify & Lock Org'}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border text-xs transition ${
                          o.isVerified
                            ? 'border-[#166534] bg-[#123828] text-[#6EE7B7]'
                            : 'border-[#24242F] bg-[#16161F] text-[#9A96A8] hover:text-white'
                        }`}
                      >
                        {o.isVerified ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                      </button>
                    )}
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm(`Permanently delete organization "${o.name}"?`)) return
                        const res = await fetch(`/api/orgs?id=${encodeURIComponent(o.id)}`, { method: 'DELETE' })
                        if (res.ok) {
                          setOrgs((prev) => prev.filter((item) => item.id !== o.id))
                          router.refresh()
                        } else {
                          const data = (await res.json().catch(() => ({}))) as { error?: string }
                          alert(data.error ?? 'Failed to delete organization')
                        }
                      }}
                      aria-label={`Delete ${o.name}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3 text-xs font-semibold text-[#FCA5A5] transition hover:bg-[#5B1A29]"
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

      <BulkImportModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        mode="orgs"
        existing={orgs.map((o) => ({ name: o.name, shortCode: o.shortCode }))}
        onImported={() => router.refresh()}
      />

      {!groupByRegion && totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-[#24242F] bg-[#0F0F15] px-4 py-3 text-xs text-[#9A96A8]">
          <span>
            Page {safePage} of {totalPages} ({filtered.length} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 rounded-lg border border-[#24242F] px-3 font-semibold text-[#F4F1FA] disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 rounded-lg border border-[#24242F] px-3 font-semibold text-[#F4F1FA] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Add Organization Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setReturnedTask(null)
          clearReturnedReviewQueryParam()
        }}
        title="Create Organization"
        subtitle="Add an esports organization with R2 logo, aliases, and social channels."
        maxWidth="max-w-xl"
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
              form="create-org-form"
              disabled={saving}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : returnedTask
                  ? 'Save & Resubmit'
                  : 'Save Organization'}
            </button>
          </>
        }
      >
        <form id="create-org-form" onSubmit={onSubmit} className="space-y-4">
          <ReturnedTaskBanner
            task={returnedTask}
            resubmitNote={resubmitNote}
            onResubmitNoteChange={setResubmitNote}
          />
          <DuplicateWarningBanner type="org" query={name || shortCode} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Organization Name
              </label>
              <input
                required
                placeholder="e.g. S8UL Esports"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                URL Slug (optional)
              </label>
              <input
                placeholder="e.g. s8ul-esports (auto from name)"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 font-mono text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Short Tag
              </label>
              <input
                required
                placeholder="e.g. S8UL"
                value={shortCode}
                onChange={(e) => setShortCode(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Founded Year
              </label>
              <input
                placeholder="e.g. 2019"
                type="number"
                value={foundedYear}
                onChange={(e) => setFoundedYear(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
              Region
            </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                {ESPORTS_REGIONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
                <option value="__CUSTOM__">Other / Custom Code...</option>
              </select>
              {region === '__CUSTOM__' && (
                <input
                  required
                  placeholder="Enter region code (e.g. OCE, CIS)"
                  value={customRegion}
                  onChange={(e) => setCustomRegion(e.target.value)}
                  className="mt-2 h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 font-mono text-xs text-[#F4F1FA]"
                />
              )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
              Country
            </label>
            <input
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="e.g. India, USA, South Korea, Brazil"
              className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          {games.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                  Competing Games (Auto-Create Divisions)
                </label>
                <span className="text-[11px] text-[#C4B5FD]">
                  {selectedGameIds.length} selected
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {games.map((g) => {
                  const checked = selectedGameIds.includes(g.id)
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() =>
                        setSelectedGameIds((prev) =>
                          prev.includes(g.id)
                            ? prev.filter((id) => id !== g.id)
                            : [...prev, g.id]
                        )
                      }
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition ${
                        checked
                          ? 'border-[#8B5CF6] bg-[#231048] text-white'
                          : 'border-[#24242F] bg-[#0A0A0F] text-[#C9C1E0] hover:border-[#6B2CD9]'
                      }`}
                    >
                      {g.logoUrl && (
                        <img
                          src={g.logoUrl}
                          alt={g.shortName}
                          className="h-5 w-5 shrink-0 rounded object-cover"
                        />
                      )}
                      <span className="truncate">{g.shortName}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Founders
              </label>
              <input
                placeholder="Comma-separated (e.g. MortaL, Thug, Goldy)"
                value={foundersText}
                onChange={(e) => setFoundersText(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                CEO / Management
              </label>
              <input
                placeholder="e.g. Sidharth Joshi"
                value={ceo}
                onChange={(e) => setCeo(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Headquarters
              </label>
              <input
                placeholder="e.g. Mumbai, Maharashtra"
                value={headquarters}
                onChange={(e) => setHeadquarters(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Disbanded Year
              </label>
              <input
                placeholder="Optional (if disbanded)"
                type="number"
                value={disbandedYear}
                onChange={(e) => setDisbandedYear(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Sponsors / Partners
              </label>
              <input
                placeholder="Comma-separated (e.g. iQOO, Red Bull)"
                value={sponsorsText}
                onChange={(e) => setSponsorsText(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ImageUploadField
              label="Organization Logo (R2)"
              value={logoUrl}
              onChange={setLogoUrl}
              folder="teams"
            />
            <ImageUploadField
              label="Banner Image (R2)"
              value={bannerUrl}
              onChange={setBannerUrl}
              folder="banners"
            />
          </div>

          <GalleryUploadField
            label="Organization Photo Gallery"
            value={galleryUrls}
            onChange={setGalleryUrls}
            folder="orgs"
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Past Aliases
              </label>
              <input
                placeholder="Comma-separated"
                value={aliasesText}
                onChange={(e) => setAliasesText(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Website URL
              </label>
              <input
                placeholder="https://..."
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <SocialLinksFields socials={socials} onChange={setSocials} />

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
              Organization Bio
            </label>
            <textarea
              rows={3}
              placeholder="Organization background and milestones..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] p-3 text-sm text-[#F4F1FA]"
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
