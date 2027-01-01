'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Gamepad2,
  History,
  KeyRound,
  LogOut,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react'

interface OpsOverview {
  kpis: {
    totalContributors: number
    active7d: number
    pendingReviews: number
    oldestPendingHours: number
    pendingPermissionRequests: number
    unactivatedInvites: number
    editsToday: number
    neglectedGames: number
    twoFactorEnabled: number
    twoFactorMissingAdmins: number
    lockedAccounts: number
    mcpConnectedCount: number
    mcpKeyUnusedCount: number
    mcpNotConnectedCount: number
    alertsCount: number
  }
  alerts: {
    id: string
    severity: 'critical' | 'warning' | 'info'
    title: string
    detail: string
    email?: string
  }[]
  funnel: {
    applied: number
    approved: number
    accountsCreated: number
    passwordSet: number
    madeFirstEdit: number
    active7d: number
  }
  contributors: {
    id: string
    email: string
    displayName: string
    publicName: string | null
    role: string
    assignedGameNames: string[]
    allGamesAccess: boolean
    requireApproval: boolean
    canPublishDirectly: boolean
    isActive: boolean
    sessionVersion: number
    totpEnabled: boolean
    isLocked: boolean
    failedLoginAttempts: number
    inviteStatus: 'active' | 'invite_pending' | 'expired' | 'disabled'
    lastLoginAt: string | null
    edits1d: number
    edits7d: number
    edits30d: number
    editsTotal: number
    approved: number
    rejected: number
    returned: number
    pending: number
    approvalRate: number | null
    trustScore: number
    mcpCalls: number
    mcpActive: boolean
    mcpKeyId: string | null
    mcpKeyCount: number
    mcpLastUsedAt: string | null
    mcpConnected: boolean
    mcpStatus: 'connected' | 'key_unused' | 'not_connected'
    flags: {
      promoteReady: boolean
      inactive7d: boolean
      lowApproval: boolean
    }
  }[]
  pendingPermissionRequests: {
    id: string
    submittedByEmail: string
    submittedByName: string
    currentRole: string
    requestedPermissions: string[]
    requestedGameNames: string[]
    allGamesRequested: boolean
    reason: string | null
    createdAt: string | null
  }[]
  gameCoverage: {
    id: string
    name: string
    shortName: string
    slug: string
    assignedEditors: number
    teams: number
    players: number
    tournaments: number
    edits14d: number
    entityTotal: number
    health: 'healthy' | 'low' | 'neglected'
  }[]
  recentAuditDiffs: {
    id: string
    actorEmail: string
    actorName: string
    action: string
    entityType: string
    entityId: string | null
    createdAt: string | null
    changes: { field: string; before: string; after: string }[]
    canRevert: boolean
  }[]
  canMutate: boolean
  isSuperAdmin: boolean
}

type TabKey = 'overview' | 'contributors' | 'requests' | 'games' | 'audit'
type ContributorFilter =
  | 'all'
  | 'mcp_connected'
  | 'mcp_not_connected'
  | 'promote_ready'
  | 'inactive'
  | 'invite_pending'
  | 'low_approval'

