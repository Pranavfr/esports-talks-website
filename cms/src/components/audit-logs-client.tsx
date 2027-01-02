'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Eye, Loader2, Search } from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { formatIstDateTime } from '@/lib/date-format'

export interface AuditLogRow {
  id: string
  actorEmail: string
  action: string
  entityType: string
  entityId: string | null
  beforeData?: Record<string, unknown> | null
  afterData?: Record<string, unknown> | null
  createdAt: Date | string
}

export function AuditLogsClient({
  logs: initialLogs,
  initialTotalCount,
}: {
  logs: AuditLogRow[]
  initialTotalCount?: number
}) {
  const [logs, setLogs] = useState<AuditLogRow[]>(initialLogs)
  const [totalCount, setTotalCount] = useState<number>(initialTotalCount ?? initialLogs.length)
  const [loadingMore, setLoadingMore] = useState(false)
  const loadMoreRef = useRef<HTMLDivElement | null>(null)
  const [search, setSearch] = useState('')
  const [actorFilter, setActorFilter] = useState('all')
  const [actionCategory, setActionCategory] = useState('all')
  const [exactAction, setExactAction] = useState('all')
  const [entityFilter, setEntityFilter] = useState('all')
  const [dateRange, setDateRange] = useState<'all' | 'today' | '7d' | '30d'>('all')
  const [referenceNow, setReferenceNow] = useState(0)
  const [inspectLog, setInspectLog] = useState<AuditLogRow | null>(null)
  const [diffLoading, setDiffLoading] = useState(false)
  const [diffError, setDiffError] = useState<string | null>(null)
  const [pageSize, setPageSize] = useState<number>(50)

  const hasMoreServer = logs.length < totalCount

  async function fetchMoreLogs() {
    if (loadingMore || !hasMoreServer) return
    setLoadingMore(true)
    try {
      const res = await fetch(
        `/api/audit/list?offset=${encodeURIComponent(logs.length)}&limit=50`,
        { cache: 'no-store' }
      )
      const data = (await res.json().catch(() => ({}))) as {
        logs?: AuditLogRow[]
        totalCount?: number
      }
      if (res.ok && Array.isArray(data.logs) && data.logs.length > 0) {
        setLogs((prev) => {
          const seen = new Set(prev.map((x) => x.id))
          const next = [...prev]
          for (const row of data.logs!) {
            if (!seen.has(row.id)) next.push(row)
          }
          return next
        })
        if (typeof data.totalCount === 'number') setTotalCount(data.totalCount)
        setPageSize((prev) => (prev === 0 ? 0 : prev + data.logs!.length))
      }
    } finally {
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    const el = loadMoreRef.current
    if (!el || !hasMoreServer) return
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void fetchMoreLogs()
        }
      },
      { rootMargin: '200px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  })

  async function openDiff(log: AuditLogRow) {
    setInspectLog(log)
    setDiffError(null)
    if (log.beforeData !== undefined || log.afterData !== undefined) return
    setDiffLoading(true)
    try {
      const res = await fetch(`/api/audit/diff?id=${encodeURIComponent(log.id)}`, {
        cache: 'no-store',
      })
      const data = (await res.json().catch(() => ({}))) as {
        error?: string
        log?: AuditLogRow
      }
      if (!res.ok || !data.log) {
        setDiffError(data.error || 'Failed to load diff')
        return
      }
      setInspectLog(data.log)
    } catch {
      setDiffError('Network error loading diff')
    } finally {
      setDiffLoading(false)
    }
  }

  const actors = useMemo(() => {
    const set = new Set<string>()
    for (const l of logs) set.add(l.actorEmail)
    return Array.from(set).sort()
  }, [logs])

  const entityTypes = useMemo(() => {
    const set = new Set<string>()
    for (const l of logs) set.add(l.entityType)
    return Array.from(set).sort()
  }, [logs])

  const exactActions = useMemo(() => {
    const set = new Set<string>()
    for (const l of logs) set.add(l.action)
    return Array.from(set).sort()
  }, [logs])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const startOfToday = new Date(referenceNow)
    startOfToday.setHours(0, 0, 0, 0)

    return logs.filter((log) => {
      if (actorFilter !== 'all' && log.actorEmail !== actorFilter) return false
      if (entityFilter !== 'all' && log.entityType !== entityFilter) return false
      if (exactAction !== 'all' && log.action !== exactAction) return false

      if (actionCategory !== 'all') {
        const a = log.action.toLowerCase()
        if (actionCategory === 'create' && !a.includes('create') && !a.includes('add')) return false
        if (actionCategory === 'update' && !a.includes('update') && !a.includes('upsert') && !a.includes('save') && !a.includes('edit')) return false
        if (actionCategory === 'delete' && !a.includes('delete') && !a.includes('remove')) return false
        if (actionCategory === 'archive' && !a.includes('archive') && !a.includes('restore')) return false
        if (actionCategory === 'transfer' && !a.includes('switch') && !a.includes('transfer')) return false
        if (actionCategory === 'review' && !a.includes('review')) return false
        if (actionCategory === 'lock' && !a.includes('lock')) return false
      }

      if (dateRange !== 'all' && referenceNow > 0) {
        const ts = new Date(log.createdAt).getTime()
        if (dateRange === 'today' && ts < startOfToday.getTime()) return false
        if (dateRange === '7d' && ts < referenceNow - 7 * 24 * 60 * 60 * 1000) return false
        if (dateRange === '30d' && ts < referenceNow - 30 * 24 * 60 * 60 * 1000) return false
      }

      if (!q) return true
      return (
        log.actorEmail.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.entityType.toLowerCase().includes(q) ||
        (log.entityId ?? '').toLowerCase().includes(q)
      )
    })
  }, [logs, search, actorFilter, actionCategory, exactAction, entityFilter, dateRange, referenceNow])

  const visibleLogs = useMemo(
    () => (pageSize === 0 ? filtered : filtered.slice(0, pageSize)),
    [filtered, pageSize]
  )

  const summary = useMemo(() => {
    let creates = 0
    let updates = 0
    let deletes = 0
    let mcp = 0
    for (const l of filtered) {
      const a = l.action.toLowerCase()
      if (a.includes('mcp') || a.startsWith('ai_')) mcp++
      if (a.includes('create') || a.includes('add')) creates++
      else if (a.includes('delete') || a.includes('archive') || a.includes('remove')) deletes++
      else if (a.includes('update') || a.includes('upsert') || a.includes('save') || a.includes('edit')) updates++
    }
    return { total: filtered.length, creates, updates, deletes, mcp }
  }, [filtered])

  function exportCsv() {
    const header = ['Timestamp', 'Actor', 'Action', 'Entity Type', 'Entity ID']
    const rows = filtered.map((l) => [
      new Date(l.createdAt).toISOString(),
      l.actorEmail,
      l.action,
      l.entityType,
      l.entityId ?? '',
    ])
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const hasFilters =
    Boolean(search.trim()) ||
    actorFilter !== 'all' ||
    actionCategory !== 'all' ||
    exactAction !== 'all' ||
    entityFilter !== 'all' ||
    dateRange !== 'all'

  return (
    <div className="space-y-4">
      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Matching Logs', value: summary.total, cls: 'text-white' },
          { label: 'Creates', value: summary.creates, cls: 'text-emerald-300' },
          { label: 'Updates', value: summary.updates, cls: 'text-sky-300' },
          { label: 'Deletes / Archives', value: summary.deletes, cls: 'text-rose-300' },
          { label: 'MCP / AI Calls', value: summary.mcp, cls: 'text-[#C4B5FD]' },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-3.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {k.label}
            </p>
            <p className={`mt-1 font-display text-xl font-extrabold tabular-nums ${k.cls}`}>
              {k.value}
            </p>
          </div>
        ))}
      </div>

      {/* All-Type Filters Toolbar */}
      <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Quick Filters:
          </span>
          {(
            [
              ['Today', () => { setDateRange('today'); setReferenceNow(Date.now()) }],
              ['Last 7 Days', () => { setDateRange('7d'); setReferenceNow(Date.now()) }],
              ['Deletes & Archives', () => setActionCategory('delete')],
              ['Review Actions', () => setActionCategory('review')],
              ['MCP / AI', () => setSearch('mcp')],
            ] as const
          ).map(([lbl, fn]) => (
            <button
              key={lbl}
              type="button"
              onClick={fn}
              className="rounded-md border border-[#24242F] bg-[#16161F] px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-[#6B2CD9] hover:text-white"
            >
              {lbl}
            </button>
          ))}
          <button
            type="button"
            onClick={exportCsv}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-[#2E2E3D] bg-[#16161F] px-3 py-1 text-[11px] font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
          >
            <Download className="h-3 w-3" />
            Export CSV
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A96A8]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actor, action, entity, or ID..."
              className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pl-10 pr-3 text-xs text-[#F4F1FA]"
            />
          </div>

          <select
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
          >
            <option value="all">All Actors</option>
            {actors.map((email) => (
              <option key={email} value={email}>
                {email}
              </option>
            ))}
          </select>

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
            value={actionCategory}
            onChange={(e) => setActionCategory(e.target.value)}
            className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
          >
            <option value="all">All Operation Types</option>
            <option value="create">Create / Add</option>
            <option value="update">Update / Edit</option>
            <option value="delete">Delete / Remove</option>
            <option value="archive">Archive / Restore</option>
            <option value="transfer">Org Switch / Transfer</option>
            <option value="review">Review Queue</option>
            <option value="lock">Lock / Unlock</option>
          </select>

          <select
            value={exactAction}
            onChange={(e) => setExactAction(e.target.value)}
            className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
          >
            <option value="all">All Exact Actions</option>
            {exactActions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>

          <select
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value as 'all' | 'today' | '7d' | '30d')
              setReferenceNow(Date.now())
            }}
            className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setActorFilter('all')
                setActionCategory('all')
                setExactAction('all')
                setEntityFilter('all')
                setDateRange('all')
              }}
              className="h-10 rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] font-medium text-[#9A96A8]">
            Showing <strong className="text-[#F4F1FA]">{visibleLogs.length}</strong> of{' '}
            <strong className="text-[#F4F1FA]">{filtered.length}</strong>{' '}
            {filtered.length !== logs.length ? `matched (${logs.length} total)` : 'audit events'}
          </p>

          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-[#9A96A8]">Show:</span>
            {[25, 50, 100, 250, 0].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setPageSize(size)}
                className={`rounded-md px-2.5 py-1 font-mono font-semibold transition ${
                  pageSize === size
                    ? 'bg-[#6B2CD9] text-white'
                    : 'border border-[#24242F] bg-[#0A0A0F] text-[#C4B5FD] hover:border-[#6B2CD9]'
                }`}
              >
                {size === 0 ? 'All' : size}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Table */}
      <div className="overflow-x-auto rounded-xl border border-[#24242F] bg-[#0F0F15]">
        <table className="w-full text-left text-xs">
          <thead className="border-b-2 border-[#24242F] bg-[#16161F] text-[11px] font-bold uppercase tracking-wider text-[#F4F1FA]">
            <tr>
              <th className="px-4 py-3.5">Timestamp</th>
              <th className="px-4 py-3.5">Actor</th>
              <th className="px-4 py-3.5">Action</th>
              <th className="px-4 py-3.5">Entity</th>
              <th className="px-4 py-3.5 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#24242F]">
            {visibleLogs.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-xs text-[#9A96A8]"
                >
                  No audit logs match the selected filters.
                </td>
              </tr>
            ) : (
              visibleLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#1B1B26]">
                  <td className="px-4 py-3 font-mono text-[11px] text-[#9A96A8]">
                    {formatIstDateTime(log.createdAt)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#F4F1FA]">
                    {log.actorEmail}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded border border-[#6B2CD9] bg-[#16161F] px-2 py-0.5 font-mono text-[11px] font-bold text-[#C4B5FD]">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#F4F1FA]">
                    {log.entityType}
                    {log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ''}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void openDiff(log)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-2.5 text-[11px] font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Diff</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {(pageSize !== 0 && visibleLogs.length < filtered.length) || hasMoreServer ? (
        <div ref={loadMoreRef} className="flex flex-col items-center gap-2 py-2">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => {
              if (pageSize !== 0 && visibleLogs.length < filtered.length) {
                setPageSize((prev) => prev + 50)
              } else {
                void fetchMoreLogs()
              }
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#24242F] bg-[#0F0F15] px-5 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white disabled:opacity-60"
          >
            {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {loadingMore
              ? 'Loading older audit events...'
              : pageSize !== 0 && visibleLogs.length < filtered.length
                ? `Show 50 more (${filtered.length - visibleLogs.length} loaded)`
                : `Load 50 older from database (${(totalCount - logs.length).toLocaleString()} remaining)`}
          </button>
        </div>
      ) : null}

      <ModalDialog
        open={Boolean(inspectLog)}
        onClose={() => setInspectLog(null)}
        title={`Audit Event: ${inspectLog?.action ?? ''}`}
        subtitle={
          inspectLog
            ? `${inspectLog.actorEmail} · ${inspectLog.entityType}${
                inspectLog.entityId ? ` (${inspectLog.entityId})` : ''
              }`
            : undefined
        }
        maxWidth="max-w-3xl"
        footer={
          <button
            type="button"
            onClick={() => setInspectLog(null)}
            className="h-10 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white hover:bg-[#5A22BD]"
          >
            Close
          </button>
        }
      >
        {inspectLog && diffLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#A78BFA]" />
            Loading field diff from database...
          </div>
        ) : inspectLog && diffError ? (
          <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs text-rose-200">
            {diffError}
          </div>
        ) : inspectLog && (() => {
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

          const allKeys = Array.from(
            new Set([...Object.keys(beforeObj), ...Object.keys(afterObj)])
          ).filter((k) => k !== 'payload')

          const fmt = (v: unknown) => {
            if (v === undefined || v === null || v === '') return '—'
            if (typeof v === 'object') return JSON.stringify(v)
            return String(v)
          }

          return (
            <div className="space-y-4">
              {allKeys.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-[#24242F] bg-[#0A0A0F]">
                  <div className="border-b border-[#24242F] bg-[#16161F] px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                    Field Changes Summary
                  </div>
                  <div className="max-h-60 divide-y divide-[#24242F]/60 overflow-y-auto text-xs">
                    {allKeys.map((key) => {
                      const bVal = fmt(beforeObj[key])
                      const aVal = fmt(afterObj[key])
                      const changed = bVal !== aVal
                      return (
                        <div
                          key={key}
                          className="grid grid-cols-1 gap-2 px-4 py-2 sm:grid-cols-12"
                        >
                          <span className="font-semibold text-[#C4B5FD] sm:col-span-3">
                            {key}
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
                <summary className="cursor-pointer text-[11px] font-semibold text-[#9A96A8] hover:text-[#F4F1FA]">
                  View Raw Before / After JSON
                </summary>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold uppercase text-[#FCA5A5]">
                      Before Change
                    </p>
                    <pre className="max-h-64 overflow-auto rounded-lg border border-[#24242F] bg-[#0F0F15] p-3 font-mono text-[11px] text-[#F4F1FA]">
                      {inspectLog.beforeData
                        ? JSON.stringify(inspectLog.beforeData, null, 2)
                        : 'null (New Record)'}
                    </pre>
                  </div>
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold uppercase text-[#6EE7B7]">
                      After Change
                    </p>
                    <pre className="max-h-64 overflow-auto rounded-lg border border-[#24242F] bg-[#0F0F15] p-3 font-mono text-[11px] text-[#F4F1FA]">
                      {inspectLog.afterData
                        ? JSON.stringify(inspectLog.afterData, null, 2)
                        : 'null (Deleted)'}
                    </pre>
                  </div>
                </div>
              </details>
            </div>
          )
        })()}
      </ModalDialog>
    </div>
  )
}
