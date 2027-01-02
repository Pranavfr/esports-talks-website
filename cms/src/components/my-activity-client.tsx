'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Eye,
  RotateCcw,
  Search,
  Send,
  XCircle,
} from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { readApiJson } from '@/lib/api-client'
import { formatIstDateTime } from '@/lib/date-format'
import { getReturnedTaskEditHref } from '@/lib/returned-task'

export interface ActivityLogEntry {
  id: string
  actorEmail: string
  action: string
  entityType: string
  entityId: string | null
  beforeData?: Record<string, unknown> | null
  afterData?: Record<string, unknown> | null
  details?: Record<string, unknown> | null
  createdAt: Date | string
}

export interface ActivityReviewSubmission {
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
  reviewedAt: Date | string | null
}

export interface MyActivityStats {
  totalActions: number
  actionsToday: number
  actionsLast7d: number
  pendingReviews: number
  returnedNeedsAttention: number
  approvedReviews: number
}

type ActivityTab = 'returned' | 'logs' | 'submissions'

const PROTECTED_KEYS = new Set([
  'id',
  'gameId',
  'primaryGameId',
  'orgId',
  'teamId',
  'playerId',
  'tournamentId',
  'categoryId',
  'fromOrgId',
  'toOrgId',
])

function formatFieldLabel(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatVal(val: unknown): string {
  if (val === undefined || val === null || val === '') return '—'
  if (typeof val === 'boolean') return val ? 'Yes' : 'No'
  if (typeof val === 'object') return JSON.stringify(val)
  return String(val)
}

function extractTargetHeadline(
  entityType: string,
  payload?: Record<string, unknown> | null,
  fallbackId?: string | null
): string {
  const raw = payload ?? {}
  const p =
    raw.payload && typeof raw.payload === 'object' && !Array.isArray(raw.payload)
      ? { ...raw, ...(raw.payload as Record<string, unknown>) }
      : raw
  const hit =
    (typeof p.title === 'string' && p.title.trim()) ||
    (typeof p.ign === 'string' && p.ign.trim()) ||
    (typeof p.name === 'string' && p.name.trim()) ||
    (typeof p.shortName === 'string' && p.shortName.trim()) ||
    (typeof p.summary === 'string' && p.summary.trim()) ||
    (typeof p.slug === 'string' && p.slug.trim())
  if (hit) return hit
  return fallbackId ? `${entityType} (${fallbackId.slice(0, 8)})` : entityType
}

function isReturnedStatus(status: string): boolean {
  return status === 'returned' || status === 'rejected'
}

export function MyActivityClient({
  userEmail,
  requireApproval,
  initialLogs,
  initialSubmissions,
  initialStats,
  initialTab,
}: {
  userEmail: string
  requireApproval: boolean
  initialLogs: ActivityLogEntry[]
  initialSubmissions: ActivityReviewSubmission[]
  initialStats: MyActivityStats
  initialTab?: string
}) {
  const router = useRouter()
  const [logs] = useState(initialLogs)
  const [submissions, setSubmissions] = useState(initialSubmissions)

  const returnedItems = useMemo(
    () => submissions.filter((s) => isReturnedStatus(s.status)),
    [submissions]
  )

  const resolvedDefaultTab: ActivityTab =
    initialTab === 'returned' ||
    initialTab === 'logs' ||
    initialTab === 'submissions'
      ? initialTab
      : returnedItems.length > 0
        ? 'returned'
        : 'logs'

  const [activeTab, setActiveTab] = useState<ActivityTab>(resolvedDefaultTab)

  // Activity Log Filters
  const [logSearch, setLogSearch] = useState('')
  const [logEntityFilter, setLogEntityFilter] = useState('all')
  const [logCategory, setLogCategory] = useState('all')
  const [logDateRange, setLogDateRange] = useState<'all' | 'today' | '7d' | '30d'>('all')
  const [referenceNow, setReferenceNow] = useState(0)
  const [logPageSize, setLogPageSize] = useState(25)
  const [inspectLog, setInspectLog] = useState<ActivityLogEntry | null>(null)
  const [logDiffLoading, setLogDiffLoading] = useState(false)

  async function openLogDiff(log: ActivityLogEntry) {
    setInspectLog(log)
    if (log.beforeData !== undefined || log.afterData !== undefined) return
    setLogDiffLoading(true)
    try {
      const res = await fetch(`/api/audit/diff?id=${encodeURIComponent(log.id)}`, {
        cache: 'no-store',
      })
      const json = (await res.json().catch(() => ({}))) as { log?: ActivityLogEntry }
      if (res.ok && json.log) setInspectLog(json.log)
    } finally {
      setLogDiffLoading(false)
    }
  }

  // Submissions Filters & Inspection
  const [subStatusFilter, setSubStatusFilter] = useState<'all' | 'returned' | 'pending' | 'approved' | 'withdrawn'>('all')
  const [inspectSubmission, setInspectSubmission] = useState<ActivityReviewSubmission | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [feedbackMsg, setFeedbackMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const liveStats = useMemo(() => {
    const pendingReviews = submissions.filter((s) => s.status === 'pending').length
    const returnedNeedsAttention = submissions.filter((s) => isReturnedStatus(s.status)).length
    const approvedReviews = submissions.filter((s) => s.status === 'approved').length
    return {
      ...initialStats,
      pendingReviews,
      returnedNeedsAttention,
      approvedReviews,
    }
  }, [initialStats, submissions])

  const logEntityTypes = useMemo(
    () => Array.from(new Set(logs.map((l) => l.entityType))).sort(),
    [logs]
  )

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase()
    const startOfToday = new Date(referenceNow)
    startOfToday.setHours(0, 0, 0, 0)

    return logs.filter((log) => {
      if (logEntityFilter !== 'all' && log.entityType !== logEntityFilter) return false
      if (logCategory !== 'all') {
        const a = log.action.toLowerCase()
        if (logCategory === 'create' && !a.includes('create') && !a.includes('add')) return false
        if (
          logCategory === 'update' &&
          !a.includes('update') &&
          !a.includes('upsert') &&
          !a.includes('save') &&
          !a.includes('edit') &&
          !a.includes('resubmit')
        ) {
          return false
        }
        if (logCategory === 'delete' && !a.includes('delete') && !a.includes('remove') && !a.includes('withdraw')) return false
        if (logCategory === 'transfer' && !a.includes('switch') && !a.includes('transfer')) return false
        if (logCategory === 'review' && !a.includes('review')) return false
        if (logCategory === 'codex' && !log.entityType.includes('codex')) return false
      }
      if (logDateRange !== 'all' && referenceNow > 0) {
        const ts = new Date(log.createdAt).getTime()
        if (logDateRange === 'today' && ts < startOfToday.getTime()) return false
        if (logDateRange === '7d' && ts < referenceNow - 7 * 86_400_000) return false
        if (logDateRange === '30d' && ts < referenceNow - 30 * 86_400_000) return false
      }
      if (!q) return true
      const label = extractTargetHeadline(
        log.entityType,
        log.afterData ?? log.beforeData ?? null,
        log.entityId
      ).toLowerCase()
      return (
        log.action.toLowerCase().includes(q) ||
        log.entityType.toLowerCase().includes(q) ||
        label.includes(q) ||
        (log.entityId ?? '').toLowerCase().includes(q)
      )
    })
  }, [logs, logSearch, logEntityFilter, logCategory, logDateRange, referenceNow])

  const visibleLogs = useMemo(
    () => (logPageSize === 0 ? filteredLogs : filteredLogs.slice(0, logPageSize)),
    [filteredLogs, logPageSize]
  )

  const filteredSubmissions = useMemo(() => {
    if (subStatusFilter === 'all') return submissions
    if (subStatusFilter === 'returned') {
      return submissions.filter((s) => isReturnedStatus(s.status))
    }
    return submissions.filter((s) => s.status === subStatusFilter)
  }, [submissions, subStatusFilter])

  async function handleWithdraw(id: string) {
    if (!confirm('Withdraw this returned submission from your queue?')) return
    setBusyId(id)
    setFeedbackMsg(null)
    try {
      const res = await fetch('/api/activity/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      const { ok, data, error } = await readApiJson<{
        error?: string
        item?: ActivityReviewSubmission
      }>(res, 'Failed to withdraw')
      if (!ok || !data?.item) {
        setFeedbackMsg({ ok: false, text: error ?? 'Failed to withdraw' })
        return
      }
      setSubmissions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...data.item! } : s))
      )
      setFeedbackMsg({ ok: true, text: 'Submission withdrawn cleanly.' })
      window.dispatchEvent(new Event('cms-notifications-refresh'))
      router.refresh()
    } catch (err) {
      setFeedbackMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Network error withdrawing submission',
      })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Urgent Returned Alert Banner */}
      {liveStats.returnedNeedsAttention > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#F59E0B]/60 bg-[#422006]/80 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FBBF24]" />
            <div>
              <p className="text-sm font-bold text-[#FEF3C7]">
                {liveStats.returnedNeedsAttention} Returned Submission
                {liveStats.returnedNeedsAttention > 1 ? 's' : ''} Need Your
                Attention
              </p>
              <p className="mt-0.5 text-xs text-[#FDE68A]">
                A reviewer returned work submitted under {userEmail}. Check
                reviewer notes below, then open Edit &amp; Resubmit to fix it.
              </p>
            </div>
          </div>
          {activeTab !== 'returned' && (
            <button
              type="button"
              onClick={() => setActiveTab('returned')}
              className="w-full shrink-0 rounded-lg bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#B45309] sm:w-auto sm:py-2"
            >
              Review Returned Tasks ({liveStats.returnedNeedsAttention})
            </button>
          )}
        </div>
      )}

      {/* Personal Activity Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
            Total Logged Actions
          </p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#F4F1FA]">
            {liveStats.totalActions}
          </p>
          <p className="mt-0.5 text-[11px] text-[#C4B5FD]">
            {liveStats.actionsToday} today · {liveStats.actionsLast7d} in 7d
          </p>
        </div>

        <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
            Pending Review
          </p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#FBBF24]">
            {liveStats.pendingReviews}
          </p>
          <p className="mt-0.5 text-[11px] text-[#9A96A8]">
            {requireApproval ? 'Approval Mode Active' : 'Direct Publish Enabled'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('returned')}
          className={`rounded-xl border p-4 text-left transition ${
            liveStats.returnedNeedsAttention > 0
              ? 'border-[#F59E0B]/60 bg-[#2A1809] hover:border-[#FBBF24]'
              : 'border-[#24242F] bg-[#0F0F15] hover:border-[#6B2CD9]'
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#FDE68A]">
            Returned / Needs Attention
          </p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#FBBF24]">
            {liveStats.returnedNeedsAttention}
          </p>
          <p className="mt-0.5 text-[11px] text-[#9A96A8]">
            Click to revise &amp; resubmit
          </p>
        </button>

        <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
            Approved Submissions
          </p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#6EE7B7]">
            {liveStats.approvedReviews}
          </p>
          <p className="mt-0.5 text-[11px] text-[#9A96A8]">
            Published via Review Queue
          </p>
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedbackMsg.ok
              ? 'border-[#166534] bg-[#123828] text-[#6EE7B7]'
              : 'border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5]'
          }`}
        >
          {feedbackMsg.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#24242F] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('returned')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'returned'
              ? 'bg-[#D97706] text-white'
              : 'border border-[#24242F] bg-[#0F0F15] text-[#FDE68A] hover:border-[#F59E0B]'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Returned / Needs Attention ({returnedItems.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('logs')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'logs'
              ? 'bg-[#6B2CD9] text-white'
              : 'border border-[#24242F] bg-[#0F0F15] text-[#C4B5FD] hover:border-[#6B2CD9]'
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          Detailed Activity Logs ({logs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'submissions'
              ? 'bg-[#6B2CD9] text-white'
              : 'border border-[#24242F] bg-[#0F0F15] text-[#C4B5FD] hover:border-[#6B2CD9]'
          }`}
        >
          <Clock3 className="h-3.5 w-3.5" />
          All Approval Submissions ({submissions.length})
        </button>
      </div>

      {/* TAB 1: RETURNED TASKS / NEEDS ATTENTION */}
      {activeTab === 'returned' && (
        <div className="space-y-4">
          {returnedItems.length === 0 ? (
            <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-10 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-[#6EE7B7]" />
              <p className="mt-3 text-sm font-bold text-[#F4F1FA]">
                No returned tasks right now!
              </p>
              <p className="mt-1 text-xs text-[#9A96A8]">
                Whenever a reviewer returns or declines one of your approval
                submissions, it will appear right here with their feedback and
                a 1-click Edit &amp; Resubmit form.
              </p>
            </div>
          ) : (
            returnedItems.map((item) => {
              const title = extractTargetHeadline(
                item.entityType,
                item.payload,
                item.entityId
              )
              const editHref = getReturnedTaskEditHref(item)
              return (
                <div
                  key={item.id}
                  className="space-y-4 rounded-xl border border-[#F59E0B]/40 bg-[#0F0F15] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#3A121B] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#FCA5A5]">
                          {item.status === 'returned'
                            ? 'Returned for Revision'
                            : 'Declined / Needs Fix'}
                        </span>
                        <span className="rounded bg-[#16161F] px-2 py-0.5 text-[10px] font-bold uppercase text-[#C4B5FD]">
                          {item.entityType.replace(/_/g, ' ')}
                        </span>
                        <span className="rounded border border-[#24242F] bg-[#0A0A0F] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#9A96A8]">
                          {item.action}
                        </span>
                        <h3 className="font-display text-base font-bold text-[#F4F1FA]">
                          {title}
                        </h3>
                      </div>
                      <p className="text-xs text-[#9A96A8]">
                        Submitted {formatIstDateTime(item.createdAt)}
                        {item.reviewedByEmail
                          ? ` · Reviewed by ${item.reviewedByEmail}`
                          : ''}
                        {item.reviewedAt
                          ? ` on ${formatIstDateTime(item.reviewedAt)}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={editHref}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-3.5 text-xs font-bold text-white transition hover:bg-[#5A22BD]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Edit &amp; Resubmit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setInspectSubmission(item)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleWithdraw(item.id)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#5C1D2B] bg-[#3A121B] px-3 text-xs font-semibold text-[#FCA5A5] hover:bg-[#5B1A29] disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Withdraw
                      </button>
                    </div>
                  </div>

                  {/* Reviewer Feedback Box */}
                  <div className="rounded-lg border border-[#F59E0B]/40 bg-[#23160A] p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#FBBF24]">
                      Reviewer Feedback
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#FEF3C7]">
                      {item.reviewNote?.trim() ||
                        'No specific note provided by reviewer. Inspect the submitted fields and source proof link below, update, and resubmit.'}
                    </p>
                  </div>

                  {/* Key Payload Snapshot */}
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    {item.sourceUrl && (
                      <span className="rounded-md border border-[#24242F] bg-[#0A0A0F] px-2.5 py-1 text-[#C4B5FD]">
                        Proof: {item.sourceUrl}
                      </span>
                    )}
                    {Object.entries(item.payload ?? {})
                      .filter(
                        ([k, v]) =>
                          !PROTECTED_KEYS.has(k) &&
                          v !== null &&
                          v !== undefined &&
                          v !== '' &&
                          typeof v !== 'object'
                      )
                      .slice(0, 6)
                      .map(([k, v]) => (
                        <span
                          key={k}
                          className="rounded-md border border-[#2C244A] bg-[#0A0A0F] px-2.5 py-1 text-[#9A96A8]"
                        >
                          <strong className="text-[#F4F1FA]">
                            {formatFieldLabel(k)}:
                          </strong>{' '}
                          {String(v).slice(0, 48)}
                        </span>
                      ))}
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* TAB 2: DETAILED ACTIVITY LOGS */}
      {activeTab === 'logs' && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:px-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A96A8]" />
                <input
                  type="search"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Search action, entity name, IGN, or ID..."
                  className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pl-10 pr-3 text-xs text-[#F4F1FA]"
                />
              </div>
              <select
                value={logEntityFilter}
                onChange={(e) => setLogEntityFilter(e.target.value)}
                className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              >
                <option value="all">All Entities</option>
                {logEntityTypes.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </select>
              <select
                value={logCategory}
                onChange={(e) => setLogCategory(e.target.value)}
                className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              >
                <option value="all">All Action Types</option>
                <option value="create">Create / Add</option>
                <option value="update">Update / Resubmit</option>
                <option value="delete">Delete / Withdraw</option>
                <option value="transfer">Transfers</option>
                <option value="review">Review Queue</option>
                <option value="codex">Game Codex</option>
              </select>
              <select
                value={logDateRange}
                onChange={(e) => {
                  setLogDateRange(
                    e.target.value as 'all' | 'today' | '7d' | '30d'
                  )
                  setReferenceNow(Date.now())
                }}
                className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9A96A8]">
              <span>
                Showing{' '}
                <strong className="text-[#F4F1FA]">{visibleLogs.length}</strong>{' '}
                of <strong className="text-[#F4F1FA]">{filteredLogs.length}</strong>{' '}
                events
              </span>
              <div className="flex items-center gap-1.5">
                <span>Show:</span>
                {[25, 50, 100, 0].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setLogPageSize(sz)}
                    className={`rounded-md px-2.5 py-1 font-mono font-semibold ${
                      logPageSize === sz
                        ? 'bg-[#6B2CD9] text-white'
                        : 'border border-[#24242F] bg-[#0A0A0F] text-[#C4B5FD]'
                    }`}
                  >
                    {sz === 0 ? 'All' : sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#24242F] bg-[#0F0F15]">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-[#24242F] bg-[#16161F] text-[11px] font-bold uppercase tracking-wider text-[#F4F1FA]">
                <tr>
                  <th className="px-4 py-3.5">Time</th>
                  <th className="px-4 py-3.5">Action</th>
                  <th className="px-4 py-3.5">Target Item</th>
                  <th className="px-4 py-3.5">Summary / Changed Fields</th>
                  <th className="px-4 py-3.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#24242F]">
                {visibleLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-xs text-[#9A96A8]"
                    >
                      No activity logs match your filters.
                    </td>
                  </tr>
                ) : (
                  visibleLogs.map((log) => {
                    const beforeObj =
                      (log.beforeData as Record<string, unknown> | null) ?? {}
                    const afterObj =
                      (log.afterData as Record<string, unknown> | null) ?? {}
                    const targetTitle = extractTargetHeadline(
                      log.entityType,
                      log.afterData ?? log.beforeData ?? null,
                      log.entityId
                    )
                    const previewKeys = Array.from(
                      new Set([
                        ...Object.keys(beforeObj),
                        ...Object.keys(afterObj),
                      ])
                    )
                      .filter((k) => k !== 'payload')
                      .slice(0, 4)

                    return (
                      <tr key={log.id} className="hover:bg-[#1B1B26]">
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[#9A96A8]">
                          {formatIstDateTime(log.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded border border-[#6B2CD9] bg-[#16161F] px-2 py-0.5 font-mono text-[11px] font-bold text-[#C4B5FD]">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#F4F1FA]">
                            {targetTitle}
                          </p>
                          <p className="text-[11px] text-[#9A96A8]">
                            {log.entityType}
                            {log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          {previewKeys.length === 0 ? (
                            <span className="text-[11px] text-[#7E749E]">—</span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {previewKeys.map((k) => (
                                <span
                                  key={k}
                                  className="rounded border border-[#2D244B] bg-[#0A0A0F] px-2 py-0.5 text-[10px] text-[#9A96A8]"
                                >
                                  {k}:{' '}
                                  <strong className="text-[#F4F1FA]">
                                    {formatVal(
                                      afterObj[k] ?? beforeObj[k]
                                    ).slice(0, 28)}
                                  </strong>
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {log.beforeData || log.afterData ? (
                            <button
                              type="button"
                              onClick={() => void openLogDiff(log)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-2.5 text-[11px] font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
                            >
                              <Eye className="h-3 w-3" />
                              Details
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#7E749E]">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ALL APPROVAL SUBMISSIONS */}
      {activeTab === 'submissions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#24242F] bg-[#0F0F15] p-3">
            {(
              [
                ['all', 'All'],
                ['returned', 'Returned'],
                ['pending', 'Pending'],
                ['approved', 'Approved'],
                ['withdrawn', 'Withdrawn'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setSubStatusFilter(k)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  subStatusFilter === k
                    ? 'bg-[#6B2CD9] text-white'
                    : 'bg-[#16161F] text-[#9A96A8] hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-8 text-center text-xs text-[#9A96A8]">
              No approval queue submissions found for this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSubmissions.map((item) => {
                const headline = extractTargetHeadline(
                  item.entityType,
                  item.payload,
                  item.entityId
                )
                const isRet = isReturnedStatus(item.status)
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            item.status === 'approved'
                              ? 'bg-[#123828] text-[#6EE7B7]'
                              : isRet
                                ? 'bg-[#3A121B] text-[#FCA5A5]'
                                : item.status === 'withdrawn'
                                  ? 'bg-[#1E1E29] text-[#9A96A8]'
                                  : 'bg-[#FFC93C] text-[#231048]'
                          }`}
                        >
                          {item.status}
                        </span>
                        <span className="rounded bg-[#16161F] px-2 py-0.5 text-[10px] font-bold uppercase text-[#C4B5FD]">
                          {item.entityType}
                        </span>
                        <strong className="text-sm text-[#F4F1FA]">
                          {headline}
                        </strong>
                      </div>
                      <p className="text-xs text-[#9A96A8]">
                        {formatIstDateTime(item.createdAt)}
                        {item.reviewedByEmail
                          ? ` · Reviewer: ${item.reviewedByEmail}`
                          : ''}
                      </p>
                      {item.reviewNote && (
                        <p className="text-xs text-[#FDE68A]">
                          Feedback: {item.reviewNote}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectSubmission(item)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </button>
                      {isRet && (
                        <Link
                          href={getReturnedTaskEditHref(item)}
                          className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#6B2CD9] px-3 text-xs font-bold text-white hover:bg-[#5A22BD]"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Fix &amp; Resubmit
                        </Link>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Detailed Audit Diff Modal */}
      <ModalDialog
        open={Boolean(inspectLog)}
        onClose={() => setInspectLog(null)}
        title={`Activity Details: ${inspectLog?.action ?? ''}`}
        subtitle={
          inspectLog
            ? `${inspectLog.entityType} · ${formatIstDateTime(inspectLog.createdAt)}`
            : undefined
        }
        maxWidth="max-w-3xl"
        footer={
          <button
            type="button"
            onClick={() => setInspectLog(null)}
            className="h-10 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white"
          >
            Close
          </button>
        }
      >
        {inspectLog && logDiffLoading ? (
          <p className="py-8 text-center text-xs text-slate-400">
            Loading action details...
          </p>
        ) : inspectLog &&
          (() => {
            const beforeObj =
              (inspectLog.beforeData as Record<string, unknown> | null) ?? {}
            const rawAfter =
              (inspectLog.afterData as Record<string, unknown> | null) ?? {}
            const afterObj =
              rawAfter.payload &&
              typeof rawAfter.payload === 'object' &&
              !Array.isArray(rawAfter.payload)
                ? {
                    ...rawAfter,
                    ...(rawAfter.payload as Record<string, unknown>),
                  }
                : rawAfter
            const keys = Array.from(
              new Set([...Object.keys(beforeObj), ...Object.keys(afterObj)])
            ).filter((k) => k !== 'payload')

            return (
              <div className="space-y-4">
                {keys.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-[#24242F] bg-[#0A0A0F]">
                    <div className="border-b border-[#24242F] bg-[#16161F] px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                      Field Comparison ({keys.length})
                    </div>
                    <div className="max-h-64 divide-y divide-[#24242F]/60 overflow-y-auto text-xs">
                      {keys.map((key) => {
                        const bVal = formatVal(beforeObj[key])
                        const aVal = formatVal(afterObj[key])
                        const changed = bVal !== aVal
                        return (
                          <div
                            key={key}
                            className="grid grid-cols-1 gap-2 px-4 py-2 sm:grid-cols-12"
                          >
                            <span className="font-semibold text-[#C4B5FD] sm:col-span-3">
                              {formatFieldLabel(key)}
                            </span>
                            <span className="break-all text-[#FCA5A5]/80 sm:col-span-4">
                              {bVal}
                            </span>
                            <span
                              className={`break-all sm:col-span-5 ${
                                changed
                                  ? 'font-semibold text-[#6EE7B7]'
                                  : 'text-[#9A96A8]'
                              }`}
                            >
                              {aVal}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                <details className="rounded-xl border border-[#24242F] bg-[#0A0A0F] p-3">
                  <summary className="cursor-pointer text-[11px] font-semibold text-[#9A96A8] hover:text-white">
                    Raw Before / After JSON
                  </summary>
                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <pre className="max-h-56 overflow-auto rounded-lg border border-[#24242F] bg-[#0F0F15] p-3 font-mono text-[11px] text-[#FCA5A5]">
                      {JSON.stringify(inspectLog.beforeData ?? null, null, 2)}
                    </pre>
                    <pre className="max-h-56 overflow-auto rounded-lg border border-[#24242F] bg-[#0F0F15] p-3 font-mono text-[11px] text-[#6EE7B7]">
                      {JSON.stringify(inspectLog.afterData ?? null, null, 2)}
                    </pre>
                  </div>
                </details>
              </div>
            )
          })()}
      </ModalDialog>

      {/* Submission Inspection Modal */}
      <ModalDialog
        open={Boolean(inspectSubmission)}
        onClose={() => setInspectSubmission(null)}
        title={`Submission: ${
          inspectSubmission
            ? extractTargetHeadline(
                inspectSubmission.entityType,
                inspectSubmission.payload,
                inspectSubmission.entityId
              )
            : ''
        }`}
        subtitle={
          inspectSubmission
            ? `${inspectSubmission.entityType} · ${inspectSubmission.status.toUpperCase()}`
            : undefined
        }
        maxWidth="max-w-2xl"
        footer={
          <button
            type="button"
            onClick={() => setInspectSubmission(null)}
            className="h-10 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white"
          >
            Close
          </button>
        }
      >
        {inspectSubmission && (
          <div className="space-y-4">
            {inspectSubmission.reviewNote && (
              <div className="rounded-lg border border-[#F59E0B]/40 bg-[#23160A] p-3 text-xs text-[#FEF3C7]">
                <strong className="text-[#FBBF24]">Reviewer Note:</strong>{' '}
                {inspectSubmission.reviewNote}
              </div>
            )}
            <pre className="max-h-80 overflow-auto rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4 font-mono text-[11px] text-[#C4B5FD]">
              {JSON.stringify(inspectSubmission.payload, null, 2)}
            </pre>
          </div>
        )}
      </ModalDialog>
    </div>
  )
}
