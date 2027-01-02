'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Eye, Loader2, Search, Trash2, X } from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { formatIstDateTime } from '@/lib/date-format'

interface ReviewItem {
  id: string
  submittedByEmail: string
  entityType: string
  entityId: string | null
  action: string
  payload: Record<string, unknown>
  sourceUrl: string | null
  status: string
  reviewedByEmail: string | null
  reviewNote: string | null
  createdAt: Date | string
}

type FilterTab = 'all' | 'pending' | 'delete_requests' | 'approved' | 'rejected'

const IMAGE_KEYS = new Set([
  'photoUrl',
  'logoUrl',
  'bannerUrl',
  'coverImageUrl',
  'imageUrl',
])

function formatFieldLabel(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function renderFieldValue(val: unknown): string {
  if (val === null || val === undefined || val === '') return '—'
  if (typeof val === 'boolean') return val ? 'Yes' : 'No'
  if (Array.isArray(val)) {
    if (val.length === 0) return '—'
    return val
      .map((v) =>
        typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v)
      )
      .join(', ')
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>).filter(
      ([, v]) => v !== null && v !== undefined && v !== ''
    )
    if (entries.length === 0) return '—'
    return entries.map(([k, v]) => `${k}: ${String(v)}`).join(' · ')
  }
  return String(val)
}

const IGNORED_DIFF_KEYS = new Set([
  'id',
  'createdAt',
  'updatedAt',
  'archivedAt',
  'archivedByEmail',
  'verifiedByEmail',
  'verifiedAt',
])

function normalizeCompare(val: unknown): string {
  if (val === null || val === undefined || val === '') return ''
  if (typeof val === 'string') return val.trim()
  if (typeof val === 'boolean' || typeof val === 'number') return String(val)
  try {
    return JSON.stringify(val)
  } catch {
    return String(val)
  }
}

