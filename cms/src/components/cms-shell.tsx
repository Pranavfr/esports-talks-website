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
  LogOut,
  RefreshCw,
} from 'lucide-react'

const nav = [
  { href: '/', label: 'Command Dashboard', icon: LayoutDashboard },
  { href: '/games', label: 'Games & Tiers', icon: Gamepad2 },
  { href: '/orgs', label: 'Organizations & Teams', icon: Building2 },
  { href: '/players', label: 'Players & Career Lab', icon: UserCheck },
  { href: '/tournaments', label: 'Tournaments & Match Desk', icon: Trophy },
  { href: '/transfers', label: 'Rostermania Wire', icon: ArrowLeftRight },
  { href: '/news', label: 'Newsroom', icon: Newspaper },
  { href: '/pages', label: 'Dynamic Pages', icon: FileText },
  { href: '/site', label: 'Site & Home Builder', icon: SlidersHorizontal },
  { href: '/media', label: 'Media Library', icon: ImageIcon },
  { href: '/team', label: 'Team & Roles (RBAC)', icon: ShieldCheck },
  { href: '/audit', label: 'Audit Logs', icon: History },
]

export function CmsShell({
  email,
  role,
  children,
}: {
  email: string
  role?: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState<string | null>(null)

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
    <div className="flex min-h-screen bg-[#07040E] text-white">
      <aside className="flex w-68 shrink-0 flex-col justify-between border-r border-purple-500/20 bg-[#0D061A] p-4">
        <div className="space-y-5">
          <div className="flex items-center gap-2.5 px-2">
            <img
              src="/esportstalks-mark.jpg"
              alt="EsportsTalks CMS"
              className="h-9 w-9 rounded-lg border border-purple-400/40 object-cover"
            />
            <div>
              <p className="text-sm font-black tracking-tight text-white">
                ESPORTSTALKS
              </p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-purple-400">
                CMS Admin v2.0
              </p>
            </div>
          </div>

          <nav className="space-y-1">
            {nav.map((item) => {
              const Icon = item.icon
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? 'border border-purple-400/30 bg-purple-600/30 text-white'
                      : 'text-purple-200/75 hover:bg-purple-950/50 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 text-purple-300" />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-purple-500/15 pt-4">
          <button
            type="button"
            onClick={handlePushLive}
            disabled={syncing}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-purple-500 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
            />
            <span>Push to Frontend</span>
          </button>
          {syncMsg && (
            <p className="text-center text-[11px] text-purple-300">{syncMsg}</p>
          )}
          <div className="flex items-center justify-between gap-2 px-1 pt-1 text-[11px] text-purple-300/75">
            <div className="min-w-0">
              <p className="truncate font-semibold text-white">{email}</p>
              {role && (
                <p className="text-[10px] uppercase tracking-wider text-purple-400">
                  {role.replace('_', ' ')}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="inline-flex shrink-0 items-center gap-1 text-rose-300 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6 sm:p-8">{children}</main>
    </div>
  )
}
