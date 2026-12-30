'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bell, CheckCheck, ExternalLink, RefreshCw } from 'lucide-react'

interface NotificationItem {
  id: string
  title: string
  message: string
  severity?: string | null
  linkUrl?: string | null
  isRead: boolean
  createdAt?: string | null
}

export function MyNotificationsInbox() {
  const [items, setItems] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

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
      body: JSON.stringify({ notificationId: id }),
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

  const shown = filter === 'unread' ? items.filter((n) => !n.isRead) : items

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#6B2CD9]/60 bg-[#6B2CD9]/25 text-[#C4B5FD]">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-extrabold text-[#F4F1FA] sm:text-2xl">
              My Notifications &amp; Alerts
            </h1>
            <p className="text-xs text-[#A79EC2]">
              {unreadCount > 0 ? `${unreadCount} unread notification(s)` : 'All caught up!'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter((f) => (f === 'all' ? 'unread' : 'all'))}
            className="rounded-lg border border-[#3B315E] bg-[#1A142D] px-3 py-1.5 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
          >
            {filter === 'all' ? 'Unread Only' : 'Show All'}
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#34D399]/40 bg-[#123828] px-3 py-1.5 text-xs font-semibold text-[#6EE7B7] hover:bg-[#165038]"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Read
            </button>
          )}
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3 py-1.5 text-xs font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#3B315E] bg-[#130F21]">
        {loading ? (
          <p className="px-4 py-10 text-center text-xs text-[#A79EC2]">Loading notifications…</p>
        ) : shown.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <Bell className="mx-auto h-8 w-8 text-[#4C4075]" />
            <p className="mt-2 text-sm font-semibold text-[#F4F1FA]">
              {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            </p>
            <p className="mt-1 text-xs text-[#A79EC2]">
              Announcements, review updates, and returned tasks from EsportsTalks Leads will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#251E3F]">
            {shown.map((n) => (
              <div
                key={n.id}
                onClick={() => !n.isRead && void markRead(n.id)}
                className={`flex flex-wrap items-start justify-between gap-3 p-4 transition ${
                  n.isRead ? 'bg-transparent' : 'cursor-pointer bg-[#6B2CD9]/10 hover:bg-[#6B2CD9]/18'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />}
                    <p className="text-sm font-bold text-[#F4F1FA]">{n.title}</p>
                    {n.severity && (
                      <span className="rounded bg-[#2C2449] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#C4B5FD]">
                        {n.severity}
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-[#C4B5FD]/85">{n.message}</p>
                  {n.createdAt && (
                    <p className="font-mono text-[10px] text-[#8E84AE]">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  )}
                </div>

                {n.linkUrl && (
                  <Link
                    href={n.linkUrl}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#3B315E] bg-[#1A142D] px-2.5 py-1.5 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
