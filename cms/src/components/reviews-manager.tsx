'use client'

import { useState } from 'react'
import { Check, CheckSquare, X } from 'lucide-react'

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

export function ReviewsManager({
  initialItems,
}: {
  initialItems: ReviewItem[]
}) {
  const [items, setItems] = useState(initialItems)
  const [noteById, setNoteById] = useState<Record<string, string>>({})
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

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
    } finally {
      setBusyId(null)
    }
  }

  const pendingCount = items.filter((i) => i.status === 'pending').length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2A2244] bg-[#130F21] p-4">
        <div className="flex items-center gap-2 text-xs font-bold text-[#F4F1FA]">
          <CheckSquare className="h-4 w-4 text-[#C4B5FD]" />
          <span>Pending Submissions: {pendingCount}</span>
        </div>
        {statusMsg && (
          <span className="rounded bg-[#123828] px-3 py-1 text-xs font-semibold text-[#6EE7B7]">
            {statusMsg}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-[#2A2244] bg-[#130F21] p-8 text-center text-xs text-[#A79EC2]">
          Review queue is clean. Draft submissions from restricted writers or
          editors will appear here.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const title =
              typeof item.payload?.title === 'string'
                ? item.payload.title
                : item.entityType
            const slug =
              typeof item.payload?.slug === 'string' ? item.payload.slug : ''
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#2A2244] bg-[#130F21] p-5 text-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        item.status === 'approved'
                          ? 'bg-[#123828] text-[#6EE7B7]'
                          : item.status === 'rejected'
                            ? 'bg-[#3A121B] text-[#FCA5A5]'
                            : 'bg-[#3B2A0C] text-[#FCD34D]'
                      }`}
                    >
                      {item.status}
                    </span>
                    <span className="rounded bg-[#231B3B] px-2 py-0.5 text-[10px] font-bold uppercase text-[#C4B5FD]">
                      {item.entityType}
                    </span>
                    <strong className="text-sm text-[#F4F1FA]">{title}</strong>
                  </div>
                  <p className="text-[#A79EC2]">
                    Submitted by <strong>{item.submittedByEmail}</strong> ·{' '}
                    {new Date(item.createdAt).toLocaleString('en-IN')}
                    {slug ? ` · /news/${slug}` : ''}
                  </p>
                  {item.reviewNote && (
                    <p className="text-[#C4B5FD]">Note: {item.reviewNote}</p>
                  )}
                </div>

                {item.status === 'pending' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      placeholder="Review note (optional)"
                      value={noteById[item.id] ?? ''}
                      onChange={(e) =>
                        setNoteById((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      className="rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-1.5 text-xs text-[#F4F1FA]"
                    />
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleDecision(item.id, 'approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#6B2CD9] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#5A22BD] disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve &amp; Publish
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleDecision(item.id, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#5C1D2B] bg-[#3A121B] px-3 py-1.5 text-xs font-bold text-[#FCA5A5] disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                ) : (
                  <span className="text-[11px] text-[#A79EC2]">
                    Reviewed by {item.reviewedByEmail ?? 'Editor'}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
