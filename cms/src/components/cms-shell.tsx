'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Crown,
  Info,
  LayoutDashboard,
  Gamepad2,
  BookOpen,
  Building2,
  Megaphone,
  UserCheck,
  Trophy,
  SlidersHorizontal,
  FileText,
  Newspaper,
  Image as ImageIcon,
  ShieldAlert,
  ShieldCheck,
  History,
  ArrowLeftRight,
  Search,
  ExternalLink,
  LogOut,
  RefreshCw,
  Menu,
  X,
  Sparkles,
  BarChart3,
  CheckSquare,
  KeyRound,
  Clock3,
  UserPlus,
  Bot,
  FileJson2,
} from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { PageGuideBanner } from '@/components/page-guide-banner'
import { ProfileOnboardingModal } from '@/components/profile-onboarding-modal'
import { readApiJson } from '@/lib/api-client'

interface NavItemConfig {
  href: string
  label: string
  icon: typeof LayoutDashboard
  anyOf?: string[]
  superAdminOnly?: boolean
}

const navGroups: { label: string; items: NavItemConfig[] }[] = [
  {
    label: 'Content',
    items: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/activity', label: 'My Activity', icon: Activity },
      { href: '/profile', label: 'My Profile', icon: UserCheck },
      {
        href: '/news',
        label: 'Newsroom',
        icon: Newspaper,
        anyOf: ['manage_articles'],
      },
      {
        href: '/media',
        label: 'Media Library',
        icon: ImageIcon,
        anyOf: ['manage_media'],
      },
      {
        href: '/tournaments',
        label: 'Tournaments',
        icon: Trophy,
        anyOf: ['manage_tournaments', 'manage_player_stats'],
      },
      {
        href: '/ewc',
        label: 'EWC Hub',
        icon: Crown,
        anyOf: ['manage_tournaments'],
      },
      {
        href: '/players',
        label: 'Players',
        icon: UserCheck,
        anyOf: ['manage_players'],
      },
      {
        href: '/orgs',
        label: 'Organizations',
        icon: Building2,
        anyOf: ['manage_orgs', 'manage_teams'],
      },
      {
        href: '/creators',
        label: 'Creators',
        icon: Sparkles,
        anyOf: ['manage_creators'],
      },
      {
        href: '/rankings',
        label: 'Rankings & Streams',
        icon: BarChart3,
        anyOf: ['manage_rankings', 'manage_streams'],
      },
      {
        href: '/codex',
        label: 'Game Codex',
        icon: BookOpen,
        anyOf: ['manage_codex', 'manage_games'],
      },
    ],
  },
  {
    label: 'AI Tools',
    items: [
      {
        href: '/ai-import',
        label: 'AI Import',
        icon: FileJson2,
      },
      {
        href: '/ai-connect',
        label: 'AI Connect',
        icon: Bot,
      },
    ],
  },
  {
    label: 'Audience',
    items: [
      {
        href: '/transfers',
        label: 'Rostermania',
        icon: ArrowLeftRight,
        anyOf: ['manage_players'],
      },
      {
        href: '/predictions',
        label: 'Predictions & Coins',
        icon: Sparkles,
        anyOf: ['manage_predictions'],
      },
      {
        href: '/reviews',
        label: 'Review Queue',
        icon: CheckSquare,
        anyOf: ['review_queue'],
      },
      {
        href: '/applications',
        label: 'Contributor Inbox',
        icon: UserPlus,
        anyOf: ['manage_applications'],
      },
      {
        href: '/ops',
        label: 'Ops Center',
        icon: Activity,
        anyOf: ['manage_users', 'view_team_analytics'],
      },
      {
        href: '/team',
        label: 'Team & Roles',
        icon: ShieldCheck,
        anyOf: ['manage_users'],
      },
      {
        href: '/alerts',
        label: 'Alerts & Rules',
        icon: Megaphone,
        superAdminOnly: true,
      },
    ],
  },
  {
    label: 'Site',
    items: [
      {
        href: '/site',
        label: 'Site & Home',
        icon: SlidersHorizontal,
        anyOf: ['manage_site'],
      },
      {
        href: '/pages',
        label: 'Dynamic Pages',
        icon: FileText,
        anyOf: ['manage_pages', 'manage_site'],
      },
      {
        href: '/games',
        label: 'Games & Tiers',
        icon: Gamepad2,
        anyOf: ['manage_games', 'manage_tiers'],
      },
      {
        href: '/audit',
        label: 'Audit Logs',
        icon: History,
        anyOf: ['view_audit'],
      },
    ],
  },
]

