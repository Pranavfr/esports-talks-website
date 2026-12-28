import Link from 'next/link'
import type { GameData, NavItemData, SiteSettingsData } from '@esportstalks/backend'

interface SiteFooterProps {
  settings: SiteSettingsData
  navItems: NavItemData[]
  games: GameData[]
}

export function SiteFooter({ settings, navItems, games }: SiteFooterProps) {
  const footerNav = navItems.filter((n) => n.location === 'footer' && n.isVisible)
  const columns = settings.footerColumns ?? []
  const defaultGameSlug =
    games.find((g) => g.slug === 'bgmi')?.slug ?? games[0]?.slug ?? 'bgmi'

  return (
    <footer className="relative z-10 mt-12 border-t border-white/15 bg-[#0B0814]/85 text-white backdrop-blur-xl">
      <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <Link prefetch={false} href="/" className="inline-flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.logoUrl || '/logo.png'}
                alt={settings.siteName || 'EsportsTalks'}
                className="h-9 w-9 rounded-lg border border-white/20 object-cover"
              />
              <span className="font-heading text-lg font-extrabold text-white">
                {settings.siteName || 'EsportsTalks'}
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-white/70">
              {settings.tagline ||
                'Esports, explained simply. Tournaments, live standings, player profiles, and plain-language guides.'}
            </p>
          </div>

          <div>
            <p className="font-mono text-xs font-bold tracking-wider text-[#C4A8FF] uppercase">
              Database &amp; Tools
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link prefetch={false} href="/games" className="text-white/75 transition hover:text-white">
                  All Games
                </Link>
              </li>
              <li>
                <Link prefetch={false} href="/orgs" className="text-white/75 transition hover:text-white">
                  Organisations
                </Link>
              </li>
              <li>
                <Link
                  prefetch={false}
                  href={`/${defaultGameSlug}/teams`}
                  className="text-white/75 transition hover:text-white"
                >
                  Teams &amp; Rosters
                </Link>
              </li>
              <li>
                <Link prefetch={false} href="/players" className="text-white/75 transition hover:text-white">
                  Players (Pro Index)
                </Link>
              </li>
              <li>
                <Link
                  prefetch={false}
                  href={`/${defaultGameSlug}/codex`}
                  className="text-white/75 transition hover:text-white"
                >
                  Game Codex
                </Link>
              </li>
              <li>
                <Link
                  prefetch={false}
                  href={`/${defaultGameSlug}/compare`}
                  className="text-white/75 transition hover:text-white"
                >
                  Compare Pros
                </Link>
              </li>
            </ul>
          </div>

          {columns.length > 0 ? (
            <>
              {columns.map((col, idx) => (
                <div key={`${col.title}-${idx}`}>
                  <p className="font-mono text-xs font-bold tracking-wider text-[#C4A8FF] uppercase">
                    {col.title}
                  </p>
                  <ul className="mt-3 space-y-2 text-sm">
                    {col.links.map((link, lIdx) => (
                      <li key={`${link.href}-${lIdx}`}>
                        <Link
                          prefetch={false}
                          href={link.href}
                          className="text-white/75 transition hover:text-white"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {footerNav.length > 0 && (
                <div>
                  <p className="font-mono text-xs font-bold tracking-wider text-[#C4A8FF] uppercase">
                    More Links
                  </p>
                  <ul className="mt-3 space-y-2 text-sm">
                    {footerNav.map((item) => (
                      <li key={item.id}>
                        <Link
                          prefetch={false}
                          href={item.href}
                          className="text-white/75 transition hover:text-white"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <>
              <div>
                <p className="font-mono text-xs font-bold tracking-wider text-[#C4A8FF] uppercase">
                  Competitive
                </p>
                <ul className="mt-3 space-y-2 text-sm">
                  <li>
                    <Link prefetch={false} href="/live" className="text-white/75 transition hover:text-white">
                      Matchday Live
                    </Link>
                  </li>
                  <li>
                    <Link
                      prefetch={false}
                      href="/tournaments"
                      className="text-white/75 transition hover:text-white"
                    >
                      Tournaments &amp; Brackets
                    </Link>
                  </li>
                  <li>
                    <Link
                      prefetch={false}
                      href="/rankings"
                      className="text-white/75 transition hover:text-white"
                    >
                      Power Index (Teams)
                    </Link>
                  </li>
                  <li>
                    <Link
                      prefetch={false}
                      href={`/${defaultGameSlug}/rankings?type=players`}
                      className="text-white/75 transition hover:text-white"
                    >
                      Top Fraggers (Players)
                    </Link>
                  </li>
                  <li>
                    <Link
                      prefetch={false}
                      href="/transfers"
                      className="text-white/75 transition hover:text-white"
                    >
                      Rostermania Transfers
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/predictions" className="text-white/75 transition hover:text-white">
                      Predictions (Pick&apos;Em)
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="font-mono text-xs font-bold tracking-wider text-[#C4A8FF] uppercase">
                  Editorial &amp; Creators
                </p>
                <ul className="mt-3 space-y-2 text-sm">
                  <li>
                    <Link prefetch={false} href="/news" className="text-white/75 transition hover:text-white">
                      All Stories &amp; News
                    </Link>
                  </li>
                  <li>
                    <Link
                      prefetch={false}
                      href="/news?category=Tactics"
                      className="text-white/75 transition hover:text-white"
                    >
                      Tactical Breakdowns
                    </Link>
                  </li>
                  <li>
                    <Link
                      prefetch={false}
                      href="/news?category=Rostermania"
                      className="text-white/75 transition hover:text-white"
                    >
                      Rostermania Reports
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/creators" className="text-white/75 transition hover:text-white">
                      Gaming Creators
                    </Link>
                  </li>
                  <li>
                    <Link
                      prefetch={false}
                      href="/creators?category=streamer"
                      className="text-white/75 transition hover:text-white"
                    >
                      Streamers Directory
                    </Link>
                  </li>
                  <li>
                    <Link
                      prefetch={false}
                      href="/creators?category=caster"
                      className="text-white/75 transition hover:text-white"
                    >
                      Casters &amp; Analysts
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="font-mono text-xs font-bold tracking-wider text-[#C4A8FF] uppercase">
                  Wiki &amp; Community
                </p>
                <ul className="mt-3 space-y-2 text-sm">
                  <li>
                    <Link prefetch={false} href="/glossary" className="text-white/75 transition hover:text-white">
                      Esports Glossary
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href={`/${defaultGameSlug}`} className="text-white/75 transition hover:text-white">
                      Game Hub Portal
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/contributors" className="text-white/75 transition hover:text-white">
                      Contributors
                    </Link>
                  </li>
                  <li>
                    <Link
                      prefetch={false}
                      href="/submit"
                      className="text-white/75 transition hover:text-white"
                    >
                      Submit Missing Data
                    </Link>
                  </li>
                  <li>
                    <Link
                      prefetch={false}
                      href="/contribute"
                      className="font-semibold text-[#C4A8FF] transition hover:text-white"
                    >
                      Become a Contributor →
                    </Link>
                  </li>
                  {footerNav.map((item) => (
                    <li key={item.id}>
                      <Link
                        prefetch={false}
                        href={item.href}
                        className="text-white/75 transition hover:text-white"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/60 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p>
              © {new Date().getFullYear()} {settings.siteName || 'EsportsTalks'}. All rights reserved.
            </p>
            <span aria-hidden="true" className="hidden text-white/25 sm:inline">·</span>
            <Link prefetch={false} href="/about" className="text-white/70 transition hover:text-white">
              About Us
            </Link>
            <Link prefetch={false} href="/contact" className="text-white/70 transition hover:text-white">
              Contact &amp; Sponsorships
            </Link>
            <Link prefetch={false} href="/privacy" className="text-white/70 transition hover:text-white">
              Privacy &amp; Data Policy
            </Link>
          </div>
          {settings.socials && settings.socials.length > 0 && (
            <div className="flex flex-wrap items-center gap-4">
              {settings.socials.map((s, idx) => (
                <a
                  key={`${s.platform}-${idx}`}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-white/75 transition hover:text-white"
                >
                  {s.label || s.platform}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  )
}
