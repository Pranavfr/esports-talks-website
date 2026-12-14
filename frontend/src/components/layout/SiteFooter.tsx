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

  return (
    <footer className="mt-16 border-t border-[#E4DCF4] bg-white">
      <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.logoUrl || '/logo.png'}
                alt={settings.siteName || 'EsportsTalks'}
                className="h-9 w-9 rounded-lg object-cover"
              />
              <span className="font-heading text-lg font-extrabold text-[#2A1556]">
                {settings.siteName || 'EsportsTalks'}
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-[#5F5875]">
              {settings.tagline || 'Esports, explained simply. Tournaments, players, teams, and plain-language guides.'}
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#2A1556]">
              Games
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {games.slice(0, 6).map((g) => (
                <li key={g.id}>
                  <Link
                    href={`/${g.slug}`}
                    className="text-[#5F5875] hover:text-[#5B2FA3]"
                  >
                    {g.name}
                  </Link>
                </li>
              ))}
              {games.length === 0 && (
                <li className="text-[#5F5875]">Active games listed soon</li>
              )}
            </ul>
          </div>

          {columns.length > 0 ? (
            columns.slice(0, 2).map((col, idx) => (
              <div key={`${col.title}-${idx}`}>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2A1556]">
                  {col.title}
                </p>
                <ul className="mt-3 space-y-2 text-sm">
                  {col.links.map((link, lIdx) => (
                    <li key={`${link.href}-${lIdx}`}>
                      <Link
                        href={link.href}
                        className="text-[#5F5875] hover:text-[#5B2FA3]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2A1556]">
                  Explore
                </p>
                <ul className="mt-3 space-y-2 text-sm">
                  <li>
                    <Link href="/news" className="text-[#5F5875] hover:text-[#5B2FA3]">
                      News
                    </Link>
                  </li>
                  <li>
                    <Link href="/players" className="text-[#5F5875] hover:text-[#5B2FA3]">
                      Players
                    </Link>
                  </li>
                  <li>
                    <Link href="/orgs" className="text-[#5F5875] hover:text-[#5B2FA3]">
                      Organisations
                    </Link>
                  </li>
                  <li>
                    <Link href="/creators" className="text-[#5F5875] hover:text-[#5B2FA3]">
                      Creators
                    </Link>
                  </li>
                  <li>
                    <Link href="/live" className="text-[#5F5875] hover:text-[#5B2FA3]">
                      Live
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2A1556]">
                  Community
                </p>
                <ul className="mt-3 space-y-2 text-sm">
                  <li>
                    <Link href="/glossary" className="text-[#5F5875] hover:text-[#5B2FA3]">
                      Glossary
                    </Link>
                  </li>
                  <li>
                    <Link href="/pickem" className="text-[#5F5875] hover:text-[#5B2FA3]">
                      Pick&apos;Em
                    </Link>
                  </li>
                  <li>
                    <Link href="/contributors" className="text-[#5F5875] hover:text-[#5B2FA3]">
                      Contributors
                    </Link>
                  </li>
                  <li>
                    <Link href="/contribute" className="text-[#5F5875] hover:text-[#5B2FA3]">
                      Become a Contributor
                    </Link>
                  </li>
                  {footerNav.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        className="text-[#5F5875] hover:text-[#5B2FA3]"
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

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#E4DCF4] pt-6 text-xs text-[#5F5875] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {settings.siteName || 'EsportsTalks'}. All rights reserved.
          </p>
          {settings.socials && settings.socials.length > 0 && (
            <div className="flex flex-wrap items-center gap-4">
              {settings.socials.map((s, idx) => (
                <a
                  key={`${s.platform}-${idx}`}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#5F5875] hover:text-[#5B2FA3]"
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