interface GlobalSearchResult {
  id: string
  kind: 'Player' | 'Organization' | 'Tournament' | 'Game' | 'Creator' | 'Article' | 'Codex'
  title: string
  subtitle: string
  href: string
}

interface CmsNotificationItem {
  id: string
  title: string
  message: string
  category: string
  severity: string
  sourceType: string
  senderEmail: string | null
  actionUrl: string | null
  actionLabel: string | null
  isRead: boolean
  createdAt: string
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (diffSec < 60) return 'Just now'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  return `${Math.floor(diffSec / 86400)}d ago`
}

export function CmsShell({
  email,
  role,
  permissions,
  requireApproval = false,
  siteUrl = 'http://localhost:3000',
  children,
}: {
  email: string
  role?: string
  permissions?: string[]
  requireApproval?: boolean
  siteUrl?: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [pendingNav, setPendingNav] = useState<{
    href: string
    from: string
  } | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<GlobalSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchBoxRef = useRef<HTMLDivElement>(null)

  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState<string | null>(null)
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string | null>(null)

  const [passwordModalOpen, setPasswordModalOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null)

  // Notifications state (available to every CMS user)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all')
  const [notifications, setNotifications] = useState<CmsNotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [returnedCount, setReturnedCount] = useState(0)
  const [notifLoading, setNotifLoading] = useState(false)
  const notifBoxRef = useRef<HTMLDivElement>(null)

  const visibleNavGroups = useMemo(() => {
    const permSet = permissions ? new Set(permissions) : null
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (item.superAdminOnly && role !== 'super_admin') return false
          if (permSet && item.anyOf) {
            return item.anyOf.some((p) => permSet.has(p))
          }
          return true
        }),
      }))
      .filter((group) => group.items.length > 0)
  }, [permissions, role])

  useEffect(() => {
    let active = true
    async function loadNotifications() {
      try {
        const res = await fetch('/api/notifications', { cache: 'no-store' })
        const { ok, data } = await readApiJson<{
          notifications?: CmsNotificationItem[]
          unreadCount?: number
          returnedCount?: number
        }>(res)
        if (!active || !ok || !data) return
        setNotifications(data.notifications ?? [])
        setUnreadCount(data.unreadCount ?? 0)
        setReturnedCount(data.returnedCount ?? 0)
      } catch {
        // Ignore silent background polling failure
      }
    }
    void loadNotifications()
    const timer = window.setInterval(() => {
      if (document.hidden) return
      void loadNotifications()
    }, 180_000)
    const onRefreshEvent = () => {
      void loadNotifications()
    }
    window.addEventListener('cms-notifications-refresh', onRefreshEvent)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('cms-notifications-refresh', onRefreshEvent)
    }
  }, [])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        setSearchOpen(true)
      } else if (e.key === 'Escape') {
        setSearchOpen(false)
        setNotifOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false)
      }
      if (
        notifBoxRef.current &&
        !notifBoxRef.current.contains(e.target as Node)
      ) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  useEffect(() => {
    const clean = searchQuery.trim()
    if (clean.length < 2) {
      return
    }
    let cancelled = false
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(clean)}`)
        const { ok, data } = await readApiJson<{
          results?: GlobalSearchResult[]
        }>(res)
        if (!cancelled && ok && data) {
          setSearchResults(data.results ?? [])
          setSearchOpen(true)
        }
      } finally {
        if (!cancelled) setSearching(false)
      }
    }, 180)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [searchQuery])

  const pendingHref = pendingNav?.from === pathname ? pendingNav.href : null

  const initials = email.split('@')[0].slice(0, 2).toUpperCase()

  async function handlePushLive() {
    setSyncing(true)
    setSyncMsg(null)
    try {
      const res = await fetch('/api/revalidate', { method: 'POST' })
      const { ok, data, error } = await readApiJson<{
        triggered?: boolean
        reason?: string
        error?: string
      }>(res, 'Failed to sync cache')
      setSyncMsg(
        ok && data?.triggered
          ? 'Frontend cache refreshed!'
          : ok
            ? `Saved (${data?.reason ?? 'configure FRONTEND_URL'})`
            : (error ?? 'Failed to sync cache')
      )
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : 'Sync request failed')
    } finally {
      setSyncing(false)
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
  }

  async function refreshNotificationsNow() {
    setNotifLoading(true)
    try {
      const res = await fetch('/api/notifications', { cache: 'no-store' })
      const { ok, data } = await readApiJson<{
        notifications?: CmsNotificationItem[]
        unreadCount?: number
        returnedCount?: number
      }>(res)
      if (!ok || !data) return
      setNotifications(data.notifications ?? [])
      setUnreadCount(data.unreadCount ?? 0)
      setReturnedCount(data.returnedCount ?? 0)
    } finally {
      setNotifLoading(false)
    }
  }

  async function markNotificationRead(item: CmsNotificationItem) {
    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
      )
      setUnreadCount((c) => Math.max(0, c - 1))
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [item.id] }),
      }).catch(() => {})
    }
    if (item.actionUrl) {
      setNotifOpen(false)
      router.push(item.actionUrl)
    }
  }

  async function markAllNotificationsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    setUnreadCount(0)
    await fetch('/api/notifications/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAll: true }),
    }).catch(() => {})
  }

  async function handleChangeOwnPassword(e: React.FormEvent) {
    e.preventDefault()
    setPwMsg(null)
    if (newPassword.length < 6) {
      setPwMsg({ ok: false, text: 'New password must be at least 6 characters.' })
      return
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ ok: false, text: 'New passwords do not match.' })
      return
    }
    setPwSaving(true)
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const { ok, error } = await readApiJson<{ error?: string }>(
        res,
        'Failed to update password'
      )
      if (!ok) {
        setPwMsg({ ok: false, text: error ?? 'Failed to update password' })
        return
      }
      setPwMsg({ ok: true, text: 'Password updated cleanly!' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPwMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to update password',
      })
    } finally {
      setPwSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#090710] text-[#F4F1FA]">
      {/* Fixed 248px Ink Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-[248px] flex-col justify-between overflow-hidden border-r border-[#34206B] bg-[#231048] px-3.5 py-4 text-[#FFFFFF] transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 248 160"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-40 w-full"
        >
          <g fill="none" stroke="#34206B" strokeWidth="1.5">
            <path d="M-20 40 C 40 10, 100 70, 160 35 C 200 12, 230 30, 270 15" />
            <path d="M-20 65 C 35 35, 95 95, 165 55 C 205 32, 235 55, 270 38" />
            <path d="M-20 90 C 45 60, 105 120, 175 78 C 215 56, 240 80, 270 62" />
            <path d="M-20 115 C 50 88, 115 142, 185 102 C 220 82, 245 105, 270 88" />
            <path d="M-20 140 C 60 115, 125 162, 195 126 C 228 110, 250 132, 270 115" />
          </g>
        </svg>

        <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-5">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#34206B] px-1.5 pb-4">
            <Link href="/" className="flex items-center gap-3">
              <img
                src="/esportstalks-mark.jpg"
                alt="Esports Talks!"
                className="h-10 w-10 rounded-lg border border-[#6B2CD9] object-cover"
              />
              <div>
                <p className="font-display text-base font-extrabold leading-none tracking-tight text-[#FFFFFF]">
                  Esports Talks!
                </p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#C4B5FD]">
                  CMS Studio
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#34206B] text-[#FFFFFF] lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav
            aria-label="Primary"
            className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto pb-2"
          >
            {visibleNavGroups.map((group) => (
              <div key={group.label}>
                <p className="px-3.5 pb-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#C4B5FD]">
                  {group.label}
                </p>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const active = pendingHref
                      ? pendingHref === item.href
                      : item.href === '/'
                        ? pathname === '/'
                        : pathname.startsWith(item.href)
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        prefetch={false}
                        onClick={() => {
                          if (item.href !== pathname) {
                            setPendingNav({ href: item.href, from: pathname })
                          }
                          setMobileOpen(false)
                        }}
                        className={`flex h-10 items-center gap-3 rounded-lg px-3.5 text-sm font-medium transition ${
                          active
                            ? 'bg-[#6B2CD9] font-semibold text-[#FFFFFF]'
                            : 'text-[#EEE7FB] hover:bg-[#34206B] hover:text-[#FFFFFF]'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-[#FFFFFF]' : 'text-[#C4B5FD]'
                          }`}
                        />
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.href === '/activity' && returnedCount > 0 && (
                          <span className="rounded-full bg-[#D97706] px-1.5 py-0.5 text-[10px] font-black text-white">
                            {returnedCount}
                          </span>
                        )}
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="relative z-10 shrink-0 space-y-2 border-t border-[#34206B] pt-3">
          <a
            href={siteUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-2 rounded-lg border border-[#34206B] bg-[#1A0B38] px-3 py-1.5 text-[11px] font-semibold text-[#C4B5FD] transition hover:bg-[#34206B] hover:text-white sm:hidden"
          >
            <span>View Public Site</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
          {(requireApproval || returnedCount > 0) && (
            <Link
              href={returnedCount > 0 ? '/activity?tab=returned' : '/activity'}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition ${
                returnedCount > 0
                  ? 'border-[#F59E0B]/60 bg-[#422006] text-[#FEF3C7] hover:bg-[#5B2E08]'
                  : 'border-[#F59E0B]/40 bg-[#422006] text-[#FDE68A] hover:bg-[#5B2E08]'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Clock3 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {returnedCount > 0
                    ? `${returnedCount} Task${returnedCount > 1 ? 's' : ''} Returned`
                    : 'Approval Mode Active'}
                </span>
              </span>
              {returnedCount > 0 && (
                <span className="rounded bg-[#D97706] px-1.5 py-0.5 text-[9px] font-black text-white">
                  FIX
                </span>
              )}
            </Link>
          )}
          <div className="rounded-xl border border-[#34206B] bg-[#1A0B38] px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-semibold text-[#FFFFFF]">
                {email}
              </p>
              <button
                type="button"
                onClick={() => {
                  setPwMsg(null)
                  setPasswordModalOpen(true)
                }}
                title="Change my password"
                className="rounded p-1 text-[#C4B5FD] transition hover:bg-[#34206B] hover:text-white"
              >
                <KeyRound className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-[#C4B5FD]">
              {(role ?? 'admin').replace('_', ' ')}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-h-screen flex-col lg:pl-[248px]">
        {/* 64px Dark Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-[#3B315E] bg-[#130F21] px-3 sm:gap-4 sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] text-[#F4F1FA] hover:bg-[#231B3B] sm:h-11 sm:w-11 lg:hidden"
            >
              <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <div ref={searchBoxRef} className="relative min-w-0 w-full max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2] sm:left-3.5" />
              <input
                ref={searchInputRef}
                type="search"
                aria-label="Search CMS"
                value={searchQuery}
                onFocus={() => {
                  if (searchQuery.trim().length >= 2) setSearchOpen(true)
                }}
                onChange={(e) => {
                  const val = e.target.value
                  setSearchQuery(val)
                  if (val.trim().length < 2) {
                    setSearchResults([])
                    setSearching(false)
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchResults[0]) {
                    e.preventDefault()
                    setSearchOpen(false)
                    router.push(searchResults[0].href)
                  }
                }}
                placeholder="Search CMS... (Ctrl+K)"
                className="h-9 w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] pl-9 pr-3 text-xs text-[#F4F1FA] placeholder-[#A79EC2] sm:h-11 sm:pl-10 sm:pr-4 sm:text-sm"
              />

              {searchOpen && searchQuery.trim().length >= 2 && (
                <div className="absolute left-0 right-0 top-12 z-50 max-h-96 overflow-y-auto rounded-xl border border-[#4C4075] bg-[#130F21] p-2 shadow-2xl">
                  {searching ? (
                    <p className="px-3 py-4 text-xs text-[#A79EC2]">
                      Searching across Players, Orgs, Games, Tournaments...
                    </p>
                  ) : searchResults.length === 0 ? (
                    <p className="px-3 py-4 text-xs text-[#A79EC2]">
                      No matches found for &ldquo;{searchQuery.trim()}&rdquo;.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {searchResults.map((res) => (
                        <button
                          key={`${res.kind}-${res.id}`}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false)
                            setSearchQuery('')
                            router.push(res.href)
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-[#1E1734]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#F4F1FA]">
                              {res.title}
                            </p>
                            <p className="truncate text-[11px] text-[#A79EC2]">
                              {res.subtitle}
                            </p>
                          </div>
                          <span className="shrink-0 rounded border border-[#6B2CD9] bg-[#1A142D] px-2 py-0.5 text-[10px] font-bold uppercase text-[#C4B5FD]">
                            {res.kind}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            {syncMsg && (
              <span className="hidden rounded-md bg-[#123828] px-3 py-1.5 text-xs font-semibold text-[#6EE7B7] md:inline-block">
                {syncMsg}
              </span>
            )}

            {/* Global Notifications Bell */}
            <div ref={notifBoxRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !notifOpen
                  setNotifOpen(next)
                  if (next) void refreshNotificationsNow()
                }}
                aria-label="Notifications"
                title="Notifications & Returned Tasks"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] text-[#F4F1FA] transition hover:border-[#6B2CD9] hover:bg-[#231B3B] sm:h-11 sm:w-11"
              >
                <Bell className="h-4 w-4 text-[#C4B5FD]" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#D97706] px-1 py-0.5 text-[10px] font-black leading-none text-white ring-2 ring-[#130F21]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                ) : returnedCount > 0 ? (
                  <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-[#F59E0B] sm:right-2 sm:top-2" />
                ) : null}
              </button>

              {notifOpen && (
                <div className="fixed inset-x-3 top-[68px] z-50 flex max-h-[calc(100dvh-84px)] flex-col overflow-hidden rounded-xl border border-[#4C4075] bg-[#130F21] shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-13 sm:w-[390px] sm:max-h-[75vh]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3B315E] bg-[#1A142D] px-3.5 py-3 sm:px-4">
                    <div>
                      <p className="text-xs font-bold text-[#F4F1FA]">
                        Notifications{' '}
                        {unreadCount > 0 && (
                          <span className="ml-1 rounded bg-[#6B2CD9] px-1.5 py-0.5 text-[10px] text-white">
                            {unreadCount} new
                          </span>
                        )}
                      </p>
                      {returnedCount > 0 && (
                        <p className="mt-0.5 text-[10px] font-semibold text-[#FBBF24]">
                          {returnedCount} returned task
                          {returnedCount > 1 ? 's' : ''} waiting in My Activity
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setNotifFilter((f) => (f === 'all' ? 'unread' : 'all'))
                        }
                        className="rounded-md border border-[#3B315E] bg-[#130F21] px-2 py-1 text-[10px] font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
                      >
                        {notifFilter === 'all' ? 'Unread Only' : 'Show All'}
                      </button>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          title="Mark all as read"
                          className="inline-flex items-center gap-1 rounded-md border border-[#3B315E] bg-[#130F21] px-2 py-1 text-[10px] font-semibold text-[#6EE7B7] hover:border-[#166534]"
                        >
                          <CheckCheck className="h-3 w-3" />
                          Read all
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="min-h-0 flex-1 divide-y divide-[#251E3F] overflow-y-auto sm:max-h-80">
                    {notifLoading && notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-[#A79EC2]">
                        Loading notifications...
                      </p>
                    ) : (
                      (() => {
                        const shown =
                          notifFilter === 'unread'
                            ? notifications.filter((n) => !n.isRead)
                            : notifications
                        if (shown.length === 0) {
                          return (
                            <p className="px-4 py-8 text-center text-xs text-[#A79EC2]">
                              {notifFilter === 'unread'
                                ? 'You are all caught up!'
                                : 'No notifications yet.'}
                            </p>
                          )
                        }
                        return shown.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => void markNotificationRead(n)}
                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-[#1E1734] ${
                              n.isRead ? 'opacity-75' : 'bg-[#19122B]'
                            }`}
                          >
                            <span className="mt-0.5 shrink-0">
                              {n.severity === 'critical' ? (
                                <ShieldAlert className="h-4 w-4 text-[#FCA5A5]" />
                              ) : n.severity === 'warning' ? (
                                <AlertTriangle className="h-4 w-4 text-[#FBBF24]" />
                              ) : n.severity === 'success' ? (
                                <CheckCircle2 className="h-4 w-4 text-[#6EE7B7]" />
                              ) : (
                                <Info className="h-4 w-4 text-[#C4B5FD]" />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase text-[#C4B5FD]">
                                  {n.category.replace(/_/g, ' ')}
                                </span>
                                <span className="text-[10px] text-[#7E749E]">
                                  {formatRelativeTime(n.createdAt)}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs font-bold text-[#F4F1FA]">
                                {n.title}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#A79EC2]">
                                {n.message}
                              </p>
                              {n.actionUrl && (
                                <p className="mt-1 text-[10px] font-bold text-[#C4B5FD]">
                                  {n.actionLabel || 'Open'} →
                                </p>
                              )}
                            </div>
                            {!n.isRead && (
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#FFC93C]" />
                            )}
                          </button>
                        ))
                      })()
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[#3B315E] bg-[#1A142D] px-4 py-2.5 text-[11px] font-semibold">
                    <Link
                      href="/activity"
                      onClick={() => setNotifOpen(false)}
                      className="text-[#C4B5FD] hover:text-white"
                    >
                      Open My Activity →
                    </Link>
                    {role === 'super_admin' && (
                      <Link
                        href="/alerts"
                        onClick={() => setNotifOpen(false)}
                        className="text-[#FDE68A] hover:text-white"
                      >
                        Send Alert / Rules →
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>
            <a
              href={siteUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden h-11 items-center gap-2 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3.5 text-sm font-semibold text-[#F4F1FA] transition hover:bg-[#231B3B] sm:inline-flex"
            >
              <span>View site</span>
              <ExternalLink className="h-4 w-4 text-[#A79EC2]" />
            </a>

            <button
              type="button"
              onClick={handlePushLive}
              disabled={syncing}
              aria-label="Refresh frontend cache"
              title="Push to Frontend"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] text-[#F4F1FA] transition hover:bg-[#231B3B] disabled:opacity-60 sm:h-11 sm:w-11"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#FFC93C] sm:right-2.5 sm:top-2.5 sm:h-2.5 sm:w-2.5" />
            </button>

            <Link
              href="/profile"
              prefetch={false}
              title={`${email}${role ? ` (${role})` : ''} — My Public Profile`}
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border border-[#34206B] bg-[#231048] font-display text-xs font-bold text-white transition hover:border-[#6B2CD9] hover:bg-[#34206B] sm:h-11 sm:w-11 sm:text-sm"
            >
              {profileAvatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={profileAvatarUrl}
                  alt={email}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] text-[#A79EC2] transition hover:bg-[#3A121B] hover:text-[#FCA5A5] sm:h-11 sm:w-11"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-8">
          <div className="mx-auto max-w-[1360px] space-y-4 sm:space-y-6">
            <PageGuideBanner
              key={pathname}
              pathname={pathname}
              requireApproval={requireApproval}
            />
            {children}
          </div>
        </main>
      </div>

      <ProfileOnboardingModal
        email={email}
        pathname={pathname}
        onAvatarLoaded={(url) => setProfileAvatarUrl(url)}
      />

      <ModalDialog
        open={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        title="Account & Password"
        subtitle={`Signed in as ${email}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleChangeOwnPassword} className="space-y-4">
          {pwMsg && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                pwMsg.ok
                  ? 'border-[#166534] bg-[#123828] text-[#6EE7B7]'
                  : 'border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5]'
              }`}
            >
              {pwMsg.text}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C4B5FD]">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C4B5FD]">
              New Password (min 6 chars)
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#C4B5FD]">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(false)}
              className="h-10 rounded-lg border border-[#3B315E] px-4 text-xs font-semibold text-[#A79EC2]"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={pwSaving}
              className="h-10 rounded-lg bg-[#6B2CD9] px-5 text-xs font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}
