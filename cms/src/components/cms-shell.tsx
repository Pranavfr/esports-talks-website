'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  LayoutDashboard,
  Gamepad2,
  BookOpen,
  Building2,
  UserCheck,
  Trophy,
  SlidersHorizontal,
  FileText,
  Newspaper,
  Image as ImageIcon,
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
} from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { PageGuideBanner } from '@/components/page-guide-banner'

interface NavItemConfig {
  href: string
  label: string
  icon: typeof LayoutDashboard
  anyOf?: string[]
}

const navGroups: { label: string; items: NavItemConfig[] }[] = [
  {
    label: 'Content',
    items: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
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
    label: 'Audience',
    items: [
      {
        href: '/transfers',
        label: 'Rostermania',
        icon: ArrowLeftRight,
        anyOf: ['manage_players'],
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
        href: '/team',
        label: 'Team & Roles',
        icon: ShieldCheck,
        anyOf: ['manage_users'],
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

  const [passwordModalOpen, setPasswordModalOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const visibleNavGroups = useMemo(() => {
    if (!permissions) return navGroups
    const permSet = new Set(permissions)
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) => !item.anyOf || item.anyOf.some((p) => permSet.has(p))
        ),
      }))
      .filter((group) => group.items.length > 0)
  }, [permissions])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        setSearchOpen(true)
      } else if (e.key === 'Escape') {
        setSearchOpen(false)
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
        if (!res.ok) return
        const data = (await res.json()) as { results?: GlobalSearchResult[] }
        if (!cancelled) {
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
      const data = (await res.json()) as { triggered?: boolean; reason?: string }
      setSyncMsg(
        data.triggered
          ? 'Frontend cache refreshed!'
          : `Saved (${data.reason ?? 'configure FRONTEND_URL'})`
      )
    } finally {
      setSyncing(false)
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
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
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setPwMsg({ ok: false, text: data.error ?? 'Failed to update password' })
        return
      }
      setPwMsg({ ok: true, text: 'Password updated cleanly!' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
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
                        prefetch={true}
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
                        <span className="truncate">{item.label}</span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="relative z-10 shrink-0 space-y-2 border-t border-[#34206B] pt-3">
          {requireApproval && (
            <div className="flex items-center gap-2 rounded-lg border border-[#F59E0B]/40 bg-[#422006] px-3 py-1.5 text-[11px] font-semibold text-[#FDE68A]">
              <Clock3 className="h-3.5 w-3.5 shrink-0" />
              <span>Approval Mode Active</span>
            </div>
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
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#3B315E] bg-[#130F21] px-4 sm:px-8">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] text-[#F4F1FA] hover:bg-[#231B3B] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div ref={searchBoxRef} className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2]" />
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
                placeholder="Search players, orgs, games, tournaments... (Ctrl+K)"
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] pl-10 pr-4 text-sm text-[#F4F1FA] placeholder-[#A79EC2]"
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

          <div className="flex items-center gap-3">
            {syncMsg && (
              <span className="hidden rounded-md bg-[#123828] px-3 py-1.5 text-xs font-semibold text-[#6EE7B7] md:inline-block">
                {syncMsg}
              </span>
            )}
            <a
              href={siteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3.5 text-sm font-semibold text-[#F4F1FA] transition hover:bg-[#231B3B]"
            >
              <span className="hidden sm:inline">View site</span>
              <ExternalLink className="h-4 w-4 text-[#A79EC2]" />
            </a>

            <button
              type="button"
              onClick={handlePushLive}
              disabled={syncing}
              aria-label="Refresh frontend cache"
              title="Push to Frontend"
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] text-[#F4F1FA] transition hover:bg-[#231B3B] disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-[#FFC93C]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setPwMsg(null)
                setPasswordModalOpen(true)
              }}
              title={`${email}${role ? ` (${role})` : ''} — Click to change password`}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#34206B] bg-[#231048] font-display text-sm font-bold text-white transition hover:bg-[#34206B]"
            >
              {initials}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] text-[#A79EC2] transition hover:bg-[#3A121B] hover:text-[#FCA5A5]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">
          <div className="mx-auto max-w-[1360px] space-y-6">
            <PageGuideBanner
              key={pathname}
              pathname={pathname}
              requireApproval={requireApproval}
            />
            {children}
          </div>
        </main>
      </div>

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
