import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedCodexByGame, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { HowItWorks } from '@/components/ui/HowItWorks'
import { Media } from '@/components/ui/Media'
import { EmptyState } from '@/components/ui/EmptyState'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: `${game.toUpperCase()} Codex`,
    description: `Plain-language guide to weapons, maps, and mechanics in ${game.toUpperCase()}.`,
  }
}

export default async function GameCodexPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ category?: string; entry?: string; q?: string }>
}) {
  const { game: gameSlug } = await params
  const { category, entry: entrySlug, q } = await searchParams
  const [codex, shell] = await Promise.all([
    cachedCodexByGame(gameSlug, category),
    cachedShellData(),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()
  const query = (q ?? '').trim().toLowerCase()

  const filteredEntries = codex.entries.filter((e) => {
    if (!query) return true
    return (
      e.name.toLowerCase().includes(query) ||
      (e.summary ?? '').toLowerCase().includes(query)
    )
  })

  const selectedEntry =
    (entrySlug && filteredEntries.find((e) => e.slug === entrySlug)) ||
    filteredEntries[0] ||
    null

  const buildHref = (opts: { cat?: string; entry?: string }) => {
    const p = new URLSearchParams()
    if (opts.cat) p.set('category', opts.cat)
    if (opts.entry) p.set('entry', opts.entry)
    if (q) p.set('q', q)
    const qs = p.toString()
    return qs ? `/${gameSlug}/codex?${qs}` : `/${gameSlug}/codex`
  }

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 py-8 sm:px-6">
      <PageBackdrop src="/Modern Purple Esports Broadcast Backdrop.png" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Codex' },
          ]}
        />
      </div>

      <header>
        <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
          {gameName} Codex
        </h1>
      </header>

      <HowItWorks title="Plain-language guide">
        The Codex explains every weapon, map and agent in plain language.
      </HowItWorks>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
        {/* Left: search + category list */}
        <aside className="et-card space-y-4 p-4">
          <form method="GET" action={`/${gameSlug}/codex`}>
            {category && <input type="hidden" name="category" value={category} />}
            <input
              type="search"
              name="q"
              defaultValue={q ?? ''}
              placeholder="Search Codex…"
              aria-label="Search Codex entries"
              className="h-11 w-full rounded-xl border border-[#E4DCF4] bg-[#F6F3FC] px-3 text-sm text-[#1E1633]"
            />
          </form>

          <nav aria-label="Codex categories">
            <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:pb-0">
              <li className="shrink-0">
                <Link
                  href={buildHref({})}
                  className={`flex min-h-[44px] items-center justify-between gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-semibold ${
                    !category
                      ? 'bg-[#EDE6FA] text-[#5B2FA3]'
                      : 'text-[#2A1556] hover:bg-[#F6F3FC]'
                  }`}
                >
                  <span>All categories</span>
                  <span className="text-xs text-[#5F5875]">
                    {codex.entries.length}
                  </span>
                </Link>
              </li>
              {codex.categories.map((cat) => {
                const active = category === cat.slug
                return (
                  <li key={cat.id} className="shrink-0">
                    <Link
                      href={buildHref({ cat: cat.slug })}
                      className={`flex min-h-[44px] items-center justify-between gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-semibold ${
                        active
                          ? 'bg-[#EDE6FA] text-[#5B2FA3]'
                          : 'text-[#2A1556] hover:bg-[#F6F3FC]'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="text-xs text-[#5F5875]">
                        {cat.entryCount}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        </aside>

        {/* Right: entry grid + detail panel */}
        <div className="space-y-6">
          {filteredEntries.length === 0 ? (
            <EmptyState
              title="No Codex entries in this category"
              description="Try another category or clear your search."
              actionLabel="All Codex entries"
              actionHref={`/${gameSlug}/codex`}
            />
          ) : (
            <>
              {selectedEntry && (
                <section
                  aria-label={selectedEntry.name}
                  className="et-card p-6"
                >
                  <div className="flex items-start gap-4">
                    <Media
                      src={selectedEntry.imageUrl}
                      alt={selectedEntry.name}
                      fallbackText={selectedEntry.name}
                      className="h-16 w-16 shrink-0 border border-[#E4DCF4]"
                      rounded="xl"
                    />
                    <div>
                      <h2 className="text-2xl font-extrabold text-[#2A1556]">
                        {selectedEntry.name}
                      </h2>
                      {(selectedEntry.subCategory || selectedEntry.rarityOrTier) && (
                        <p className="text-sm font-medium text-[#5B2FA3]">
                          {[selectedEntry.subCategory, selectedEntry.rarityOrTier]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {selectedEntry.summary && (
                    <p className="mt-4 leading-relaxed text-[#1E1633]">
                      {selectedEntry.summary}
                    </p>
                  )}

                  {selectedEntry.attributes &&
                    Object.keys(selectedEntry.attributes).length > 0 && (
                      <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-[#E4DCF4] pt-4 sm:grid-cols-2">
                        {Object.entries(selectedEntry.attributes).map(([k, v]) => {
                          const num = typeof v === 'number' ? v : null
                          return (
                            <div
                              key={k}
                              className="rounded-xl bg-[#F6F3FC] p-3 text-sm"
                            >
                              <div className="flex justify-between gap-2">
                                <dt className="font-semibold capitalize text-[#5F5875]">
                                  {k.replace(/_/g, ' ')}
                                </dt>
                                <dd className="font-bold text-[#2A1556]">
                                  {String(v)}
                                </dd>
                              </div>
                              {num !== null && num >= 0 && num <= 100 && (
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E4DCF4]">
                                  <div
                                    className="h-full rounded-full bg-[#5B2FA3]"
                                    style={{ width: `${num}%` }}
                                  />
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </dl>
                    )}
                </section>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredEntries.map((entry) => {
                  const isSelected = selectedEntry?.id === entry.id
                  const firstStat = entry.attributes
                    ? Object.entries(entry.attributes)[0]
                    : null
                  return (
                    <Link
                      key={entry.id}
                      href={buildHref({ cat: category, entry: entry.slug })}
                      className={`et-card flex items-center gap-3 p-4 transition ${
                        isSelected
                          ? 'border-[#5B2FA3] bg-[#F3EDFC]'
                          : 'hover:border-[#5B2FA3]'
                      }`}
                    >
                      <Media
                        src={entry.imageUrl}
                        alt={entry.name}
                        fallbackText={entry.name}
                        className="h-11 w-11 shrink-0"
                        rounded="lg"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#2A1556]">
                          {entry.name}
                        </p>
                        {firstStat && (
                          <p className="truncate text-xs text-[#5F5875]">
                            {firstStat[0]}: {String(firstStat[1])}
                          </p>
                        )}
                      </div>
                    </Link>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
