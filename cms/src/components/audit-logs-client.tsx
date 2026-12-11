'use client'

import { useMemo, useState } from 'react'
import { Eye, Search } from 'lucide-react'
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

export function AuditLogsClient({ logs }: { logs: AuditLogRow[] }) {
  const [search, setSearch] = useState('')
  const [actorFilter, setActorFilter] = useState('all')
  const [actionCategory, setActionCategory] = useState('all')
  const [exactAction, setExactAction] = useState('all')
  const [entityFilter, setEntityFilter] = useState('all')
  const [dateRange, setDateRange] = useState<'all' | 'today' | '7d' | '30d'>('all')
  const [referenceNow, setReferenceNow] = useState(0)
  const [inspectLog, setInspectLog] = useState<AuditLogRow | null>(null)
  const [pageSize, setPageSize] = useState<number>(25)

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

  const hasFilters =
    Boolean(search.trim()) ||
    actorFilter !== 'all' ||
    actionCategory !== 'all' ||
    exactAction !== 'all' ||
    entityFilter !== 'all' ||
    dateRange !== 'all'

  return (
    <div className="space-y-4">
      {/* All-Type Filters Toolbar */}
      <div className="space-y-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actor, action, entity, or ID..."
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] pl-10 pr-3 text-xs text-[#F4F1FA]"
            />
          </div>

          <select
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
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
            className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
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
            className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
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
            className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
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
            className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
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
              className="h-10 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] font-medium text-[#A79EC2]">
            Showing <strong className="text-[#F4F1FA]">{visibleLogs.length}</strong> of{' '}
            <strong className="text-[#F4F1FA]">{filtered.length}</strong>{' '}
            {filtered.length !== logs.length ? `matched (${logs.length} total)` : 'audit events'}
          </p>

          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-[#A79EC2]">Show:</span>
            {[25, 50, 100, 250, 0].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setPageSize(size)}
                className={`rounded-md px-2.5 py-1 font-mono font-semibold transition ${
                  pageSize === size
                    ? 'bg-[#6B2CD9] text-white'
                    : 'border border-[#3B315E] bg-[#0B0816] text-[#C4B5FD] hover:border-[#6B2CD9]'
                }`}
              >
                {size === 0 ? 'All' : size}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Table */}
      <div className="overflow-x-auto rounded-xl border border-[#3B315E] bg-[#130F21]">
        <table className="w-full text-left text-xs">
          <thead className="border-b-2 border-[#3B315E] bg-[#1A142D] text-[11px] font-bold uppercase tracking-wider text-[#F4F1FA]">
            <tr>
              <th className="px-4 py-3.5">Timestamp</th>
              <th className="px-4 py-3.5">Actor</th>
              <th className="px-4 py-3.5">Action</th>
              <th className="px-4 py-3.5">Entity</th>
              <th className="px-4 py-3.5 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#3B315E]">
            {visibleLogs.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-xs text-[#A79EC2]"
                >
                  No audit logs match the selected filters.
                </td>
              </tr>
            ) : (
              visibleLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#1E1734]">
                  <td className="px-4 py-3 font-mono text-[11px] text-[#A79EC2]">
                    {formatIstDateTime(log.createdAt)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#F4F1FA]">
                    {log.actorEmail}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded border border-[#6B2CD9] bg-[#1A142D] px-2 py-0.5 font-mono text-[11px] font-bold text-[#C4B5FD]">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#F4F1FA]">
                    {log.entityType}
                    {log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ''}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {log.beforeData || log.afterData ? (
                      <button
                        type="button"
                        onClick={() => setInspectLog(log)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#3B315E] bg-[#0B0816] px-2.5 text-[11px] font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
                      >
                        <Eye className="h-3 w-3" />
                        <span>Diff</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#7E749E]">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pageSize !== 0 && visibleLogs.length < filtered.length && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setPageSize((prev) => prev + 25)}
            className="h-10 rounded-lg border border-[#3B315E] bg-[#130F21] px-5 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
          >
            Load 25 more ({filtered.length - visibleLogs.length} remaining)
          </button>
        </div>
      )}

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
        {inspectLog && (() => {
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
                <div className="overflow-hidden rounded-xl border border-[#3B315E] bg-[#0B0816]">
                  <div className="border-b border-[#3B315E] bg-[#1A142D] px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                    Field Changes Summary
                  </div>
                  <div className="max-h-60 divide-y divide-[#3B315E]/60 overflow-y-auto text-xs">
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
                                : 'text-[#A79EC2]'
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

              <details className="rounded-xl border border-[#3B315E] bg-[#0B0816] p-3">
                <summary className="cursor-pointer text-[11px] font-semibold text-[#A79EC2] hover:text-[#F4F1FA]">
                  View Raw Before / After JSON
                </summary>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold uppercase text-[#FCA5A5]">
                      Before Change
                    </p>
                    <pre className="max-h-64 overflow-auto rounded-lg border border-[#3B315E] bg-[#130F21] p-3 font-mono text-[11px] text-[#F4F1FA]">
                      {inspectLog.beforeData
                        ? JSON.stringify(inspectLog.beforeData, null, 2)
                        : 'null (New Record)'}
                    </pre>
                  </div>
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold uppercase text-[#6EE7B7]">
                      After Change
                    </p>
                    <pre className="max-h-64 overflow-auto rounded-lg border border-[#3B315E] bg-[#130F21] p-3 font-mono text-[11px] text-[#F4F1FA]">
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
