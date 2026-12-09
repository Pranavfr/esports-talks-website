'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  LayoutDashboard,
  Gamepad2,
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
} from 'lucide-react'

const navGroups = [
  {
    label: 'Content',
    items: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/news', label: 'Newsroom', icon: Newspaper },
      { href: '/media', label: 'Media Library', icon: ImageIcon },
      { href: '/tournaments', label: 'Tournaments', icon: Trophy },
      { href: '/players', label: 'Players', icon: UserCheck },
      { href: '/orgs', label: 'Organizations', icon: Building2 },
      { href: '/creators', label: 'Creators', icon: Sparkles },
      { href: '/rankings', label: 'Rankings & Streams', icon: BarChart3 },
    ],
  },
  {
    label: 'Audience',
    items: [
      { href: '/transfers', label: 'Rostermania', icon: ArrowLeftRight },
      { href: '/reviews', label: 'Review Queue', icon: CheckSquare },
      { href: '/team', label: 'Team & Roles', icon: ShieldCheck },
    ],
  },
  {
    label: 'Site',
    items: [
      { href: '/site', label: 'Site & Home', icon: SlidersHorizontal },
      { href: '/pages', label: 'Dynamic Pages', icon: FileText },
      { href: '/games', label: 'Games & Tiers', icon: Gamepad2 },
      { href: '/audit', label: 'Audit Logs', icon: History },
    ],
  },
]

export function CmsShell({
  email,
  role,
  siteUrl = 'http://localhost:3000',
  children,
}: {
  email: string
  role?: string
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
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState<string | null>(null)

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
            {navGroups.map((group) => (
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

        <div className="relative z-10 shrink-0 border-t border-[#34206B] pt-3">
          <div className="rounded-xl border border-[#34206B] bg-[#1A0B38] px-3.5 py-2.5">
            <p className="truncate text-xs font-semibold text-[#FFFFFF]">
              {email}
            </p>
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

            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2]" />
              <input
                type="search"
                aria-label="Search CMS"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    router.push(
                      `/news?q=${encodeURIComponent(searchQuery.trim())}`
                    )
                  }
                }}
                placeholder="Search articles, tournaments, players..."
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] pl-10 pr-4 text-sm text-[#F4F1FA] placeholder-[#A79EC2]"
              />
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

            <div
              title={`${email}${role ? ` (${role})` : ''}`}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#34206B] bg-[#231048] font-display text-sm font-bold text-white"
            >
              {initials}
            </div>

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
          <div className="mx-auto max-w-[1360px] space-y-6">{children}</div>
        </main>
      </div>
    </div>
  )
}
