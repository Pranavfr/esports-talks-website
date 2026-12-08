import Link from 'next/link'
import type { PublicShellData } from '@esportstalks/backend'
import { CommandSearch } from './command-search'
import { Globe } from 'lucide-react'

export function SiteHeader({ shell }: { shell: PublicShellData }) {
  const { settings, navItems, games } = shell
  const headerLinks = navItems.filter((i) => i.location === 'header')

  return (
    <header className="sticky top-0 z-40 border-b border-purple-500/20 bg-[#070312]/90 backdrop-blur-xl">
      {settings.announcementActive && settings.announcementText && (
        <div className="border-b border-purple-500/20 bg-gradient-to-r from-[#4C1D95]/60 via-[#6D28D9]/45 to-[#4C1D95]/60 px-4 py-1.5 text-center text-xs font-medium text-purple-100">
          <Link
            href={settings.announcementUrl ?? '/'}
            className="hover:underline"
          >
            {settings.announcementText}
          </Link>
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src={settings.logoUrl || '/esportstalks-mark.jpg'}
              alt={settings.siteName}
              className="h-9 w-9 rounded-lg border border-purple-400/40 object-cover"
            />
            <span className="font-display text-lg font-black tracking-tight text-white">
              ESPORTS<span className="text-purple-400">TALKS</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-5 lg:flex">
            {headerLinks.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                target={item.openInNewTab ? '_blank' : undefined}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-100/80 transition hover:text-white"
              >
                <span>{item.label}</span>
                {item.badgeText && (
                  <span className="rounded bg-purple-600/40 px-1.5 py-0.5 text-[10px] font-bold text-purple-200">
                    {item.badgeText}
                  </span>
                )}
              </Link>
            ))}
            {!headerLinks.some((l) => l.href === '/orgs') && (
              <Link
                href="/orgs"
                className="text-sm font-semibold text-purple-100/80 transition hover:text-white"
              >
                Orgs
              </Link>
            )}
            {!headerLinks.some((l) => l.href === '/creators') && (
              <Link
                href="/creators"
                className="text-sm font-semibold text-purple-100/80 transition hover:text-white"
              >
                Creators
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <CommandSearch />
          <span className="hidden items-center gap-1.5 rounded-xl border border-purple-500/25 bg-[#120825] px-2.5 py-1.5 text-[11px] font-bold text-purple-200 sm:inline-flex">
            <Globe className="h-3.5 w-3.5 text-purple-400" />
            {settings.defaultRegion === 'IN' ? 'INDIA' : 'GLOBAL'}
          </span>
        </div>
      </div>

      {/* Game Hub Strip */}
      <div className="border-t border-purple-500/10 bg-[#0A0518]/80">
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
          <span className="text-[11px] font-bold uppercase tracking-widest text-purple-400/80">
            Hubs:
          </span>
          {games.map((g) => (
            <Link
              key={g.id}
              href={`/${g.slug}`}
              className="shrink-0 rounded-lg border border-purple-500/20 bg-purple-950/35 px-2.5 py-1 text-xs font-semibold text-purple-100 transition hover:border-purple-400/50 hover:bg-purple-900/50"
            >
              {g.shortName}
            </Link>
          ))}
        </div>
      </div>
    </header>
  )
}