function timeAgo(iso: string | null): string {
  if (!iso) return 'Never'
  const ms = Date.now() - new Date(iso).getTime()
  if (ms < 0) return 'Just now'
  const mins = Math.floor(ms / 60_000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

export function OpsCommandCenter() {
  const [data, setData] = useState<OpsOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<TabKey>('overview')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<ContributorFilter>('all')
  const [gameSearch, setGameSearch] = useState('')
  const [auditSearch, setAuditSearch] = useState('')
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/ops/overview', { cache: 'no-store' })
      const json = (await res.json().catch(() => ({}))) as OpsOverview & { error?: string }
      if (!res.ok) {
        setError(json.error || 'Failed to load Ops Center.')
        return
      }
      setData(json)
    } catch {
      setError('Network error loading Ops Center.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function runAction(
    busyKey: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) {
    setBusyId(busyKey)
    setToast(null)
    try {
      const res = await fetch('/api/ops/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        error?: string
        message?: string
      }
      if (!res.ok || !json.ok) {
        setToast({ ok: false, text: json.error || 'Action failed.' })
        return
      }
      setToast({ ok: true, text: json.message || successMsg })
      await load()
    } catch {
      setToast({ ok: false, text: 'Network error.' })
    } finally {
      setBusyId(null)
    }
  }

  const filteredContributors = useMemo(() => {
    if (!data) return []
    const q = search.trim().toLowerCase()
    return data.contributors.filter((c) => {
      if (filter === 'mcp_connected' && !c.mcpConnected) return false
      if (filter === 'mcp_not_connected' && (!c.isActive || c.mcpConnected)) return false
      if (filter === 'promote_ready' && !c.flags.promoteReady) return false
      if (filter === 'inactive' && !c.flags.inactive7d) return false
      if (filter === 'invite_pending' && c.inviteStatus !== 'invite_pending' && c.inviteStatus !== 'expired')
        return false
      if (filter === 'low_approval' && !c.flags.lowApproval) return false
      if (!q) return true
      return (
        c.displayName.toLowerCase().includes(q) ||
        (c.publicName ?? '').toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.assignedGameNames.some((g) => g.toLowerCase().includes(q))
      )
    })
  }, [data, search, filter])

  const filteredGames = useMemo(() => {
    if (!data) return []
    const q = gameSearch.trim().toLowerCase()
    if (!q) return data.gameCoverage
    return data.gameCoverage.filter(
      (g) => g.name.toLowerCase().includes(q) || g.shortName.toLowerCase().includes(q) || g.slug.includes(q)
    )
  }, [data, gameSearch])

  const filteredAudits = useMemo(() => {
    if (!data) return []
    const q = auditSearch.trim().toLowerCase()
    if (!q) return data.recentAuditDiffs
    return data.recentAuditDiffs.filter(
      (a) =>
        a.actorName.toLowerCase().includes(q) ||
        a.actorEmail.toLowerCase().includes(q) ||
        a.action.toLowerCase().includes(q) ||
        a.entityType.toLowerCase().includes(q)
    )
  }, [data, auditSearch])

  if (loading && !data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center rounded-2xl border border-[#24242F] bg-[#0F0F15] p-12 text-sm text-[#9A96A8]">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin text-[#A78BFA]" />
        Loading Ops Command Center…
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-8 text-center text-sm text-rose-200">
        {error || 'Could not load Ops Command Center.'}
      </div>
    )
  }

  const funnelMax = Math.max(
    1,
    data.funnel.applied,
    data.funnel.accountsCreated
  )

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="rounded-2xl border border-[#24242F] bg-gradient-to-br from-[#1A1233] via-[#0F0F15] to-[#0A0A0F] p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300 uppercase">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Live Operations
              </span>
              {data.kpis.alertsCount > 0 && (
                <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-200 uppercase">
                  {data.kpis.alertsCount} Alerts
                </span>
              )}
            </div>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white">
              Ops Command Center
            </h1>
            <p className="mt-1 text-sm text-[#9A96A8]">
              Full visibility across every contributor, permission request, game coverage, MCP key, and audit diff.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={load}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#24242F] bg-[#16161F] px-4 text-xs font-bold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <a
              href="/api/ops/export"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#6B2CD9] px-4 text-xs font-bold text-white shadow-lg transition hover:bg-[#7D41E6]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV Report
            </a>
          </div>
        </div>

        {/* 7-Card KPI Pulse Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {[
            { label: 'Active (7d)', value: `${data.kpis.active7d}/${data.kpis.totalContributors}`, tone: 'text-emerald-300', icon: Users },
            { label: 'Edits (24h)', value: String(data.kpis.editsToday), tone: 'text-[#C4A8FF]', icon: Activity },
            {
              label: 'MCP Connected',
              value: `${data.kpis.mcpConnectedCount}/${data.kpis.mcpConnectedCount + data.kpis.mcpKeyUnusedCount + data.kpis.mcpNotConnectedCount}`,
              sub:
                data.kpis.mcpKeyUnusedCount > 0
                  ? `${data.kpis.mcpKeyUnusedCount} unused · ${data.kpis.mcpNotConnectedCount} none`
                  : `${data.kpis.mcpNotConnectedCount} not connected`,
              tone:
                data.kpis.mcpKeyUnusedCount + data.kpis.mcpNotConnectedCount > 0
                  ? 'text-amber-300'
                  : 'text-emerald-300',
              icon: Sparkles,
            },
            {
              label: 'Pending Queue',
              value: String(data.kpis.pendingReviews),
              sub: data.kpis.oldestPendingHours > 0 ? `Oldest: ${data.kpis.oldestPendingHours}h` : 'All fresh',
              tone: data.kpis.oldestPendingHours > 24 ? 'text-rose-300' : 'text-amber-300',
              icon: Clock,
            },
            {
              label: '2FA Security',
              value: `${data.kpis.twoFactorEnabled}/${data.kpis.totalContributors}`,
              sub: data.kpis.lockedAccounts > 0 ? `${data.kpis.lockedAccounts} locked` : `${data.kpis.twoFactorMissingAdmins} admin missing`,
              tone: data.kpis.lockedAccounts > 0 || data.kpis.twoFactorMissingAdmins > 0 ? 'text-rose-300' : 'text-emerald-300',
              icon: ShieldCheck,
            },
            {
              label: 'Invites Pending',
              value: String(data.kpis.unactivatedInvites),
              tone: data.kpis.unactivatedInvites > 0 ? 'text-amber-300' : 'text-emerald-300',
              icon: KeyRound,
            },
            {
              label: 'Neglected Games',
              value: String(data.kpis.neglectedGames),
              sub: '0 edits / 14d',
              tone: data.kpis.neglectedGames > 0 ? 'text-rose-300' : 'text-emerald-300',
              icon: Gamepad2,
            },
          ].map((k) => {
            const Icon = k.icon
            return (
              <div
                key={k.label}
                className="rounded-xl border border-white/10 bg-[#0A0A0F]/80 p-3.5"
              >
                <div className="flex items-center justify-between text-[#9A96A8]">
                  <span className="text-[10px] font-bold uppercase tracking-wider">{k.label}</span>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <p className={`mt-2 font-display text-2xl font-extrabold tabular-nums ${k.tone}`}>
                  {k.value}
                </p>
                {k.sub && <p className="mt-0.5 text-[10px] text-[#7D7499]">{k.sub}</p>}
              </div>
            )
          })}
        </div>
      </div>

      {toast && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-semibold ${
            toast.ok
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview' as TabKey, label: 'Overview & Funnel', icon: Activity },
          { id: 'contributors' as TabKey, label: `Contributors (${data.contributors.length})`, icon: Users },
          {
            id: 'requests' as TabKey,
            label: `Permission Requests (${data.pendingPermissionRequests.length})`,
            icon: ShieldCheck,
          },
          { id: 'games' as TabKey, label: `Game Coverage (${data.gameCoverage.length})`, icon: Gamepad2 },
          { id: 'audit' as TabKey, label: 'Audit Diff & Rollback', icon: History },
        ].map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                active
                  ? 'border-[#8E5CF6] bg-[#6B2CD9] text-white shadow-md'
                  : 'border-[#24242F] bg-[#0F0F15] text-[#C8C0DE] hover:border-[#6B2CD9]/60 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* TAB 1: OVERVIEW & FUNNEL */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Onboarding Funnel */}
          <section className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-6">
            <h2 className="font-display text-lg font-bold text-white">
              Contributor Onboarding Funnel
            </h2>
            <p className="mt-0.5 text-xs text-[#9A96A8]">
              Track where people drop off from application to active contributor.
            </p>
            <div className="mt-5 space-y-3.5">
              {[
                { label: 'Applications Received', value: data.funnel.applied, color: 'bg-[#6B2CD9]' },
                { label: 'Applications Approved', value: data.funnel.approved, color: 'bg-[#8E5CF6]' },
                { label: 'CMS Accounts Created', value: data.funnel.accountsCreated, color: 'bg-sky-500' },
                { label: 'Password Set (Activated)', value: data.funnel.passwordSet, color: 'bg-cyan-400' },
                { label: 'Made First Edit', value: data.funnel.madeFirstEdit, color: 'bg-emerald-400' },
                { label: 'Active This Week (7d)', value: data.funnel.active7d, color: 'bg-emerald-500' },
              ].map((step) => {
                const pct = Math.min(100, Math.round((step.value / funnelMax) * 100))
                return (
                  <div key={step.label}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#E8DEFF]">{step.label}</span>
                      <span className="font-mono font-bold text-white tabular-nums">{step.value}</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-[#0A0A0F]">
                      <div className={`h-full rounded-full transition-all ${step.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Anomaly & Ops Alerts */}
          <section className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Proactive Health &amp; Abuse Alerts
                </h2>
                <p className="mt-0.5 text-xs text-[#9A96A8]">
                  Auto-detected risks so problems come to you before DMs do.
                </p>
              </div>
              <ShieldAlert className="h-5 w-5 text-amber-300" />
            </div>
            <div className="mt-4 space-y-2.5">
              {data.alerts.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-200">
                  <CheckCircle2 className="h-4 w-4" />
                  All clear — no anomalies, stale queues, or risk spikes detected.
                </div>
              ) : (
                data.alerts.map((al) => (
                  <div
                    key={al.id}
                    className={`rounded-xl border p-3.5 text-xs ${
                      al.severity === 'critical'
                        ? 'border-rose-500/45 bg-rose-500/12 text-rose-100'
                        : al.severity === 'warning'
                          ? 'border-amber-500/40 bg-amber-500/12 text-amber-100'
                          : 'border-sky-500/35 bg-sky-500/12 text-sky-100'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{al.title}</span>
                    </div>
                    <p className="mt-1 opacity-85">{al.detail}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: CONTRIBUTORS SCORECARD & 1-CLICK CONTROLS */}
      {tab === 'contributors' && (
        <section className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7D7499]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search contributor, email, role, or game…"
                className="h-10 w-full rounded-xl border border-[#24242F] bg-[#0A0A0F] pr-3 pl-9 text-xs text-white placeholder:text-[#7D7499] focus:border-[#8E5CF6] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all' as ContributorFilter, label: 'All' },
                { id: 'mcp_connected' as ContributorFilter, label: `MCP Connected (${data.kpis.mcpConnectedCount})` },
                {
                  id: 'mcp_not_connected' as ContributorFilter,
                  label: `MCP Not Connected (${data.kpis.mcpKeyUnusedCount + data.kpis.mcpNotConnectedCount})`,
                },
                { id: 'promote_ready' as ContributorFilter, label: 'Promote Ready' },
                { id: 'inactive' as ContributorFilter, label: 'Inactive 7d+' },
                { id: 'invite_pending' as ContributorFilter, label: 'Invite Pending' },
                { id: 'low_approval' as ContributorFilter, label: 'Low Approval' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                    filter === f.id
                      ? 'border-[#8E5CF6] bg-[#6B2CD9]/40 text-white'
                      : 'border-[#2B2348] bg-[#0A0A0F] text-[#9A96A8] hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-xs">
              <thead>
                <tr className="border-y border-[#2B2348] text-[10px] font-bold uppercase tracking-wider text-[#9A96A8]">
                  <th className="py-3 pr-3">Contributor</th>
                  <th className="py-3 px-2">Role &amp; Mode</th>
                  <th className="py-3 px-2">Games</th>
                  <th className="py-3 px-2 text-center">Edits (7d/30d)</th>
                  <th className="py-3 px-2 text-center">Approval %</th>
                  <th className="py-3 px-2 text-center">Trust</th>
                  <th className="py-3 px-2 text-center">MCP</th>
                  <th className="py-3 px-2">Last Login</th>
                  <th className="py-3 pl-2 text-right">1-Click Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B2348]/70">
                {filteredContributors.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            !c.isActive
                              ? 'bg-rose-500'
                              : c.inviteStatus === 'active'
                                ? 'bg-emerald-400'
                                : 'bg-amber-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-white">{c.publicName || c.displayName}</span>
                            {c.flags.promoteReady && (
                              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 uppercase">
                                Promote Ready
                              </span>
                            )}
                            {c.inviteStatus === 'invite_pending' && (
                              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-200 uppercase">
                                Invite Pending
                              </span>
                            )}
                            {c.inviteStatus === 'expired' && (
                              <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-200 uppercase">
                                Expired
                              </span>
                            )}
                            {c.totpEnabled ? (
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 uppercase">
                                2FA
                              </span>
                            ) : (
                              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#7D7499] uppercase">
                                No 2FA
                              </span>
                            )}
                            {c.isLocked && (
                              <span className="rounded bg-rose-500/25 px-1.5 py-0.5 text-[9px] font-bold text-rose-200 uppercase">
                                Locked
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11px] text-[#7D7499]">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      <p className="font-semibold text-[#E8DEFF]">{c.role.replace(/_/g, ' ')}</p>
                      <p className={`text-[10px] font-bold ${c.requireApproval ? 'text-amber-300' : 'text-emerald-300'}`}>
                        {c.requireApproval ? 'Review Mode' : 'Direct Publish'}
                      </p>
                    </td>
                    <td className="py-3 px-2">
                      {c.allGamesAccess ? (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">
                          All Games
                        </span>
                      ) : c.assignedGameNames.length > 0 ? (
                        <span className="text-[11px] text-[#C8C0DE]">
                          {c.assignedGameNames.slice(0, 3).join(', ')}
                          {c.assignedGameNames.length > 3 ? ` +${c.assignedGameNames.length - 3}` : ''}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#7D7499]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-center font-mono font-bold text-white tabular-nums">
                      {c.edits7d} <span className="text-[#7D7499]">/ {c.edits30d}</span>
                    </td>
                    <td className="py-3 px-2 text-center font-mono font-bold tabular-nums">
                      {c.approvalRate !== null ? (
                        <span className={c.approvalRate >= 80 ? 'text-emerald-300' : c.approvalRate >= 60 ? 'text-amber-300' : 'text-rose-300'}>
                          {c.approvalRate}%
                        </span>
                      ) : (
                        <span className="text-[#7D7499]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-2">
                      <div className="mx-auto flex w-16 flex-col items-center gap-1">
                        <span className="font-mono text-[10px] font-bold text-white">{c.trustScore}</span>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A0A0F]">
                          <div
                            className={`h-full rounded-full ${c.trustScore >= 75 ? 'bg-emerald-400' : c.trustScore >= 45 ? 'bg-amber-400' : 'bg-rose-400'}`}
                            style={{ width: `${c.trustScore}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center">
                      {c.mcpStatus === 'connected' ? (
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            Connected · {c.mcpCalls}
                          </span>
                          <span className="text-[10px] text-[#7D7499]">
                            {timeAgo(c.mcpLastUsedAt)}
                          </span>
                        </div>
                      ) : c.mcpStatus === 'key_unused' ? (
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                            Key Unused
                          </span>
                          <span className="text-[10px] text-[#7D7499]">0 cmds</span>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-300/90">
                          Not Connected
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-[11px] text-[#9A96A8]">{timeAgo(c.lastLoginAt)}</td>
                    <td className="py-3 pl-2">
                      {data.canMutate ? (
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={busyId === `rev-${c.id}`}
                            onClick={() =>
                              runAction(
                                `rev-${c.id}`,
                                { action: 'toggle_review_mode', userId: c.id },
                                `Updated publishing mode for ${c.displayName}.`
                              )
                            }
                            title={c.requireApproval ? 'Switch to Direct Publish' : 'Demote to Review Mode'}
                            className="rounded-lg border border-[#24242F] bg-[#0A0A0F] px-2 py-1 text-[10px] font-bold text-[#E8DEFF] hover:border-[#8E5CF6]"
                          >
                            {c.requireApproval ? 'Allow Direct' : 'Review Mode'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === `out-${c.id}`}
                            onClick={() =>
                              runAction(
                                `out-${c.id}`,
                                { action: 'force_logout', userId: c.id },
                                `Logged out all devices for ${c.displayName}.`
                              )
                            }
                            title="Force Logout All Devices"
                            className="rounded-lg border border-[#24242F] bg-[#0A0A0F] p-1.5 text-amber-300 hover:border-amber-400"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                          </button>
                          {c.mcpKeyId && (
                            <button
                              type="button"
                              disabled={busyId === `mcp-${c.mcpKeyId}`}
                              onClick={() =>
                                runAction(
                                  `mcp-${c.mcpKeyId}`,
                                  { action: 'toggle_mcp_key', mcpKeyId: c.mcpKeyId },
                                  `Toggled MCP key for ${c.displayName}.`
                                )
                              }
                              title={c.mcpActive ? 'Pause MCP Key' : 'Resume MCP Key'}
                              className={`rounded-lg border p-1.5 ${
                                c.mcpActive
                                  ? 'border-[#24242F] bg-[#0A0A0F] text-sky-300 hover:border-sky-400'
                                  : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === `act-${c.id}`}
                            onClick={() =>
                              runAction(
                                `act-${c.id}`,
                                { action: 'toggle_active', userId: c.id },
                                `${c.isActive ? 'Paused' : 'Reactivated'} ${c.displayName}.`
                              )
                            }
                            title={c.isActive ? 'Pause Account' : 'Reactivate Account'}
                            className={`rounded-lg border p-1.5 ${
                              c.isActive
                                ? 'border-[#24242F] bg-[#0A0A0F] text-rose-300 hover:border-rose-400'
                                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {c.isActive ? <PauseCircle className="h-3.5 w-3.5" /> : <PlayCircle className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-[#7D7499]">View only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: PERMISSION REQUESTS (1-CLICK APPROVE/DENY) */}
      {tab === 'requests' && (
        <section className="space-y-3">
          {data.pendingPermissionRequests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#24242F] bg-[#0F0F15] p-10 text-center text-sm text-[#9A96A8]">
              <Sparkles className="mx-auto mb-2 h-6 w-6 text-emerald-400" />
              No pending permission requests right now!
            </div>
          ) : (
            data.pendingPermissionRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-white">
                      {req.submittedByName}
                    </span>
                    <span className="text-xs text-[#7D7499]">{req.submittedByEmail}</span>
                    <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                      {req.currentRole.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[11px] text-[#7D7499]">{timeAgo(req.createdAt)}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {req.allGamesRequested && (
                      <span className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-200">
                        All Games Access
                      </span>
                    )}
                    {req.requestedGameNames.map((g) => (
                      <span key={g} className="rounded-md bg-sky-500/20 px-2 py-0.5 font-semibold text-sky-200">
                        Game: {g}
                      </span>
                    ))}
                    {req.requestedPermissions.map((p) => (
                      <span key={p} className="rounded-md bg-[#6B2CD9]/35 px-2 py-0.5 font-semibold text-[#E8DEFF]">
                        {p.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                  {req.reason && <p className="text-xs italic text-[#C8C0DE]">&ldquo;{req.reason}&rdquo;</p>}
                </div>

                {data.canMutate && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() =>
                        runAction(
                          req.id,
                          { action: 'decide_permission_request', reviewItemId: req.id, decision: 'approve' },
                          `Approved & applied access for ${req.submittedByName}!`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve &amp; Apply
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() =>
                        runAction(
                          req.id,
                          { action: 'decide_permission_request', reviewItemId: req.id, decision: 'deny' },
                          `Denied request from ${req.submittedByName}.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Deny
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB 4: GAME COVERAGE HEATMAP */}
      {tab === 'games' && (
        <section className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#9A96A8]">
              Spot neglected games with zero recent updates at a glance.
            </p>
            <input
              type="search"
              value={gameSearch}
              onChange={(e) => setGameSearch(e.target.value)}
              placeholder="Filter games…"
              className="h-9 w-64 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs text-white placeholder:text-[#7D7499] focus:border-[#8E5CF6] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredGames.map((g) => (
              <div
                key={g.id}
                className={`rounded-xl border p-4 ${
                  g.health === 'healthy'
                    ? 'border-emerald-500/35 bg-emerald-500/[0.06]'
                    : g.health === 'low'
                      ? 'border-amber-500/35 bg-amber-500/[0.05]'
                      : 'border-[#2B2348] bg-[#0A0A0F]/80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate font-display text-sm font-bold text-white">{g.name}</h3>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                      g.health === 'healthy'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : g.health === 'low'
                          ? 'bg-amber-500/20 text-amber-200'
                          : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {g.health}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px] text-[#C8C0DE]">
                  <span>Editors: <strong className="text-white">{g.assignedEditors}</strong></span>
                  <span>Edits 14d: <strong className="text-white">{g.edits14d}</strong></span>
                  <span>Teams: <strong className="text-white">{g.teams}</strong></span>
                  <span>Players: <strong className="text-white">{g.players}</strong></span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 5: AUDIT DIFF & 1-CLICK ROLLBACK */}
      {tab === 'audit' && (
        <section className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#9A96A8]">
              Field-by-field Before → After changes with 1-click Super Admin rollback.
            </p>
            <input
              type="search"
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder="Search actor, action, or entity…"
              className="h-9 w-64 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs text-white placeholder:text-[#7D7499] focus:border-[#8E5CF6] focus:outline-none"
            />
          </div>
          <div className="space-y-2.5">
            {filteredAudits.map((a) => (
              <div key={a.id} className="rounded-xl border border-[#2B2348] bg-[#0A0A0F] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-white">{a.actorName}</span>
                    <span className="rounded bg-[#6B2CD9]/30 px-2 py-0.5 font-mono text-[10px] font-bold text-[#E8DEFF]">
                      {a.action}
                    </span>
                    <span className="text-[#7D7499]">{a.entityType}</span>
                    <span className="text-[11px] text-[#7D7499]">{timeAgo(a.createdAt)}</span>
                  </div>
                  {data.isSuperAdmin && a.canRevert && (
                    <button
                      type="button"
                      disabled={busyId === `rv-${a.id}`}
                      onClick={() =>
                        runAction(
                          `rv-${a.id}`,
                          { action: 'revert_audit', auditLogId: a.id },
                          `Reverted ${a.entityType} snapshot.`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Revert
                    </button>
                  )}
                </div>
                {a.changes.length > 0 && (
                  <div className="mt-2.5 space-y-1 border-t border-[#2B2348]/80 pt-2 text-[11px]">
                    {a.changes.map((ch) => (
                      <div key={ch.field} className="flex flex-wrap items-center gap-2 font-mono">
                        <span className="text-[#9A96A8]">{ch.field}:</span>
                        <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-200 line-through">
                          {ch.before}
                        </span>
                        <span className="text-[#7D7499]">→</span>
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-200">
                          {ch.after}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