function ReviewPreviewContent({
  item,
  note,
  onNoteChange,
}: {
  item: ReviewItem
  note: string
  onNoteChange: (val: string) => void
}) {
  const p = item.payload ?? {}
  const targetEntityId =
    item.entityId || (typeof p.id === 'string' && p.id.trim() ? p.id.trim() : null)

  const [diffLoading, setDiffLoading] = useState(false)
  const [currentRow, setCurrentRow] = useState<Record<string, unknown> | null>(null)
  const [hasExisting, setHasExisting] = useState(false)
  const [diffMode, setDiffMode] = useState<'changes' | 'all'>('changes')

  useEffect(() => {
    let active = true
    if (!targetEntityId) {
      setCurrentRow(null)
      setHasExisting(false)
      setDiffLoading(false)
      return
    }
    setDiffLoading(true)
    fetch(
      `/api/reviews/diff?entityType=${encodeURIComponent(item.entityType)}&entityId=${encodeURIComponent(targetEntityId)}`,
      { cache: 'no-store' }
    )
      .then((r) => (r.ok ? r.json() : { exists: false, current: null }))
      .then((d: { exists?: boolean; current?: Record<string, unknown> | null }) => {
        if (!active) return
        setHasExisting(Boolean(d.exists && d.current))
        setCurrentRow(d.current ?? null)
      })
      .catch(() => {
        if (!active) return
        setHasExisting(false)
        setCurrentRow(null)
      })
      .finally(() => {
        if (active) setDiffLoading(false)
      })
    return () => {
      active = false
    }
  }, [item.entityType, targetEntityId])

  const diffRows = useMemo(() => {
    const keys = new Set<string>()
    for (const k of Object.keys(p)) {
      if (!IGNORED_DIFF_KEYS.has(k)) keys.add(k)
    }
    if (currentRow && item.action === 'delete') {
      for (const k of Object.keys(currentRow)) {
        if (!IGNORED_DIFF_KEYS.has(k)) keys.add(k)
      }
    }
    const list: {
      key: string
      before: unknown
      after: unknown
      status: 'added' | 'changed' | 'removed' | 'same'
    }[] = []
    for (const key of Array.from(keys).sort()) {
      const before = currentRow ? currentRow[key] : undefined
      const after = item.action === 'delete' ? null : p[key]
      const bStr = normalizeCompare(before)
      const aStr = normalizeCompare(after)
      let status: 'added' | 'changed' | 'removed' | 'same' = 'same'
      if (!hasExisting) {
        status = aStr === '' ? 'same' : 'added'
      } else if (bStr === aStr) {
        status = 'same'
      } else if (bStr === '' && aStr !== '') {
        status = 'added'
      } else if (bStr !== '' && aStr === '') {
        status = 'removed'
      } else {
        status = 'changed'
      }
      if (!hasExisting && aStr === '') continue
      list.push({ key, before, after, status })
    }
    const order = { changed: 0, added: 1, removed: 2, same: 3 }
    return list.sort((a, b) => order[a.status] - order[b.status] || a.key.localeCompare(b.key))
  }, [p, currentRow, hasExisting, item.action])

  const diffCounts = useMemo(() => {
    let changed = 0
    let added = 0
    let removed = 0
    let same = 0
    for (const r of diffRows) {
      if (r.status === 'changed') changed++
      else if (r.status === 'added') added++
      else if (r.status === 'removed') removed++
      else same++
    }
    return { changed, added, removed, same }
  }, [diffRows])

  const shownDiffRows =
    diffMode === 'changes' && hasExisting
      ? diffRows.filter((r) => r.status !== 'same')
      : diffRows

  const imageDiffs = diffRows.filter((r) => IMAGE_KEYS.has(r.key) && (r.before || r.after))
  const headline =
    (typeof p.title === 'string' && p.title) ||
    (typeof p.ign === 'string' && p.ign) ||
    (typeof p.name === 'string' && p.name) ||
    (typeof p.shortName === 'string' && p.shortName) ||
    item.entityType

  const subtitle = [
    typeof p.realName === 'string' ? p.realName : null,
    typeof p.role === 'string' ? p.role : null,
    typeof p.category === 'string' ? p.category : null,
    typeof p.shortCode === 'string' ? `[${p.shortCode}]` : null,
    typeof p.tag === 'string' ? `[${p.tag}]` : null,
    typeof p.tier === 'string' ? p.tier : null,
    typeof p.nationality === 'string' ? p.nationality : null,
    typeof p.country === 'string' ? p.country : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const bodyText =
    (typeof p.contentMarkdown === 'string' && p.contentMarkdown) ||
    (typeof p.descriptionMarkdown === 'string' && p.descriptionMarkdown) ||
    (typeof p.bio === 'string' && p.bio) ||
    (typeof p.excerpt === 'string' && p.excerpt) ||
    (typeof p.summary === 'string' && p.summary) ||
    (typeof p.description === 'string' && p.description) ||
    null

  const imagePreviews = Object.entries(p)
    .filter(
      ([k, v]) =>
        IMAGE_KEYS.has(k) && typeof v === 'string' && v.trim().length > 0
    )
    .map(([k, v]) => ({ key: k, url: (v as string).trim() }))

  const galleryPreviews = Array.isArray(p.galleryUrls)
    ? (p.galleryUrls as Array<{ url?: string; caption?: string }>)
        .filter((g) => Boolean(g?.url))
        .map((g, idx) => ({
          key: `Gallery #${idx + 1}`,
          url: g.url!,
          caption: g.caption,
        }))
    : []

  const hiddenKeys = new Set([
    ...IMAGE_KEYS,
    'galleryUrls',
    'contentMarkdown',
    'descriptionMarkdown',
    'bio',
  ])

  const fieldEntries = Object.entries(p).filter(
    ([k, v]) =>
      !hiddenKeys.has(k) && v !== null && v !== undefined && v !== ''
  )

  return (
    <div className="space-y-4">
      {/* Summary Header */}
      <div className="rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#16161F] px-2 py-0.5 text-[11px] font-bold uppercase text-[#C4B5FD]">
            {item.entityType}
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
              item.action === 'delete'
                ? 'border border-rose-500/40 bg-rose-500/20 text-rose-200'
                : 'border border-[#24242F] bg-[#0F0F15] text-[#9A96A8]'
            }`}
          >
            {item.action === 'delete' ? 'DELETE REQUEST' : item.action}
          </span>
          <span className="text-[11px] text-[#9A96A8]">
            {formatIstDateTime(item.createdAt)}
          </span>
        </div>
        <h3 className="mt-2 font-display text-lg font-bold text-[#F4F1FA]">
          {headline}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[#9A96A8]">{subtitle}</p>
        )}
      </div>

      {/* Image Previews */}
      {(imagePreviews.length > 0 || galleryPreviews.length > 0) && (
        <div className="space-y-2 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#9A96A8]">
            Media Preview
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {imagePreviews.map((img) => (
              <div
                key={img.key}
                className="overflow-hidden rounded-lg border border-[#24242F] bg-[#0F0F15] p-2"
              >
                <p className="mb-1.5 text-[10px] font-semibold uppercase text-[#C4B5FD]">
                  {formatFieldLabel(img.key)}
                </p>
                <img
                  src={img.url}
                  alt={img.key}
                  className="max-h-40 w-full rounded object-contain bg-[#08070D]"
                />
              </div>
            ))}
            {galleryPreviews.map((img) => (
              <div
                key={img.key}
                className="overflow-hidden rounded-lg border border-[#24242F] bg-[#0F0F15] p-2"
              >
                <p className="mb-1.5 text-[10px] font-semibold uppercase text-[#C4B5FD]">
                  {img.caption || img.key}
                </p>
                <img
                  src={img.url}
                  alt={img.caption || img.key}
                  className="max-h-40 w-full rounded object-cover bg-[#08070D]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Body / Bio / Content Preview */}
      {bodyText && (
        <div className="space-y-1.5 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#9A96A8]">
            Content / Bio Preview
          </p>
          <p className="max-h-48 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-[#F4F1FA]">
            {bodyText}
          </p>
        </div>
      )}

      {/* Source URL */}
      {item.sourceUrl && (
        <div className="rounded-xl border border-[#24242F] bg-[#0A0A0F] p-3.5 text-xs">
          <span className="font-semibold text-[#9A96A8]">Source / Proof: </span>
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="break-all font-mono text-[#C4B5FD] underline"
          >
            {item.sourceUrl}
          </a>
        </div>
      )}

      {/* Delete / New Record Status Banner */}
      {item.action === 'delete' ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
          DELETE REQUEST — Approving will remove this live record. Review the current data below before confirming.
        </div>
      ) : diffLoading ? (
        <div className="rounded-xl border border-[#24242F] bg-[#0A0A0F] px-4 py-3 text-xs text-slate-400">
          Comparing requested changes with live database record...
        </div>
      ) : hasExisting ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2E2E3D] bg-[#14141C] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Live Comparison:
            </span>
            <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              {diffCounts.changed} Changed
            </span>
            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
              {diffCounts.added} Added
            </span>
            <span className="rounded-md bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
              {diffCounts.removed} Cleared
            </span>
            <span className="rounded-md bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] font-medium text-slate-400">
              {diffCounts.same} Same
            </span>
          </div>
          <div className="inline-flex rounded-lg border border-[#24242F] bg-[#0A0A0F] p-0.5">
            <button
              type="button"
              onClick={() => setDiffMode('changes')}
              className={`rounded-md px-2.5 py-1 text-[10px] font-bold transition ${
                diffMode === 'changes'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Changes Only
            </button>
            <button
              type="button"
              onClick={() => setDiffMode('all')}
              className={`rounded-md px-2.5 py-1 text-[10px] font-bold transition ${
                diffMode === 'all'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Fields
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-200">
          NEW RECORD — No existing record found in database. Every field below will be newly added.
        </div>
      )}

      {/* Side-by-Side Image Comparison when existing record has images */}
      {hasExisting && imageDiffs.length > 0 && (
        <div className="space-y-2 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#9A96A8]">
            Image Changes (Before vs After)
          </p>
          <div className="space-y-3">
            {imageDiffs.map((img) => {
              const changed = img.status !== 'same'
              return (
                <div
                  key={img.key}
                  className={`rounded-lg border p-3 ${
                    changed
                      ? 'border-amber-500/35 bg-amber-500/[0.04]'
                      : 'border-[#24242F] bg-[#0F0F15]'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-[#C4B5FD]">
                      {formatFieldLabel(img.key)}
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase text-slate-400">
                      {changed ? img.status : 'unchanged'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="mb-1 text-[9.5px] font-semibold uppercase text-slate-500">
                        Before (Live)
                      </p>
                      {typeof img.before === 'string' && img.before ? (
                        <img
                          src={img.before}
                          alt={`${img.key} before`}
                          className="max-h-32 w-full rounded bg-[#08070D] object-contain"
                        />
                      ) : (
                        <div className="flex h-20 items-center justify-center rounded border border-dashed border-[#2E2E3D] text-[10px] text-slate-500">
                          Empty
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="mb-1 text-[9.5px] font-semibold uppercase text-emerald-400">
                        After (Requested)
                      </p>
                      {typeof img.after === 'string' && img.after ? (
                        <img
                          src={img.after}
                          alt={`${img.key} after`}
                          className="max-h-32 w-full rounded bg-[#08070D] object-contain"
                        />
                      ) : (
                        <div className="flex h-20 items-center justify-center rounded border border-dashed border-rose-500/35 text-[10px] text-rose-400">
                          Removed
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Before vs After Field Diff Table */}
      <div className="overflow-hidden rounded-xl border border-[#24242F] bg-[#0A0A0F]">
        <div className="grid grid-cols-12 gap-2 border-b border-[#24242F] bg-[#16161F] px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-[#C4B5FD]">
          <span className="col-span-3">Field</span>
          <span className="col-span-4">{hasExisting ? 'Before (Live Now)' : 'Status'}</span>
          <span className="col-span-5">After (Contributor Requested)</span>
        </div>
        <div className="max-h-80 divide-y divide-[#24242F]/60 overflow-y-auto">
          {shownDiffRows.length === 0 ? (
            <p className="p-4 text-xs text-slate-400">
              No field differences detected between live data and this submission.
            </p>
          ) : (
            shownDiffRows.map((row) => {
              const rowBg =
                row.status === 'changed'
                  ? 'bg-amber-500/[0.06]'
                  : row.status === 'added'
                    ? 'bg-emerald-500/[0.06]'
                    : row.status === 'removed'
                      ? 'bg-rose-500/[0.06]'
                      : ''
              return (
                <div
                  key={row.key}
                  className={`grid grid-cols-12 items-start gap-2 px-4 py-2.5 text-xs ${rowBg}`}
                >
                  <div className="col-span-3 min-w-0">
                    <p className="font-semibold text-slate-200">
                      {formatFieldLabel(row.key)}
                    </p>
                    <span
                      className={`mt-0.5 inline-block rounded px-1.5 py-0.2 font-mono text-[9px] font-bold uppercase ${
                        row.status === 'changed'
                          ? 'bg-amber-500/20 text-amber-300'
                          : row.status === 'added'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : row.status === 'removed'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-white/[0.05] text-slate-500'
                      }`}
                    >
                      {row.status}
                    </span>
                  </div>
                  <div className="col-span-4 break-words">
                    {hasExisting ? (
                      <span
                        className={
                          row.status === 'changed' || row.status === 'removed'
                            ? 'text-rose-300/90 line-through'
                            : 'text-slate-400'
                        }
                      >
                        {renderFieldValue(row.before)}
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] text-emerald-400">New field</span>
                    )}
                  </div>
                  <div className="col-span-5 break-words">
                    <span
                      className={
                        row.status === 'added' || row.status === 'changed'
                          ? 'font-semibold text-emerald-300'
                          : row.status === 'removed'
                            ? 'italic text-rose-400'
                            : 'text-slate-300'
                      }
                    >
                      {row.status === 'removed' ? '— (cleared)' : renderFieldValue(row.after)}
                    </span>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Reviewer Note Input for Pending Items */}
      {item.status === 'pending' && (
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#9A96A8]">
            Review Note (Optional)
          </label>
          <input
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="Add approval or return feedback..."
            className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
          />
        </div>
      )}

      {/* Collapsible Raw JSON */}
      <details className="rounded-xl border border-[#24242F] bg-[#0A0A0F] p-3">
        <summary className="cursor-pointer text-[11px] font-semibold text-[#9A96A8] hover:text-[#F4F1FA]">
          View Raw JSON Payload
        </summary>
        <pre className="mt-2 max-h-56 overflow-auto font-mono text-[11px] text-[#C4B5FD]">
          {JSON.stringify(item.payload, null, 2)}
        </pre>
      </details>
    </div>
  )
}

export function ReviewsManager({
  initialItems,
  totalPendingInDb,
  canDelete = false,
}: {
  initialItems: ReviewItem[]
  totalPendingInDb?: number
  canDelete?: boolean
}) {
  const router = useRouter()
  const [items, setItems] = useState(initialItems)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMorePending, setHasMorePending] = useState(
    (totalPendingInDb ?? 0) > initialItems.filter((i) => i.status === 'pending').length
  )
  const [hasMoreResolved, setHasMoreResolved] = useState(
    initialItems.filter((i) => i.status !== 'pending').length >= 20
  )
  const loadMoreRef = useRef<HTMLDivElement | null>(null)

  async function loadMoreReviews(bucket: 'pending' | 'resolved') {
    if (loadingMore) return
    const currentOffset = items.filter((i) =>
      bucket === 'pending' ? i.status === 'pending' : i.status !== 'pending'
    ).length
    setLoadingMore(true)
    try {
      const res = await fetch(
        `/api/reviews/more?bucket=${bucket}&offset=${currentOffset}&limit=40`,
        { cache: 'no-store' }
      )
      const json = (await res.json().catch(() => ({}))) as {
        items?: ReviewItem[]
        hasMore?: boolean
      }
      if (res.ok && Array.isArray(json.items)) {
        setItems((prev) => {
          const seen = new Set(prev.map((x) => x.id))
          const next = [...prev]
          for (const row of json.items!) {
            if (!seen.has(row.id)) next.push(row)
          }
          return next
        })
        if (bucket === 'pending') setHasMorePending(Boolean(json.hasMore))
        else setHasMoreResolved(Boolean(json.hasMore))
      }
    } finally {
      setLoadingMore(false)
    }
  }
  const [activeTab, setActiveTab] = useState<FilterTab>('pending')
  const [entityFilter, setEntityFilter] = useState('all')
  const [actionFilter, setActionFilter] = useState('all')
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('oldest')
  const [search, setSearch] = useState('')
  const [noteById, setNoteById] = useState<Record<string, string>>({})
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [inspectItem, setInspectItem] = useState<ReviewItem | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkNote, setBulkNote] = useState('')
  const [bulkBusy, setBulkBusy] = useState(false)

  function toggleSelected(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  async function handleBulkDecision(decision: 'approved' | 'returned') {
    if (selectedIds.length === 0) return
    setBulkBusy(true)
    setStatusMsg(null)
    let okCount = 0
    let failCount = 0
    const updatedMap = new Map<string, ReviewItem>()
    for (const id of selectedIds) {
      try {
        const res = await fetch('/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id,
            decision,
            reviewNote: bulkNote.trim() || null,
          }),
        })
        const data = (await res.json()) as { item?: ReviewItem }
        if (res.ok && data.item) {
          okCount++
          updatedMap.set(id, data.item)
        } else {
          failCount++
        }
      } catch {
        failCount++
      }
    }
    if (updatedMap.size > 0) {
      setItems((prev) =>
        prev.map((it) => (updatedMap.has(it.id) ? { ...it, ...updatedMap.get(it.id)! } : it))
      )
    }
    setSelectedIds([])
    setBulkNote('')
    setBulkBusy(false)
    setStatusMsg(
      `Bulk ${decision === 'approved' ? 'approve' : 'return'} finished: ${okCount} succeeded${failCount > 0 ? `, ${failCount} failed` : ''}.`
    )
    router.refresh()
  }

  async function handleDecision(
    id: string,
    decision: 'approved' | 'returned' | 'rejected'
  ) {
    setBusyId(id)
    setStatusMsg(null)
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          decision,
          reviewNote: noteById[id] || null,
        }),
      })
      const data = (await res.json()) as {
        error?: string
        item?: ReviewItem
      }
      if (!res.ok || !data.item) {
        const rawErr = data.error ?? 'Failed to process review'
        const friendlyErr = /UNIQUE constraint failed.*tournaments/i.test(rawErr) || /insert into "tournaments"/i.test(rawErr)
          ? 'Duplicate tournament: a tournament with this slug already exists for this game (check drafts too). Delete this duplicate review card or edit the existing draft instead.'
          : /UNIQUE constraint failed/i.test(rawErr)
            ? 'Duplicate record: an item with this same slug/identifier already exists.'
            : /FOREIGN KEY constraint failed/i.test(rawErr)
              ? 'Invalid reference: a linked game, org, team, or player was not found.'
              : /NOT NULL constraint failed/i.test(rawErr)
                ? 'Missing required field in this submission.'
                : rawErr.startsWith('Failed query:')
                  ? 'Save failed because a duplicate or invalid record already exists in the database.'
                  : rawErr
        setStatusMsg(friendlyErr)
        return
      }
      setItems((prev) =>
        prev.map((it) => (it.id === id ? { ...it, ...data.item! } : it))
      )
      setStatusMsg(
        decision === 'approved'
          ? 'Approved & published live! Submitter notified.'
          : 'Returned to submitter in My Activity with your feedback.'
      )
      if (inspectItem?.id === id) setInspectItem(null)
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  const tabs: { key: FilterTab; label: string; count: number; danger?: boolean }[] = [
    { key: 'all', label: 'All', count: items.length },
    {
      key: 'pending',
      label: 'Pending Edits',
      count: items.filter((i) => i.status === 'pending' && i.action !== 'delete').length,
    },
    {
      key: 'delete_requests',
      label: 'Delete Requests',
      count: items.filter((i) => i.status === 'pending' && i.action === 'delete').length,
      danger: true,
    },
    {
      key: 'approved',
      label: 'Approved',
      count: items.filter((i) => i.status === 'approved').length,
    },
    {
      key: 'rejected',
      label: 'Returned',
      count: items.filter(
        (i) => i.status === 'returned' || i.status === 'rejected'
      ).length,
    },
  ]

  const entityTypes = useMemo(
    () => Array.from(new Set(items.map((i) => i.entityType))).sort(),
    [items]
  )

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = items.filter((i) => {
      if (activeTab === 'delete_requests') {
        if (i.action !== 'delete' || i.status !== 'pending') return false
      } else if (activeTab === 'pending') {
        if (i.status !== 'pending' || i.action === 'delete') return false
      } else if (activeTab === 'rejected') {
        if (i.status !== 'returned' && i.status !== 'rejected') return false
      } else if (activeTab !== 'all' && i.status !== activeTab) {
        return false
      }
      if (entityFilter !== 'all' && i.entityType !== entityFilter) return false
      if (actionFilter !== 'all' && i.action !== actionFilter) return false
      if (!q) return true
      const p = i.payload ?? {}
      const label =
        (typeof p.title === 'string' && p.title) ||
        (typeof p.ign === 'string' && p.ign) ||
        (typeof p.name === 'string' && p.name) ||
        (typeof p.shortName === 'string' && p.shortName) ||
        (typeof p.summary === 'string' && p.summary) ||
        ''
      return (
        i.submittedByEmail.toLowerCase().includes(q) ||
        i.entityType.toLowerCase().includes(q) ||
        label.toLowerCase().includes(q) ||
        (i.sourceUrl ?? '').toLowerCase().includes(q)
      )
    })
    return [...filtered].sort((a, b) => {
      const ta = new Date(a.createdAt).getTime()
      const tb = new Date(b.createdAt).getTime()
      return sortOrder === 'oldest' ? ta - tb : tb - ta
    })
  }, [items, activeTab, entityFilter, actionFilter, sortOrder, search])

  const selectableVisibleIds = useMemo(
    () => visible.filter((i) => i.status === 'pending').map((i) => i.id),
    [visible]
  )

  const activeBucket: 'pending' | 'resolved' =
    activeTab === 'approved' || activeTab === 'rejected' ? 'resolved' : 'pending'
  const canLoadMore = activeBucket === 'pending' ? hasMorePending : hasMoreResolved

  useEffect(() => {
    const el = loadMoreRef.current
    if (!el || !canLoadMore) return
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadMoreReviews(activeBucket)
        }
      },
      { rootMargin: '250px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  })

  return (
    <div className="space-y-6">
      {/* Status Tabs Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#24242F] bg-[#0F0F15] px-6 py-2">
        <div className="flex flex-wrap items-center gap-6">
          {tabs.map((tab) => {
            const active = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`relative flex h-14 items-center gap-2 text-sm font-semibold transition ${
                  active
                    ? 'text-[#F4F1FA]'
                    : 'text-[#9A96A8] hover:text-[#F4F1FA]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                    active
                      ? tab.danger
                        ? 'bg-rose-600 text-white'
                        : 'bg-[#6B2CD9] text-white'
                      : tab.danger && tab.count > 0
                        ? 'bg-rose-500/25 text-rose-200'
                        : 'bg-[#16161F] text-[#9A96A8]'
                  }`}
                >
                  {tab.count}
                </span>
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#6B2CD9]" />
                )}
              </button>
            )
          })}
        </div>

        {statusMsg && (
          <span className="rounded-md bg-[#123828] px-3 py-1.5 text-xs font-semibold text-[#6EE7B7]">
            {statusMsg}
          </span>
        )}
      </div>

      {/* Entity Type + Action + Sort + Submitter Filter Row */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:px-5">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A96A8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by submitter email, name/IGN, or source..."
            className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pl-10 pr-3 text-xs text-[#F4F1FA]"
          />
        </div>
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
        >
          <option value="all">All Entity Types</option>
          {entityTypes.map((et) => (
            <option key={et} value={et}>
              {et}
            </option>
          ))}
        </select>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
        >
          <option value="all">All Actions</option>
          <option value="create">Create</option>
          <option value="update">Update</option>
          <option value="delete">Delete</option>
        </select>
        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
          className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
        >
          <option value="oldest">Oldest First (SLA)</option>
          <option value="newest">Newest First</option>
        </select>
        {selectableVisibleIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const allSelected = selectableVisibleIds.every((id) => selectedIds.includes(id))
              setSelectedIds(allSelected ? [] : selectableVisibleIds)
            }}
            className="h-10 rounded-lg border border-[#2E2E3D] bg-[#16161F] px-3 text-xs font-semibold text-slate-200 hover:border-[#6B2CD9]"
          >
            {selectableVisibleIds.every((id) => selectedIds.includes(id))
              ? 'Unselect All'
              : `Select All (${selectableVisibleIds.length})`}
          </button>
        )}
        {(search.trim() || entityFilter !== 'all' || actionFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setEntityFilter('all')
              setActionFilter('all')
            }}
            className="h-10 rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-xs font-semibold text-[#C4B5FD] hover:text-white"
          >
            Clear
          </button>
        )}
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="sticky top-[72px] z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#8B5CF6]/50 bg-[#14141E]/95 p-3.5 shadow-2xl backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-lg bg-[#6B2CD9] px-2.5 py-1 text-xs font-bold text-white">
              {selectedIds.length} selected
            </span>
            <input
              type="text"
              value={bulkNote}
              onChange={(e) => setBulkNote(e.target.value)}
              placeholder="Shared review note (optional)"
              className="h-9 w-64 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-white"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkDecision('approved')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#12694A] px-3.5 text-xs font-bold text-white hover:bg-[#15805A] disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5" />
              {bulkBusy ? 'Processing...' : `Approve ${selectedIds.length}`}
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkDecision('returned')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#3A121B] px-3.5 text-xs font-bold text-[#FCA5A5] hover:bg-[#B3223A] hover:text-white disabled:opacity-60"
            >
              <X className="h-3.5 w-3.5" />
              Return {selectedIds.length}
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => setSelectedIds([])}
              className="h-9 rounded-lg border border-[#2E2E3D] px-3 text-xs font-semibold text-slate-300 hover:bg-[#16161F]"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Submissions List */}
      {visible.length === 0 ? (
        <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-10 text-center text-sm text-[#9A96A8]">
          Review queue is clean. Draft submissions from restricted writers or
          editors will appear here.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => {
            const p = item.payload ?? {}
            const title =
              (typeof p.title === 'string' && p.title) ||
              (typeof p.ign === 'string' && p.ign) ||
              (typeof p.name === 'string' && p.name) ||
              (typeof p.shortName === 'string' && p.shortName) ||
              (typeof p.summary === 'string' && p.summary) ||
              item.entityType
            const slug =
              typeof p.slug === 'string' ? p.slug : ''
            const ageHours = Math.max(
              0,
              Math.floor((Date.now() - new Date(item.createdAt).getTime()) / 3600000)
            )
            const ageLabel =
              ageHours >= 24 ? `${Math.floor(ageHours / 24)}d old` : `${ageHours}h old`
            const isSelected = selectedIds.includes(item.id)
            return (
              <div
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5 transition ${
                  isSelected
                    ? 'border-[#8B5CF6]/70 bg-[#14141E]'
                    : 'border-[#24242F] bg-[#0F0F15]'
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  {item.status === 'pending' && (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelected(item.id)}
                      aria-label={`Select ${title}`}
                      className="mt-1 h-4 w-4 shrink-0 accent-[#6B2CD9]"
                    />
                  )}
                  <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        item.status === 'approved'
                          ? 'bg-[#123828] text-[#6EE7B7]'
                          : item.status === 'returned' ||
                              item.status === 'rejected'
                            ? 'bg-[#3A121B] text-[#FCA5A5]'
                            : item.status === 'withdrawn'
                              ? 'bg-[#1E1E29] text-[#9A96A8]'
                              : 'bg-[#FFC93C] text-[#231048]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          item.status === 'approved'
                            ? 'bg-[#6EE7B7]'
                            : item.status === 'returned' ||
                                item.status === 'rejected'
                              ? 'bg-[#FCA5A5]'
                              : item.status === 'withdrawn'
                                ? 'bg-[#9A96A8]'
                                : 'bg-[#231048]'
                        }`}
                      />
                      {item.status}
                    </span>
                    <span className="rounded-md bg-[#16161F] px-2 py-0.5 text-[11px] font-bold uppercase text-[#C4B5FD]">
                      {item.entityType}
                    </span>
                    <span className="rounded-md border border-[#24242F] bg-[#0A0A0F] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#9A96A8]">
                      {item.action}
                    </span>
                    {item.status === 'pending' && (
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                          ageHours >= 72
                            ? 'bg-rose-500/15 text-rose-300'
                            : ageHours >= 24
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-white/[0.05] text-slate-400'
                        }`}
                      >
                        {ageLabel}
                      </span>
                    )}
                    <strong className="font-display text-base text-[#F4F1FA]">
                      {title}
                    </strong>
                  </div>
                  <p className="text-xs text-[#9A96A8]">
                    Submitted by{' '}
                    <span className="font-semibold text-[#F4F1FA]">
                      {item.submittedByEmail}
                    </span>{' '}
                    · {formatIstDateTime(item.createdAt)}
                    {slug ? ` · /news/${slug}` : ''}
                  </p>
                  {item.reviewNote && (
                    <p className="text-xs text-[#C4B5FD]">
                      Review note: {item.reviewNote}
                    </p>
                  )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectItem(item)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#C4B5FD]" />
                    <span>Inspect</span>
                  </button>

                  {item.status === 'pending' && (
                    <>
                      <input
                        placeholder="Note (optional)"
                        value={noteById[item.id] ?? ''}
                        onChange={(e) =>
                          setNoteById((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        className="h-10 w-44 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
                      />
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleDecision(item.id, 'approved')}
                        className="inline-flex h-10 items-center gap-1 rounded-lg bg-[#12694A] px-3.5 text-xs font-bold text-white transition hover:bg-[#15805A] disabled:opacity-60"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleDecision(item.id, 'returned')}
                        className="inline-flex h-10 items-center gap-1 rounded-lg bg-[#3A121B] px-3.5 text-xs font-bold text-[#FCA5A5] transition hover:bg-[#B3223A] hover:text-white disabled:opacity-60"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Return</span>
                      </button>
                    </>
                  )}

                  {canDelete && (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={async () => {
                        if (!confirm(`Permanently delete this review queue item?`)) return
                        const res = await fetch(`/api/reviews?id=${encodeURIComponent(item.id)}`, { method: 'DELETE' })
                        if (res.ok) {
                          setItems((prev) => prev.filter((r) => r.id !== item.id))
                        } else {
                          const data = (await res.json().catch(() => ({}))) as { error?: string }
                          setStatusMsg(data.error ?? 'Failed to delete review item')
                        }
                      }}
                      className="inline-flex h-10 items-center gap-1 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3 text-xs font-bold text-[#FCA5A5] transition hover:bg-[#5B1A29] disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {canLoadMore && (
        <div ref={loadMoreRef} className="flex justify-center py-2">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void loadMoreReviews(activeBucket)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#24242F] bg-[#0F0F15] px-5 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white disabled:opacity-60"
          >
            {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {loadingMore
              ? 'Loading more submissions...'
              : `Load 40 more ${activeBucket} submissions`}
          </button>
        </div>
      )}

      {/* Inspect Submission Modal */}
      <ModalDialog
        open={Boolean(inspectItem)}
        onClose={() => setInspectItem(null)}
        title={`Submission: ${inspectItem?.entityType ?? ''}`}
        subtitle={
          inspectItem
            ? `Submitted by ${inspectItem.submittedByEmail}`
            : undefined
        }
        maxWidth="max-w-3xl"
        footer={
          inspectItem?.status === 'pending' ? (
            <>
              <button
                type="button"
                disabled={busyId === inspectItem.id}
                onClick={() => handleDecision(inspectItem.id, 'returned')}
                className="h-11 rounded-lg bg-[#3A121B] px-4 text-sm font-semibold text-[#FCA5A5] hover:bg-[#B3223A] hover:text-white"
              >
                Return to Submitter
              </button>
              <button
                type="button"
                disabled={busyId === inspectItem.id}
                onClick={() => handleDecision(inspectItem.id, 'approved')}
                className="h-11 rounded-lg bg-[#12694A] px-5 text-sm font-semibold text-white hover:bg-[#15805A]"
              >
                Approve &amp; Publish
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setInspectItem(null)}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD]"
            >
              Close
            </button>
          )
        }
      >
        {inspectItem && (
          <ReviewPreviewContent
            item={inspectItem}
            note={noteById[inspectItem.id] ?? ''}
            onNoteChange={(val) =>
              setNoteById((prev) => ({
                ...prev,
                [inspectItem.id]: val,
              }))
            }
          />
        )}
      </ModalDialog>
    </div>
  )
}
