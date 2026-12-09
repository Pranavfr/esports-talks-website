import Link from 'next/link'
import type { PublicShellData } from '@esportstalks/backend'
import { CommandSearch } from './command-search'
import { ChevronDown, Gamepad2, Globe, Radio } from 'lucide-react'

export function SiteHeader({ shell }: { shell: PublicShellData }) {
  const { settings, navItems, games } = shell
  const gameSlugs = new Set(games.map((g) => `/${g.slug}`))

  // Filter out individual game hub links from primary nav; they live under the Games dropdown
  const headerLinks = navItems.filter(
    (i) => i.location === 'header' && !gameSlugs.has(i.href)
  )

  const coreLinks = [
    { href: '/news', label: 'News' },
    { href: '/players', label: 'Players' },
    { href: '/orgs', label: 'Orgs' },
    { href: '/creators', label: 'Creators' },
    { href: '/live', label: 'Live' },
  ]

  const seenHrefs = new Set<string>()
  const seenLabels = new Set<string>()
  const mergedLinks: {
    key: string
    href: string
    label: string
    badgeText: string | null
    openInNewTab: boolean
  }[] = []

  for (const item of headerLinks) {
    const normLabel = item.label.trim().toLowerCase()
    if (seenHrefs.has(item.href) || seenLabels.has(normLabel)) continue
    seenHrefs.add(item.href)
    seenLabels.add(normLabel)
    mergedLinks.push({
      key: item.id,
      href: item.href,
      label: item.label,
      badgeText: item.badgeText,
      openInNewTab: item.openInNewTab,
    })
  }

  for (const item of coreLinks) {
    const normLabel = item.label.trim().toLowerCase()
    if (seenHrefs.has(item.href) || seenLabels.has(normLabel)) continue
    seenHrefs.add(item.href)
    seenLabels.add(normLabel)
    mergedLinks.push({
      key: item.href,
      href: item.href,
      label: item.label,
      badgeText: null,
      openInNewTab: false,
    })
  }

  // Keep top bar compact (4 links + Games dropdown) and group any extras under "More"
  const primaryLinks = mergedLinks.slice(0, 4)
  const extraLinks = mergedLinks.slice(4)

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
        <div className="flex min-w-0 items-center gap-5">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <img
              src={settings.logoUrl || '/esportstalks-mark.jpg'}
              alt={settings.siteName}
              className="h-9 w-9 rounded-lg border border-purple-400/40 object-cover shadow-sm shadow-purple-950/60"
            />
            <span className="font-display text-lg font-black tracking-tight text-white">
              ESPORTS<span className="text-purple-400">TALKS</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {games.length > 0 && (
              <div className="group relative">
                <button
                  type="button"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-semibold text-purple-100/85 transition hover:bg-purple-950/50 hover:text-white"
                >
                  <Gamepad2 className="h-3.5 w-3.5 text-purple-400" />
                  <span>Games</span>
                  <ChevronDown className="h-3.5 w-3.5 text-purple-300" />
                </button>
                <div className="invisible absolute left-0 top-full z-50 mt-1 min-w-[210px] rounded-xl border border-purple-500/25 bg-[#0D061B] p-1.5 opacity-0 shadow-xl transition group-hover:visible group-hover:opacity-100">
                  {games.map((g) => (
                    <Link
                      key={g.id}
                      href={`/${g.slug}`}
                      className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-xs font-semibold text-purple-100/85 hover:bg-purple-950/60 hover:text-white"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {g.logoUrl ? (
                          <img
                            src={g.logoUrl}
                            alt={g.shortName}
                            className="h-6 w-6 shrink-0 rounded-md border border-purple-500/30 bg-black/40 object-cover"
                          />
                        ) : (
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border bg-purple-950/70 font-mono text-[9px] font-bold text-white"
                            style={{ borderColor: g.accentColor }}
                          >
                            {g.shortName.slice(0, 3)}
                          </span>
                        )}
                        <span className="truncate">{g.name}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-purple-300/80">
                        {g.shortName}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {primaryLinks.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                target={item.openInNewTab ? '_blank' : undefined}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-semibold text-purple-100/80 transition hover:bg-purple-950/50 hover:text-white"
              >
                {item.href === '/live' && (
                  <Radio className="h-3.5 w-3.5 text-red-400" />
                )}
                <span>{item.label}</span>
                {item.badgeText && (
                  <span className="rounded bg-purple-600/40 px-1.5 py-0.5 text-[10px] font-bold text-purple-200">
                    {item.badgeText}
                  </span>
                )}
              </Link>
            ))}

            {extraLinks.length > 0 && (
              <div className="group relative">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-purple-100/80 transition hover:bg-purple-950/50 hover:text-white"
                >
                  <span>More</span>
                  <ChevronDown className="h-3.5 w-3.5 text-purple-300" />
                </button>
                <div className="invisible absolute left-0 top-full z-50 mt-1 min-w-[160px] rounded-xl border border-purple-500/25 bg-[#0D061B] p-1.5 opacity-0 shadow-xl transition group-hover:visible group-hover:opacity-100">
                  {extraLinks.map((item) => (
                    <Link
                      key={item.key}
                      href={item.href}
                      target={item.openInNewTab ? '_blank' : undefined}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-purple-100/85 hover:bg-purple-950/60 hover:text-white"
                    >
                      <span>{item.label}</span>
                      {item.badgeText && (
                        <span className="rounded bg-purple-600/40 px-1.5 py-0.5 text-[10px] font-bold text-purple-200">
                          {item.badgeText}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <CommandSearch />
          <span className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl border border-purple-500/25 bg-[#120825] px-2.5 py-1.5 text-[11px] font-bold text-purple-200 sm:inline-flex">
            <Globe className="h-3.5 w-3.5 text-purple-400" />
            {settings.defaultRegion === 'IN' ? 'INDIA' : 'GLOBAL'}
          </span>
        </div>
      </div>

      {/* Mobile Nav Row */}
      <div className="border-t border-purple-500/10 bg-[#080414] lg:hidden">
        <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2 sm:px-6">
          {mergedLinks.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              target={item.openInNewTab ? '_blank' : undefined}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-purple-100/85 hover:bg-purple-950/50 hover:text-white"
            >
              {item.href === '/live' && (
                <Radio className="h-3 w-3 text-red-400" />
              )}
              <span>{item.label}</span>
            </Link>
          ))}
          {games.map((g) => (
            <Link
              key={g.id}
              href={`/${g.slug}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-purple-500/20 bg-purple-950/35 px-2.5 py-1 text-xs font-semibold text-purple-100"
            >
              {g.logoUrl ? (
                <img
                  src={g.logoUrl}
                  alt={g.shortName}
                  className="h-4 w-4 shrink-0 rounded object-cover"
                />
              ) : (
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: g.accentColor }}
                />
              )}
              <span>{g.shortName}</span>
            </Link>
          ))}
        </div>
      </div>
    </header>
  )
}
