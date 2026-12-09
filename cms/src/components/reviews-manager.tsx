'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Eye, Search, Trash2, X } from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'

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

type FilterTab = 'all' | 'pending' | 'approved' | 'rejected'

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

  async function handleDecision(id: string, decision: 'approved' | 'rejected') {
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
        setStatusMsg(data.error ?? 'Failed to process review')
        return
      }
      setItems((prev) =>
        prev.map((it) => (it.id === id ? { ...it, ...data.item! } : it))
      )
      setStatusMsg(
        decision === 'approved'
          ? 'Approved & published live!'
          : 'Sent back to Drafts.'
      )
      if (inspectItem?.id === id) setInspectItem(null)
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: items.length },
    {
      key: 'pending',
      label: 'Pending',
      count: items.filter((i) => i.status === 'pending').length,
    },
    {
      key: 'approved',
      label: 'Approved',
      count: items.filter((i) => i.status === 'approved').length,
    },
    {
      key: 'rejected',
      label: 'Returned',
      count: items.filter((i) => i.status === 'rejected').length,
    },
  ]

  const entityTypes = useMemo(
    () => Array.from(new Set(items.map((i) => i.entityType))).sort(),
    [items]
  )

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((i) => {
      if (activeTab !== 'all' && i.status !== activeTab) return false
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
                      ? 'bg-[#6B2CD9] text-white'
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
                          : item.status === 'rejected'
                            ? 'bg-[#3A121B] text-[#FCA5A5]'
                            : 'bg-[#FFC93C] text-[#231048]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          item.status === 'approved'
                            ? 'bg-[#6EE7B7]'
                            : item.status === 'rejected'
                              ? 'bg-[#FCA5A5]'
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
                    · {new Date(item.createdAt).toLocaleString('en-IN')}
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
                        onClick={() => handleDecision(item.id, 'rejected')}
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
        maxWidth="max-w-2xl"
        footer={
          inspectItem?.status === 'pending' ? (
            <>
              <button
                type="button"
                disabled={busyId === inspectItem.id}
                onClick={() => handleDecision(inspectItem.id, 'rejected')}
                className="h-11 rounded-lg bg-[#3A121B] px-4 text-sm font-semibold text-[#FCA5A5] hover:bg-[#B3223A] hover:text-white"
              >
                Return to Drafts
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
          <div className="space-y-4">
            {inspectItem.sourceUrl && (
              <div className="rounded-lg border border-[#3B315E] bg-[#0B0816] p-3 text-xs">
                <span className="font-semibold text-[#A79EC2]">Source: </span>
                <a
                  href={inspectItem.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[#C4B5FD] underline"
                >
                  {inspectItem.sourceUrl}
                </a>
              </div>
            )}
            <pre className="max-h-80 overflow-auto rounded-lg border border-[#3B315E] bg-[#0B0816] p-4 font-mono text-xs text-[#F4F1FA]">
              {JSON.stringify(inspectItem.payload, null, 2)}
            </pre>
          </div>
        )}
      </ModalDialog>
    </div>
  )
}
