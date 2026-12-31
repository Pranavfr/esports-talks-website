import Link from 'next/link'
import { ArrowUpRight, Globe, Mail } from 'lucide-react'
import type { GameData, NavItemData, SiteSettingsData } from '@esportstalks/backend'

function SocialIcon({ platform, label }: { platform: string; label?: string | null }) {
  const key = `${platform} ${label ?? ''}`.toLowerCase()
  if (key.includes('discord')) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-[#5865F2]" aria-hidden="true">
        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
      </svg>
    )
  }
  if (key.includes('instagram') || key.includes('ig')) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="et-ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F58529" />
            <stop offset="50%" stopColor="#DD2A7B" />
            <stop offset="100%" stopColor="#8134AF" />
          </linearGradient>
        </defs>
        <path
          fill="url(#et-ig-grad)"
          d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"
        />
      </svg>
    )
  }
  if (key.includes('youtube') || key.includes('yt')) {
    return (
      <svg viewBox="0 0 28 20" className="h-3.5 w-5 shrink-0" aria-hidden="true">
        <rect width="28" height="20" rx="5" fill="#FF0033" />
        <path d="M11 6l8 4-8 4V6z" fill="#FFFFFF" />
      </svg>
    )
  }
  if (key.includes('x') || key.includes('twitter')) {
    return (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 fill-white" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    )
  }
  if (key.includes('partner') || key.includes('sponsor') || key.includes('mail') || key.includes('contact')) {
    return <Mail className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
  }
  return <Globe className="h-3.5 w-3.5 shrink-0 text-[#A1A1AA]" aria-hidden="true" />
}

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

  const flagshipSlugs = ['bgmi', 'valorant', 'cs2', 'lol', 'dota2', 'pubgm', 'free-fire', 'mlbb']
  const quickGames = flagshipSlugs
    .map((slug) => games.find((g) => g.slug === slug))
    .filter((g): g is GameData => Boolean(g))

  return (
    <footer className="relative z-10 overflow-hidden border-t border-white/[0.08] bg-[#08080C] text-white">
      <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8">
        {/* Top Row: Brand Anchor + Quick Games Strip */}
        <div className="flex flex-col gap-6 border-b border-white/[0.07] pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-md space-y-3">
            <Link prefetch={false} href="/" className="inline-flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.logoUrl || '/logo.png'}
                alt={settings.siteName || 'EsportsTalks'}
                className="h-9 w-9 rounded-lg border border-white/15 object-cover"
              />
              <span className="font-heading text-xl font-black tracking-tight text-white uppercase">
                {settings.siteName || 'EsportsTalks'}
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-[#9CA3AF]">
              {settings.tagline && !settings.tagline.toLowerCase().includes('india')
                ? settings.tagline
                : "The world's esports future deserves a home."}
            </p>
          </div>

          {quickGames.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {quickGames.map((g) => (
                <Link
                  key={g.id}
                  prefetch={false}
                  href={`/${g.slug}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#111115] px-2.5 text-[11px] font-semibold text-[#D4D4D8] transition hover:border-white/25 hover:text-white"
                >
                  {g.logoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={g.logoUrl} alt="" className="h-3.5 w-3.5 rounded-xs object-contain" />
                  )}
                  <span>{g.shortName || g.name}</span>
                </Link>
              ))}
              <Link
                prefetch={false}
                href="/games"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.05] px-2.5 text-[11px] font-bold text-white transition hover:bg-white/10"
              >
                All {games.length}
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          )}
        </div>

        {/* Middle Row: Crisp Matte Link Matrix */}
        <div className="grid grid-cols-2 gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-[#71717A] uppercase">
              Database &amp; Tools
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link prefetch={false} href="/games" className="text-[#A1A1AA] transition hover:text-white">
                  All Games
                </Link>
              </li>
              <li>
                <Link prefetch={false} href="/orgs" className="text-[#A1A1AA] transition hover:text-white">
                  Organizations
                </Link>
              </li>
              <li>
                <Link prefetch={false} href={`/${defaultGameSlug}/teams`} className="text-[#A1A1AA] transition hover:text-white">
                  Teams &amp; Rosters
                </Link>
              </li>
              <li>
                <Link prefetch={false} href="/players" className="text-[#A1A1AA] transition hover:text-white">
                  Players Index
                </Link>
              </li>
              <li>
                <Link prefetch={false} href="/bgmi/maps" className="text-[#A1A1AA] transition hover:text-white">
                  8K Map Studio
                </Link>
              </li>
              <li>
                <Link prefetch={false} href="/codex" className="text-[#A1A1AA] transition hover:text-white">
                  Game Codex
                </Link>
              </li>
            </ul>
          </div>

          {columns.length > 0 ? (
            <>
              {columns.map((col, idx) => (
                <div key={`${col.title}-${idx}`}>
                  <p className="text-[10px] font-bold tracking-[0.2em] text-[#71717A] uppercase">
                    {col.title}
                  </p>
                  <ul className="mt-4 space-y-2.5 text-sm">
                    {col.links.map((link, lIdx) => (
                      <li key={`${link.href}-${lIdx}`}>
                        <Link prefetch={false} href={link.href} className="text-[#A1A1AA] transition hover:text-white">
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {footerNav.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold tracking-[0.2em] text-[#71717A] uppercase">
                    More Links
                  </p>
                  <ul className="mt-4 space-y-2.5 text-sm">
                    {footerNav.map((item) => (
                      <li key={item.id}>
                        <Link prefetch={false} href={item.href} className="text-[#A1A1AA] transition hover:text-white">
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
                <p className="text-[10px] font-bold tracking-[0.2em] text-[#71717A] uppercase">
                  Competitive
                </p>
                <ul className="mt-4 space-y-2.5 text-sm">
                  <li>
                    <Link prefetch={false} href="/live" className="text-[#A1A1AA] transition hover:text-white">
                      Matchday Live
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/tournaments" className="text-[#A1A1AA] transition hover:text-white">
                      Tournaments &amp; Brackets
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/ewc" className="text-[#A1A1AA] transition hover:text-white">
                      Esports World Cup
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/rankings" className="text-[#A1A1AA] transition hover:text-white">
                      Power Rankings
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/transfers" className="text-[#A1A1AA] transition hover:text-white">
                      Rostermania Wire
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/predictions" className="text-[#A1A1AA] transition hover:text-white">
                      Predictions
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-[10px] font-bold tracking-[0.2em] text-[#71717A] uppercase">
                  Editorial &amp; Creators
                </p>
                <ul className="mt-4 space-y-2.5 text-sm">
                  <li>
                    <Link prefetch={false} href="/news" className="text-[#A1A1AA] transition hover:text-white">
                      Latest Newsroom
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/creators" className="text-[#A1A1AA] transition hover:text-white">
                      Creators Directory
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/creators?category=streamer" className="text-[#A1A1AA] transition hover:text-white">
                      Streamers
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/creators?category=caster" className="text-[#A1A1AA] transition hover:text-white">
                      Casters &amp; Analysts
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/compare" className="text-[#A1A1AA] transition hover:text-white">
                      Compare Pros
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-[10px] font-bold tracking-[0.2em] text-[#71717A] uppercase">
                  Community
                </p>
                <ul className="mt-4 space-y-2.5 text-sm">
                  <li>
                    <Link prefetch={false} href="/contributors" className="text-[#A1A1AA] transition hover:text-white">
                      Contributors
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/glossary" className="text-[#A1A1AA] transition hover:text-white">
                      Esports Glossary
                    </Link>
                  </li>
                  <li>
                    <Link prefetch={false} href="/submit" className="text-[#A1A1AA] transition hover:text-white">
                      Submit Missing Data
                    </Link>
                  </li>
                  <li>
                    <Link
                      prefetch={false}
                      href="/contribute"
                      className="inline-flex items-center gap-1 font-semibold text-white transition hover:text-amber-300"
                    >
                      Become a Contributor
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                  {footerNav.map((item) => (
                    <li key={item.id}>
                      <Link prefetch={false} href={item.href} className="text-[#A1A1AA] transition hover:text-white">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>

        {/* Bottom Legal & Detailed Social Bar */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/[0.07] pt-6 text-xs text-[#71717A] lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p>© {new Date().getFullYear()} {settings.siteName || 'EsportsTalks'}. All rights reserved.</p>
            <Link prefetch={false} href="/about" className="transition hover:text-white">About</Link>
            <Link prefetch={false} href="/contact" className="transition hover:text-white">Contact</Link>
            <Link prefetch={false} href="/privacy" className="transition hover:text-white">Privacy</Link>
          </div>

          {settings.socials && settings.socials.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {settings.socials.map((s, idx) => (
                <a
                  key={`${s.platform}-${idx}`}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.09] bg-[#111115] px-3 text-xs font-semibold text-[#E4E4E7] transition hover:border-white/25 hover:bg-[#18181F] hover:text-white"
                >
                  <SocialIcon platform={s.platform} label={s.label} />
                  <span>{s.label || s.platform}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  )
}
