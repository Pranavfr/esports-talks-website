'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  Check,
  ExternalLink,
  Users,
  X,
} from 'lucide-react'
import { formatIstDateTime } from '@/lib/date-format'

export interface CommunitySubmissionRow {
  id: string
  trackingCode: string
  entityType: string
  entityId: string | null
  entitySlug: string | null
  entityName: string
  gameSlug: string | null
  action: string
  groupKey: string
  groupCount: number
  baseSnapshot: Record<string, unknown>
  currentSnapshot: Record<string, unknown>
  proposedChanges: Record<string, unknown>
  conflicts: string[]
  proofUrl: string
  note: string | null
  submitterHandle: string
  submitterContact: string | null
  status: string
  reviewedByEmail: string | null
  reviewNote: string | null
  createdAt: Date | string
}

export function CommunitySubmissionsReviewer({
  initialItems,
}: {
  initialItems: CommunitySubmissionRow[]
}) {
  const [items, setItems] = useState(initialItems)
  const [filter, setFilter] = useState<'pending' | 'all' | 'approved' | 'rejected'>('pending')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const visible = items.filter((item) =>
    filter === 'all' ? true : item.status === filter
  )

  const pendingCount = items.filter((i) => i.status === 'pending').length

  async function handleReview(id: string, decision: 'approved' | 'rejected') {
    setBusyId(id)
    setError(null)
    try {
      const res = await fetch(`/api/community-submissions/${id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          reviewNote: notes[id]?.trim() || undefined,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Failed to process submission')
        return
      }
      setItems((prev) =>
        prev.map((row) =>
          row.id === id
            ? {
                ...row,
                status: decision,
                reviewNote: notes[id]?.trim() || null,
              }
            : row
        )
      )
      router.refresh()
    } catch {
      setError('Network error while reviewing submission')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-[#2C2444] bg-[#130F21] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2C2444] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-bold tracking-wider text-[#C084FC] uppercase">
              Public Crowdsourced Edits
            </span>
            {pendingCount > 0 && (
              <span className="rounded-full bg-[#7C3AED] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                {pendingCount} pending
              </span>
            )}
          </div>
          <h2 className="mt-0.5 font-display text-xl font-bold text-[#F4F1FA]">
            Community Data Submissions (Diff &amp; Merge)
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${
                filter === tab
                  ? 'bg-[#7C3AED] text-white'
                  : 'bg-[#1D1730] text-[#A79EC2] hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-[#7F1D1D] bg-[#3A121B] px-4 py-2.5 text-xs font-semibold text-[#FCA5A5]">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#A79EC2]">
          No {filter === 'all' ? '' : filter} community submissions right now.
        </p>
      ) : (
        <div className="space-y-4">
          {visible.map((sub) => {
            const fields = Object.keys(sub.proposedChanges)
            return (
              <div
                key={sub.id}
                className="rounded-xl border border-[#2C2444] bg-[#0D0A18] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#221A3B] px-2 py-0.5 font-mono text-[11px] font-bold text-[#C084FC]">
                        {sub.trackingCode}
                      </span>
                      <span className="rounded bg-[#1D1730] px-2 py-0.5 font-mono text-[10px] font-bold text-[#F4F1FA] uppercase">
                        {sub.entityType} · {sub.action}
                      </span>
                      {sub.groupCount > 1 && (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-950/70 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                          <Users className="h-3 w-3" />
                          {sub.groupCount} consensus reports
                        </span>
                      )}
                      {sub.conflicts.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-950/70 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                          <AlertTriangle className="h-3 w-3" />
                          Conflict on {sub.conflicts.join(', ')}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-white">
                      {sub.entityName}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#A79EC2]">
                      Submitted by <strong className="text-white">@{sub.submitterHandle}</strong>
                      {sub.submitterContact ? ` (${sub.submitterContact})` : ''} ·{' '}
                      {formatIstDateTime(sub.createdAt)}
                    </p>
                  </div>

                  <a
                    href={sub.proofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#3E3261] bg-[#1D1730] px-3 py-1.5 text-xs font-semibold text-[#C084FC] hover:border-[#7C3AED] hover:text-white"
                  >
                    Inspect Proof
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* Side-by-side Diff Table */}
                <div className="mt-3 overflow-x-auto rounded-lg border border-[#241D3A]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-[#171229] text-[10px] font-bold tracking-wider text-[#A79EC2] uppercase">
                      <tr>
                        <th className="px-3 py-2">Field</th>
                        <th className="px-3 py-2">Current Live Value</th>
                        <th className="px-3 py-2">Proposed Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#241D3A]">
                      {fields.map((key) => {
                        const curr = sub.currentSnapshot[key]
                        const prop = sub.proposedChanges[key]
                        const isConflict = sub.conflicts.includes(key)
                        return (
                          <tr key={key} className={isConflict ? 'bg-amber-950/20' : ''}>
                            <td className="px-3 py-2 font-mono font-semibold text-[#C084FC]">
                              {key}
                              {isConflict && (
                                <span className="ml-1.5 text-[10px] text-amber-400">
                                  (CONFLICT)
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-[#A79EC2]">
                              {curr !== undefined && curr !== '' ? String(curr) : '—'}
                            </td>
                            <td className="px-3 py-2 font-semibold text-emerald-300">
                              {String(prop)}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {sub.note && (
                  <p className="mt-2.5 text-xs text-[#D4CEE6]">
                    <strong className="text-[#A79EC2]">Note:</strong> {sub.note}
                  </p>
                )}

                {sub.status === 'pending' ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#241D3A] pt-3">
                    <input
                      type="text"
                      value={notes[sub.id] ?? ''}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [sub.id]: e.target.value }))
                      }
                      placeholder="Optional reviewer note (visible on tracking code)..."
                      className="min-w-[220px] flex-1 rounded-lg border border-[#2C2444] bg-[#130F21] px-3 py-1.5 text-xs text-white placeholder-[#70678D] focus:border-[#7C3AED] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={busyId === sub.id}
                      onClick={() => handleReview(sub.id, 'approved')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve &amp; Merge
                    </button>
                    <button
                      type="button"
                      disabled={busyId === sub.id}
                      onClick={() => handleReview(sub.id, 'rejected')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/50 px-3.5 py-1.5 text-xs font-bold text-rose-300 transition hover:bg-rose-900/60 disabled:opacity-60"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                ) : (
                  <p className="mt-2.5 text-xs font-semibold text-[#A79EC2]">
                    Status:{' '}
                    <span
                      className={
                        sub.status === 'approved'
                          ? 'text-emerald-400 uppercase'
                          : 'text-rose-400 uppercase'
                      }
                    >
                      {sub.status}
                    </span>
                    {sub.reviewNote ? ` — ${sub.reviewNote}` : ''}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
