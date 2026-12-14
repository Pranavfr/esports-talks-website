import Link from 'next/link'
import type { PublicShellData } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'

export function SiteFooter({ shell }: { shell: PublicShellData }) {
  const { settings, games, navItems } = shell
  const footerCols = settings.footerColumns ?? []
  const footerNav = navItems.filter((n) => {
    if (n.location !== 'footer') return false
    const lbl = n.label.toLowerCase().trim()
    return lbl !== 'rostermania' && lbl !== 'roster mania'
  })
  const defaultGameSlug = games[0]?.slug ?? 'bgmi'

  return (
    <footer className="border-t border-[#232B3D] bg-[#0B0E14]">
      <div className="mx-auto max-w-[1280px] px-6 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Media
                src={settings.logoUrl}
                alt={settings.siteName}
                slug="esportstalks"
                fallbackText="ET"
                variant="logo"
                className="h-8 w-8"
                sizes="32px"
              />
              <span className="font-display text-lg font-bold text-[#E8ECF4]">
                {settings.siteName}
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-[#9AA6BF]">
              {settings.tagline ||
                'India-first, global-ready esports news, live points tables, power rankings, and wiki.'}
            </p>
          </div>

          {/* Configured Footer Columns OR Default Sitemap */}
          {footerCols.length > 0 ? (
            footerCols.slice(0, 3).map((col) => (
              <div key={col.title} className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9AA6BF]">
                  {col.title}
                </h3>
                <ul className="space-y-2 text-sm">
                  {col.links.map((lnk) => (
                    <li key={`${col.title}-${lnk.href}`}>
                      <Link
                        href={lnk.href}
                        className="inline-flex min-h-[32px] items-center text-[#E8ECF4] transition hover:text-[var(--game-accent,#C6F135)]"
                      >
                        {lnk.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <>
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9AA6BF]">
                  Directories
                </h3>
                <ul className="space-y-1 text-sm">
                  {[
                    { label: 'Newsroom', href: '/news' },
                    { label: 'Tournaments', href: '/tournaments' },
                    { label: 'Power Rankings', href: '/rankings' },
                    { label: 'Organizations', href: '/orgs' },
                    { label: 'Pro Players', href: '/players' },
                    { label: 'Creators & Talent', href: '/creators' },
                    { label: 'Game Codex', href: '/codex' },
                    { label: 'Transfers Wire', href: '/transfers' },
                    { label: 'Live Streams', href: '/live' },
                    { label: "Pick'Em", href: '/pickem' },
                  ].map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="inline-flex min-h-[36px] items-center text-[#E8ECF4] transition hover:text-[var(--game-accent,#C6F135)]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9AA6BF]">
                  Game Hubs
                </h3>
                <ul className="space-y-1 text-sm">
                  {games.slice(0, 6).map((g) => (
                    <li key={g.id}>
                      <Link
                        href={`/${g.slug}`}
                        className="inline-flex min-h-[36px] items-center text-[#E8ECF4] transition hover:text-[var(--game-accent,#C6F135)]"
                      >
                        {g.name}
                      </Link>
                    </li>
                  ))}
                  {games.length === 0 && (
                    <li>
                      <Link
                        href={`/${defaultGameSlug}`}
                        className="inline-flex min-h-[36px] items-center text-[#E8ECF4]"
                      >
                        Game Hub
                      </Link>
                    </li>
                  )}
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9AA6BF]">
                  Community
                </h3>
                <ul className="space-y-1 text-sm">
                  <li>
                    <Link
                      href="/contribute"
                      className="inline-flex min-h-[36px] items-center text-[#E8ECF4] transition hover:text-[var(--game-accent,#C6F135)]"
                    >
                      Contribute / Pitch
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/contributors"
                      className="inline-flex min-h-[36px] items-center text-[#E8ECF4] transition hover:text-[var(--game-accent,#C6F135)]"
                    >
                      Contributors Leaderboard
                    </Link>
                  </li>
                  {footerNav.map((n) => (
                    <li key={n.id}>
                      <Link
                        href={n.href}
                        className="inline-flex min-h-[36px] items-center text-[#E8ECF4] transition hover:text-[var(--game-accent,#C6F135)]"
                      >
                        {n.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#232B3D] pt-6 text-xs text-[#9AA6BF]">
          <p>
            © {new Date().getFullYear()} {settings.siteName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/sitemap.xml" className="hover:text-[#E8ECF4]">
              Sitemap
            </Link>
            <Link href="/contribute" className="hover:text-[#E8ECF4]">
              Editorial Guidelines
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
