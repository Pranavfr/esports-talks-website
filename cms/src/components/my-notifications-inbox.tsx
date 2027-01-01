'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock3,
  Info,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

interface NotificationItem {
  id: string
  title: string
  message: string
  category?: string | null
  severity?: string | null
  sourceType?: string | null
  senderEmail?: string | null
  actionUrl?: string | null
  actionLabel?: string | null
  linkUrl?: string | null
  isRead: boolean
  createdAt?: string | null
}

type FilterKey = 'all' | 'unread' | 'urgent' | 'tasks' | 'announcements'

function formatRelative(iso?: string | null): string {
  if (!iso) return ''
  const ms = new Date(iso).getTime()
  if (Number.isNaN(ms)) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000))
  if (diffSec < 60) return 'Just now'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function getSeverityStyle(severity?: string | null) {
  switch ((severity ?? 'info').toLowerCase()) {
    case 'critical':
      return {
        bar: 'bg-rose-500',
        badge: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
        iconWrap: 'border-rose-500/30 bg-rose-500/10 text-rose-400',
        Icon: ShieldAlert,
        label: 'Critical',
      }
    case 'warning':
      return {
        bar: 'bg-amber-400',
        badge: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
        iconWrap: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
        Icon: AlertTriangle,
        label: 'Warning',
      }
    case 'success':
      return {
        bar: 'bg-emerald-400',
        badge: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
        iconWrap: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
        Icon: CheckCircle2,
        label: 'Success',
      }
    default:
      return {
        bar: 'bg-[#8B5CF6]',
        badge: 'border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#C4B5FD]',
        iconWrap: 'border-[#8B5CF6]/30 bg-[#8B5CF6]/10 text-[#A78BFA]',
        Icon: Info,
        label: 'Info',
      }
  }
}

export function MyNotificationsInbox() {
  const [items, setItems] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterKey>('all')
  const [search, setSearch] = useState('')

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/notifications', { cache: 'no-store' })
      if (!res.ok) return
      const data = (await res.json()) as {
        notifications?: NotificationItem[]
        unreadCount?: number
      }
      setItems(data.notifications ?? [])
      setUnreadCount(data.unreadCount ?? 0)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function markRead(id: string) {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
    setUnreadCount((c) => Math.max(0, c - 1))
    await fetch('/api/notifications/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: [id] }),
    }).catch(() => {})
    window.dispatchEvent(new Event('cms-notifications-refresh'))
  }

  async function markAllRead() {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })))
    setUnreadCount(0)
    await fetch('/api/notifications/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAll: true }),
    }).catch(() => {})
    window.dispatchEvent(new Event('cms-notifications-refresh'))
  }

  const counts = useMemo(() => {
    const urgent = items.filter((n) => n.severity === 'critical' || n.severity === 'warning').length
    const tasks = items.filter((n) =>
      /task|review|returned|automation/i.test(`${n.category ?? ''} ${n.title}`)
    ).length
    const announcements = items.filter((n) =>
      /announcement|policy|maintenance|onboarding/i.test(n.category ?? '')
    ).length
    return { all: items.length, unread: unreadCount, urgent, tasks, announcements }
  }, [items, unreadCount])

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((n) => {
      if (filter === 'unread' && n.isRead) return false
      if (filter === 'urgent' && n.severity !== 'critical' && n.severity !== 'warning') return false
      if (filter === 'tasks' && !/task|review|returned|automation/i.test(`${n.category ?? ''} ${n.title}`)) {
        return false
      }
      if (
        filter === 'announcements' &&
        !/announcement|policy|maintenance|onboarding/i.test(n.category ?? '')
      ) {
        return false
      }
      if (q) {
        const hay = `${n.title} ${n.message} ${n.category ?? ''} ${n.senderEmail ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [items, filter, search])

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#0F0F15] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 text-[#C4B5FD]">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-black text-black ring-2 ring-[#0F0F15]">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Alerts &amp; Inbox
            </h2>
            <p className="text-xs text-slate-400">
              {unreadCount > 0
                ? `${unreadCount} unread alert${unreadCount === 1 ? '' : 's'} waiting for your attention.`
                : 'All caught up — no unread alerts.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Read
            </button>
          )}
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.08]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#0F0F15] p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'All', counts.all],
              ['unread', 'Unread', counts.unread],
              ['urgent', 'Urgent', counts.urgent],
              ['tasks', 'Tasks', counts.tasks],
              ['announcements', 'Announcements', counts.announcements],
            ] as const
          ).map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? 'bg-[#6B2CD9] text-white'
                  : 'bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-white'
              }`}
            >
              <span>{label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                  filter === key ? 'bg-white/20 text-white' : 'bg-white/[0.06] text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search alerts..."
            className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#07060B] pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-[#7C3AED]/60 focus:outline-none"
          />
        </div>
      </div>

      {/* Alert Cards List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0F0F15] p-10 text-center text-xs text-slate-400">
            Loading alerts…
          </div>
        ) : shown.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0F0F15] px-4 py-14 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-slate-600" />
            <p className="mt-3 text-sm font-bold text-white">
              {filter === 'unread' ? 'No unread alerts' : 'No alerts match this view'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Announcements, review feedback, and automated reminders will appear here.
            </p>
          </div>
        ) : (
          shown.map((n) => {
            const sev = getSeverityStyle(n.severity)
            const Icon = sev.Icon
            const targetUrl = n.actionUrl || n.linkUrl || null
            const targetLabel = n.actionLabel || 'Open'
            const categoryLabel = (n.category ?? 'notice').replace(/_/g, ' ')
            const senderLabel =
              n.sourceType === 'automation'
                ? 'Automated Rule'
                : n.senderEmail
                  ? n.senderEmail
                  : 'EsportsTalks System'

            return (
              <article
                key={n.id}
                className={`relative overflow-hidden rounded-2xl border transition ${
                  n.isRead
                    ? 'border-white/[0.07] bg-[#0F0F15]/80 hover:border-white/[0.14]'
                    : 'border-white/[0.14] bg-[#13131B] shadow-[0_6px_24px_-16px_rgba(124,58,237,0.5)] hover:border-[#8B5CF6]/45'
                }`}
              >
                <div className={`absolute inset-y-0 left-0 w-1 ${n.isRead ? 'opacity-35' : ''} ${sev.bar}`} />

                <div className="flex flex-col gap-3 p-4 pl-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${sev.iconWrap}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {!n.isRead && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                            New
                          </span>
                        )}
                        <span
                          className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${sev.badge}`}
                        >
                          {sev.label}
                        </span>
                        <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-slate-400">
                          {categoryLabel}
                        </span>
                      </div>

                      <h3 className="font-display text-[15px] font-bold leading-snug text-white">
                        {n.title}
                      </h3>

                      <p className="whitespace-pre-line text-xs leading-relaxed text-slate-300">
                        {n.message}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-slate-500">
                        <span>From: {senderLabel}</span>
                        {n.createdAt && (
                          <span
                            className="inline-flex items-center gap-1"
                            title={new Date(n.createdAt).toLocaleString()}
                          >
                            <Clock3 className="h-3 w-3" />
                            {formatRelative(n.createdAt)} ·{' '}
                            {new Date(n.createdAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    {targetUrl && (
                      <Link
                        href={targetUrl}
                        onClick={() => !n.isRead && void markRead(n.id)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#6B2CD9] px-3 text-xs font-semibold text-white transition hover:bg-[#7C3AED]"
                      >
                        {targetLabel}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => void markRead(n.id)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 text-[11px] font-semibold text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
                      >
                        <Check className="h-3 w-3" />
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })
        )}
      </div>
    </div>
  )
}
