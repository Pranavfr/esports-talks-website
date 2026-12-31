'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Eye, Search, Trash2, X } from 'lucide-react'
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
      <div className="rounded-xl border border-[#3B315E] bg-[#0B0816] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#1A142D] px-2 py-0.5 text-[11px] font-bold uppercase text-[#C4B5FD]">
            {item.entityType}
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
              item.action === 'delete'
                ? 'border border-rose-500/40 bg-rose-500/20 text-rose-200'
                : 'border border-[#3B315E] bg-[#130F21] text-[#A79EC2]'
            }`}
          >
            {item.action === 'delete' ? 'DELETE REQUEST' : item.action}
          </span>
          <span className="text-[11px] text-[#A79EC2]">
            {formatIstDateTime(item.createdAt)}
          </span>
        </div>
        <h3 className="mt-2 font-display text-lg font-bold text-[#F4F1FA]">
          {headline}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[#A79EC2]">{subtitle}</p>
        )}
      </div>

      {/* Image Previews */}
      {(imagePreviews.length > 0 || galleryPreviews.length > 0) && (
        <div className="space-y-2 rounded-xl border border-[#3B315E] bg-[#0B0816] p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#A79EC2]">
            Media Preview
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {imagePreviews.map((img) => (
              <div
                key={img.key}
                className="overflow-hidden rounded-lg border border-[#3B315E] bg-[#130F21] p-2"
              >
                <p className="mb-1.5 text-[10px] font-semibold uppercase text-[#C4B5FD]">
                  {formatFieldLabel(img.key)}
                </p>
                <img
                  src={img.url}
                  alt={img.key}
                  className="max-h-40 w-full rounded object-contain bg-[#090710]"
                />
              </div>
            ))}
            {galleryPreviews.map((img) => (
              <div
                key={img.key}
                className="overflow-hidden rounded-lg border border-[#3B315E] bg-[#130F21] p-2"
              >
                <p className="mb-1.5 text-[10px] font-semibold uppercase text-[#C4B5FD]">
                  {img.caption || img.key}
                </p>
                <img
                  src={img.url}
                  alt={img.caption || img.key}
                  className="max-h-40 w-full rounded object-cover bg-[#090710]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Body / Bio / Content Preview */}
      {bodyText && (
        <div className="space-y-1.5 rounded-xl border border-[#3B315E] bg-[#0B0816] p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#A79EC2]">
            Content / Bio Preview
          </p>
          <p className="max-h-48 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-[#F4F1FA]">
            {bodyText}
          </p>
        </div>
      )}

      {/* Source URL */}
      {item.sourceUrl && (
        <div className="rounded-xl border border-[#3B315E] bg-[#0B0816] p-3.5 text-xs">
          <span className="font-semibold text-[#A79EC2]">Source / Proof: </span>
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

      {/* Structured Fields Table */}
      <div className="overflow-hidden rounded-xl border border-[#3B315E] bg-[#0B0816]">
        <div className="border-b border-[#3B315E] bg-[#1A142D] px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-[#C4B5FD]">
          Submitted Fields ({fieldEntries.length})
        </div>
        <div className="max-h-60 divide-y divide-[#3B315E]/60 overflow-y-auto">
          {fieldEntries.length === 0 ? (
            <p className="p-4 text-xs text-[#A79EC2]">No additional fields.</p>
          ) : (
            fieldEntries.map(([k, v]) => (
              <div
                key={k}
                className="grid grid-cols-3 gap-3 px-4 py-2 text-xs"
              >
                <span className="font-semibold text-[#A79EC2]">
                  {formatFieldLabel(k)}
                </span>
                <span className="col-span-2 break-words text-[#F4F1FA]">
                  {renderFieldValue(v)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Reviewer Note Input for Pending Items */}
      {item.status === 'pending' && (
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A79EC2]">
            Review Note (Optional)
          </label>
          <input
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="Add approval or return feedback..."
            className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
          />
        </div>
      )}

      {/* Collapsible Raw JSON */}
      <details className="rounded-xl border border-[#3B315E] bg-[#0B0816] p-3">
        <summary className="cursor-pointer text-[11px] font-semibold text-[#A79EC2] hover:text-[#F4F1FA]">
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
  canDelete = false,
}: {
  initialItems: ReviewItem[]
  canDelete?: boolean
}) {
  const router = useRouter()
  const [items, setItems] = useState(initialItems)
  const [activeTab, setActiveTab] = useState<FilterTab>('all')
  const [entityFilter, setEntityFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [noteById, setNoteById] = useState<Record<string, string>>({})
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [inspectItem, setInspectItem] = useState<ReviewItem | null>(null)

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
    return items.filter((i) => {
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
  }, [items, activeTab, entityFilter, search])

  return (
    <div className="space-y-6">
      {/* Status Tabs Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] px-6 py-2">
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
                    : 'text-[#A79EC2] hover:text-[#F4F1FA]'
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
                        : 'bg-[#1A142D] text-[#A79EC2]'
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

      {/* Entity Type + Submitter Filter Row */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-4 sm:px-5">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by submitter email, name/IGN, or source..."
            className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] pl-10 pr-3 text-xs text-[#F4F1FA]"
          />
        </div>
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
        >
          <option value="all">All Entity Types</option>
          {entityTypes.map((et) => (
            <option key={et} value={et}>
              {et}
            </option>
          ))}
        </select>
        {(search.trim() || entityFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setEntityFilter('all')
            }}
            className="h-10 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3 text-xs font-semibold text-[#C4B5FD] hover:text-white"
          >
            Clear
          </button>
        )}
      </div>

      {/* Submissions List */}
      {visible.length === 0 ? (
        <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-10 text-center text-sm text-[#A79EC2]">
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
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5"
              >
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
                              ? 'bg-[#231B3B] text-[#A79EC2]'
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
                                ? 'bg-[#A79EC2]'
                                : 'bg-[#231048]'
                        }`}
                      />
                      {item.status}
                    </span>
                    <span className="rounded-md bg-[#1A142D] px-2 py-0.5 text-[11px] font-bold uppercase text-[#C4B5FD]">
                      {item.entityType}
                    </span>
                    <span className="rounded-md border border-[#3B315E] bg-[#0B0816] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#A79EC2]">
                      {item.action}
                    </span>
                    <strong className="font-display text-base text-[#F4F1FA]">
                      {title}
                    </strong>
                  </div>
                  <p className="text-xs text-[#A79EC2]">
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

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectItem(item)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#0B0816] px-3 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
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
                        className="h-10 w-44 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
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
