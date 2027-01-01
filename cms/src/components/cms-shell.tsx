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
  ChevronRight,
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
  PanelLeftClose,
  PanelLeftOpen,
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
  const [collapsed, setCollapsed] = useState(false)
  const [pendingNav, setPendingNav] = useState<{
    href: string
    from: string
  } | null>(null)

  useEffect(() => {
    try {
      if (localStorage.getItem('et_cms_sidebar_collapsed') === '1') {
        setCollapsed(true)
      }
    } catch {
      /* ignore */
    }
  }, [])

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('et_cms_sidebar_collapsed', next ? '1' : '0')
      } catch {
        /* ignore */
      }
      return next
    })
  }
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

  const activeBreadcrumb = useMemo(() => {
    for (const group of visibleNavGroups) {
      for (const item of group.items) {
        const match =
          item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
        if (match) return { group: group.label, label: item.label }
      }
    }
    return { group: 'Studio', label: 'Workspace' }
  }, [visibleNavGroups, pathname])

  return (
    <div className="min-h-screen bg-[#08070D] text-[#F4F1FA]">
      {/* Fixed Enterprise Sidebar (Collapsible on Desktop) */}
      <aside
        style={{ backgroundColor: '#0A0A0F' }}
        className={`fixed inset-y-0 left-0 z-40 flex h-screen flex-col justify-between overflow-hidden border-r border-[#24242F] bg-[#0A0A0F] py-4 text-[#FFFFFF] transition-all duration-200 lg:translate-x-0 ${
          collapsed ? 'w-[248px] px-3.5 lg:w-[72px] lg:px-2.5' : 'w-[248px] px-3.5'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#6B2CD9]/[0.09] to-transparent"
        />

        <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-4">
          {/* Brand Header */}
          <div
            className={`flex shrink-0 items-center gap-2 border-b border-[#24242F] pb-3.5 ${
              collapsed ? 'justify-between px-1.5 lg:justify-center lg:px-0' : 'justify-between px-1.5'
            }`}
          >
            <Link
              href="/"
              title="EsportsTalks Studio"
              className="flex items-center gap-2.5 overflow-hidden"
            >
              <img
                src="/esportstalks-mark.jpg"
                alt="Esports Talks!"
                className="h-8 w-8 shrink-0 rounded-lg border border-white/15 object-cover shadow-sm"
              />
              <div className={collapsed ? 'lg:hidden' : ''}>
                <div className="flex items-center gap-1.5">
                  <p className="font-display text-[14px] font-bold leading-none tracking-tight text-white">
                    EsportsTalks
                  </p>
                  <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                </div>
                <p className="mt-1 font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Admin Console
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={toggleCollapsed}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`hidden h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.03] text-slate-400 transition hover:bg-white/[0.08] hover:text-white lg:inline-flex ${
                collapsed ? 'lg:hidden' : ''
              }`}
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="mx-auto hidden h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-slate-400 transition hover:bg-white/[0.08] hover:text-white lg:inline-flex"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}

          <nav
            aria-label="Primary"
            className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto pb-2"
          >
            {visibleNavGroups.map((group, gIdx) => (
              <div
                key={group.label}
                className={gIdx > 0 ? 'border-t border-[#1D1D27] pt-3.5' : ''}
              >
                <p
                  className={`px-2.5 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 ${
                    collapsed ? 'lg:hidden' : ''
                  }`}
                >
                  {group.label}
                </p>
                <div className="space-y-0.5">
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
                        title={collapsed ? item.label : undefined}
                        onClick={() => {
                          if (item.href !== pathname) {
                            setPendingNav({ href: item.href, from: pathname })
                          }
                          setMobileOpen(false)
                        }}
                        className={`group relative flex h-9 items-center rounded-lg text-[13px] font-medium transition ${
                          collapsed ? 'gap-2.5 px-2.5 lg:justify-center lg:px-0' : 'gap-2.5 px-2.5'
                        } ${
                          active
                            ? 'bg-[#181822] font-semibold text-white ring-1 ring-[#2E2E3D]'
                            : 'text-slate-400 hover:bg-[#14141D] hover:text-slate-100'
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r-full bg-[#A78BFA] shadow-[0_0_10px_rgba(167,139,250,0.8)]"
                          />
                        )}
                        <Icon
                          className={`h-4 w-4 shrink-0 transition ${
                            active
                              ? 'text-[#C4B5FD]'
                              : 'text-slate-500 group-hover:text-slate-200'
                          }`}
                        />
                        <span
                          className={`flex-1 truncate ${collapsed ? 'lg:hidden' : ''}`}
                        >
                          {item.label}
                        </span>
                        {item.href === '/activity' && returnedCount > 0 && (
                          <span
                            className={`rounded-full bg-amber-500 px-1.5 py-0.5 text-[9.5px] font-black text-black ${
                              collapsed ? 'lg:absolute lg:-right-0.5 lg:-top-0.5 lg:px-1' : ''
                            }`}
                          >
                            {returnedCount}
                          </span>
                        )}
                        {item.href === '/profile' && unreadCount > 0 && (
                          <span
                            className={`rounded-full bg-[#7C3AED] px-1.5 py-0.5 text-[9.5px] font-bold text-white ${
                              collapsed ? 'lg:absolute lg:right-1 lg:top-1 lg:h-2 lg:w-2 lg:p-0 lg:text-[0px]' : ''
                            }`}
                          >
                            {unreadCount > 9 ? '9+' : unreadCount}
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

        {/* Footer Account Card */}
        <div className="relative z-10 shrink-0 space-y-2 border-t border-[#24242F] pt-3">
          {(requireApproval || returnedCount > 0) && (
            <Link
              href={returnedCount > 0 ? '/activity?tab=returned' : '/activity'}
              onClick={() => setMobileOpen(false)}
              title={
                returnedCount > 0
                  ? `${returnedCount} task(s) returned`
                  : 'Approval Mode Active'
              }
              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                collapsed ? 'lg:justify-center lg:px-0' : ''
              } ${
                returnedCount > 0
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                  : 'border-amber-500/20 bg-amber-500/[0.07] text-amber-300 hover:bg-amber-500/15'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Clock3 className="h-3.5 w-3.5 shrink-0" />
                <span className={collapsed ? 'lg:hidden' : ''}>
                  {returnedCount > 0
                    ? `${returnedCount} Returned`
                    : 'Approval Mode'}
                </span>
              </span>
              {returnedCount > 0 && (
                <span
                  className={`rounded bg-amber-500 px-1.5 py-0.5 text-[9px] font-black text-black ${
                    collapsed ? 'lg:hidden' : ''
                  }`}
                >
                  FIX
                </span>
              )}
            </Link>
          )}

          <div
            className={`rounded-xl border border-[#24242F] bg-[#12121A] p-2 ${
              collapsed ? 'lg:flex lg:justify-center' : ''
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Link
                href="/profile"
                prefetch={false}
                title={`${email} — My Profile`}
                className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-white/[0.06] font-display text-[11px] font-bold text-white"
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
              <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
                <p className="truncate text-[11.5px] font-semibold text-white">
                  {email}
                </p>
                <p className="truncate font-mono text-[9.5px] font-medium uppercase tracking-wider text-slate-500">
                  {(role ?? 'admin').replace(/_/g, ' ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPwMsg(null)
                  setPasswordModalOpen(true)
                }}
                title="Change my password"
                className={`rounded-md p-1.5 text-slate-500 transition hover:bg-white/[0.08] hover:text-white ${
                  collapsed ? 'lg:hidden' : ''
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-[248px]'
        }`}
      >
        {/* 60px Enterprise Top Bar */}
        <header
          style={{ backgroundColor: 'rgba(10, 10, 15, 0.94)' }}
          className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-[#24242F] bg-[#0A0A0F]/95 px-3 backdrop-blur-md sm:gap-4 sm:px-7"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#F4F1FA] hover:bg-white/[0.08] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Breadcrumb Context */}
            <div className="hidden shrink-0 items-center gap-1.5 text-xs xl:flex">
              <span className="font-mono text-[10.5px] font-medium uppercase tracking-wider text-slate-500">
                {activeBreadcrumb.group}
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
              <span className="font-semibold text-white">
                {activeBreadcrumb.label}
              </span>
            </div>

            <div ref={searchBoxRef} className="relative min-w-0 w-full max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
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
                placeholder="Search players, orgs, tournaments..."
                className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#06060A] pl-9 pr-14 text-xs text-[#F4F1FA] placeholder-slate-500 transition focus:border-[#7C3AED]/60 focus:outline-none"
              />
              <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-white/[0.09] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-slate-500 sm:inline-block">
                Ctrl K
              </kbd>

              {searchOpen && searchQuery.trim().length >= 2 && (
                <div className="absolute left-0 right-0 top-12 z-50 max-h-96 overflow-y-auto rounded-xl border border-white/10 bg-[#0F0F15] p-2 shadow-2xl">
                  {searching ? (
                    <p className="px-3 py-4 text-xs text-slate-400">
                      Searching across Players, Orgs, Games, Tournaments...
                    </p>
                  ) : searchResults.length === 0 ? (
                    <p className="px-3 py-4 text-xs text-slate-400">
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
                          className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-white/[0.06]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#F4F1FA]">
                              {res.title}
                            </p>
                            <p className="truncate text-[11px] text-slate-400">
                              {res.subtitle}
                            </p>
                          </div>
                          <span className="shrink-0 rounded border border-[#7C3AED]/40 bg-[#7C3AED]/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#C4B5FD]">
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

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {syncMsg && (
              <span className="hidden rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 md:inline-block">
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
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#F4F1FA] transition hover:border-white/20 hover:bg-white/[0.08] sm:h-10 sm:w-10"
              >
                <Bell className="h-4 w-4 text-slate-300" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#D97706] px-1 py-0.5 text-[10px] font-black leading-none text-white ring-2 ring-[#0B0B10]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                ) : returnedCount > 0 ? (
                  <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-[#F59E0B] sm:right-2 sm:top-2" />
                ) : null}
              </button>

              {notifOpen && (
                <div className="fixed inset-x-3 top-[68px] z-50 flex max-h-[calc(100dvh-84px)] flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0F0F15] shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[390px] sm:max-h-[75vh]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#14141C] px-3.5 py-3 sm:px-4">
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
                        <p className="mt-0.5 text-[10px] font-semibold text-amber-300">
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
                        className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white"
                      >
                        {notifFilter === 'all' ? 'Unread Only' : 'Show All'}
                      </button>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          title="Mark all as read"
                          className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
                        >
                          <CheckCheck className="h-3 w-3" />
                          Read all
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="min-h-0 flex-1 divide-y divide-white/[0.06] overflow-y-auto sm:max-h-80">
                    {notifLoading && notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-slate-400">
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
                            <p className="px-4 py-8 text-center text-xs text-slate-400">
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
                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-white/[0.05] ${
                              n.isRead ? 'opacity-70' : 'bg-white/[0.03]'
                            }`}
                          >
                            <span className="mt-0.5 shrink-0">
                              {n.severity === 'critical' ? (
                                <ShieldAlert className="h-4 w-4 text-rose-400" />
                              ) : n.severity === 'warning' ? (
                                <AlertTriangle className="h-4 w-4 text-amber-400" />
                              ) : n.severity === 'success' ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                              ) : (
                                <Info className="h-4 w-4 text-[#A78BFA]" />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[10px] font-bold uppercase text-slate-400">
                                  {n.category.replace(/_/g, ' ')}
                                </span>
                                <span className="text-[10px] text-slate-500">
                                  {formatRelativeTime(n.createdAt)}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs font-bold text-[#F4F1FA]">
                                {n.title}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-400">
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

                  <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] bg-[#14141C] px-4 py-2.5 text-[11px] font-semibold">
                    <Link
                      href="/activity"
                      onClick={() => setNotifOpen(false)}
                      className="text-slate-300 hover:text-white"
                    >
                      Open My Activity →
                    </Link>
                    {role === 'super_admin' && (
                      <Link
                        href="/alerts"
                        onClick={() => setNotifOpen(false)}
                        className="text-amber-300 hover:text-white"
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
              className="hidden h-10 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3.5 text-xs font-semibold text-[#F4F1FA] transition hover:bg-white/[0.08] sm:inline-flex"
            >
              <span>View site</span>
              <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            </a>

            <button
              type="button"
              onClick={handlePushLive}
              disabled={syncing}
              aria-label="Refresh frontend cache"
              title="Push to Frontend"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#F4F1FA] transition hover:bg-white/[0.08] disabled:opacity-60 sm:h-10 sm:w-10"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#FFC93C] sm:right-2 sm:top-2" />
            </button>

            <Link
              href="/profile"
              prefetch={false}
              title={`${email}${role ? ` (${role})` : ''} — My Public Profile`}
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-white/[0.06] font-display text-xs font-bold text-white transition hover:border-[#8B5CF6]/60 sm:h-10 sm:w-10 sm:text-sm"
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
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 sm:h-10 sm:w-10"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-7">
          <div className="mx-auto max-w-[1400px] space-y-5">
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
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              }`}
            >
              {pwMsg.text}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="h-10 w-full rounded-lg border border-white/15 bg-[#07060B] px-3 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              New Password (min 6 chars)
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              className="h-10 w-full rounded-lg border border-white/15 bg-[#07060B] px-3 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
              className="h-10 w-full rounded-lg border border-white/15 bg-[#07060B] px-3 text-sm text-[#F4F1FA]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(false)}
              className="h-10 rounded-lg border border-white/10 px-4 text-xs font-semibold text-slate-300 hover:bg-white/[0.06]"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={pwSaving}
              className="h-10 rounded-lg bg-[#6B2CD9] px-5 text-xs font-semibold text-white hover:bg-[#7C3AED] disabled:opacity-60"
            >
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}
