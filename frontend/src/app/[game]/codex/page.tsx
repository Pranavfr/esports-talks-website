import type { Metadata } from 'next'
import Link from 'next/link'
import { BookOpen, Search } from 'lucide-react'
import { cachedCodexByGame, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'

export const revalidate = 300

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

      {/* HERO */}
      <header className="rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
          Encyclopedia &amp; Meta Guide
        </p>
        <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {gameName} Codex
        </h1>
        <p className="mt-1.5 text-sm text-white/75">
          Every weapon, map, agent, and mechanic explained in plain language.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:items-start">
        {/* Left: search + category list */}
        <aside className="space-y-4 rounded-3xl border border-white/15 bg-[#0B0814]/70 p-4 text-white backdrop-blur-xl">
          <form method="GET" action={`/${gameSlug}/codex`} className="relative">
            {category && <input type="hidden" name="category" value={category} />}
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/45"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ''}
              placeholder="Search Codex…"
              aria-label="Search Codex entries"
              className="h-11 w-full rounded-xl border border-white/15 bg-[#120926]/85 pr-3 pl-9 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
            />
          </form>

          <nav aria-label="Codex categories">
            <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:pb-0">
              <li className="shrink-0">
                <Link
                  href={buildHref({})}
                  className={`flex min-h-[40px] items-center justify-between gap-2 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition ${
                    !category
                      ? 'bg-[#5B2FA3] text-white'
                      : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span>All categories</span>
                  <span className="font-mono text-[11px] opacity-75">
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
                      className={`flex min-h-[40px] items-center justify-between gap-2 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition ${
                        active
                          ? 'bg-[#5B2FA3] text-white'
                          : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="font-mono text-[11px] opacity-75">
                        {cat.entryCount}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        </aside>

        {/* Right: detail panel + entry grid */}
        <div className="space-y-6">
          {filteredEntries.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 p-10 text-center text-white backdrop-blur-xl">
              <BookOpen className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
              <h2 className="mt-3 font-heading text-lg font-bold text-white">
                No Codex entries in this category
              </h2>
              <p className="mt-1 text-sm text-white/65">
                Try another category or clear your search.
              </p>
              <Link
                href={`/${gameSlug}/codex`}
                className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
              >
                All Codex entries
              </Link>
            </div>
          ) : (
            <>
              {selectedEntry && (
                <section
                  aria-label={selectedEntry.name}
                  className="rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white shadow-xl backdrop-blur-xl sm:p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#120926] p-1.5">
                      <Media
                        src={selectedEntry.imageUrl}
                        alt={selectedEntry.name}
                        fallbackText={selectedEntry.name}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-contain"
                        rounded="none"
                      />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-heading text-2xl font-extrabold text-white">
                        {selectedEntry.name}
                      </h2>
                      {(selectedEntry.subCategory || selectedEntry.rarityOrTier) && (
                        <p className="mt-0.5 font-mono text-xs font-bold text-[#C4A8FF] uppercase">
                          {[selectedEntry.subCategory, selectedEntry.rarityOrTier]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {selectedEntry.summary && (
                    <p className="mt-4 text-sm leading-relaxed text-white/80 sm:text-base">
                      {selectedEntry.summary}
                    </p>
                  )}

                  {selectedEntry.attributes &&
                    Object.keys(selectedEntry.attributes).length > 0 && (
                      <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
                        {Object.entries(selectedEntry.attributes).map(([k, v]) => {
                          const num = typeof v === 'number' ? v : null
                          return (
                            <div
                              key={k}
                              className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-sm"
                            >
                              <div className="flex justify-between gap-2">
                                <dt className="font-medium capitalize text-white/65">
                                  {k.replace(/_/g, ' ')}
                                </dt>
                                <dd className="font-bold tabular-nums text-white">
                                  {String(v)}
                                </dd>
                              </div>
                              {num !== null && num >= 0 && num <= 100 && (
                                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                                  <div
                                    className="h-full rounded-full bg-[#8E5CF6]"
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
                      className={`flex items-center gap-3 rounded-2xl border p-4 text-white backdrop-blur-xl transition ${
                        isSelected
                          ? 'border-[#8E5CF6] bg-[#5B2FA3]/30'
                          : 'border-white/12 bg-[#0B0814]/65 hover:border-[#8E5CF6]/60 hover:bg-[#120926]/80'
                      }`}
                    >
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#120926] p-1">
                        <Media
                          src={entry.imageUrl}
                          alt={entry.name}
                          fallbackText={entry.name}
                          className="h-full w-full"
                          imgClassName="h-full w-full object-contain"
                          rounded="none"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-heading text-sm font-bold text-white">
                          {entry.name}
                        </p>
                        {firstStat && (
                          <p className="truncate font-mono text-[11px] text-white/60">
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
