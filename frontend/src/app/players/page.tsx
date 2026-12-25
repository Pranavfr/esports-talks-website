import type { Metadata } from 'next'
import Link from 'next/link'
import { Search, Users } from 'lucide-react'
import { cachedPlayersList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { Pagination } from '@/components/ui/Pagination'
import { paginate } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Players',
  description: 'Directory of esports players across all supported games.',
}

export default async function GlobalPlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; game?: string; page?: string }>
}) {
  const { q, game, page } = await searchParams
  const [players, shell] = await Promise.all([
    cachedPlayersList(game || undefined),
    cachedShellData(),
  ])

  const query = (q ?? '').trim().toLowerCase()
  const filtered = players.filter((p) => {
    if (!query) return true
    return (
      p.ign.toLowerCase().includes(query) ||
      (p.realName ?? '').toLowerCase().includes(query) ||
      (p.teamName ?? '').toLowerCase().includes(query)
    )
  })

  const { items, currentPage, totalPages } = paginate(filtered, page)

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Purple Esports Gamer Silhouette.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Players' }]} />
      </div>

      {/* HERO & FILTERS */}
      <header className="mb-6 rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Global Pro Index
            </p>
            <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Players
            </h1>
            <p className="mt-1 text-sm text-white/75">
              Search pro players, rosters, career stats, and sensitivity settings across all titles.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-white/90">
            <Users className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            <span className="tabular-nums">{filtered.length}</span>
            <span>{filtered.length === 1 ? 'Player' : 'Players'}</span>
          </div>
        </div>

        <form
          method="GET"
          action="/players"
          className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-12"
        >
          <div className="relative sm:col-span-6">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ''}
              placeholder="Search by IGN, real name, or team…"
              aria-label="Search players"
              className="h-11 w-full rounded-xl border border-white/15 bg-[#120926]/85 pr-4 pl-10 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
            />
          </div>
          <select
            name="game"
            defaultValue={game ?? ''}
            aria-label="Filter by game"
            className="h-11 w-full rounded-xl border border-white/15 bg-[#120926]/85 px-3.5 text-sm text-white focus:border-[#8E5CF6] focus:outline-none sm:col-span-4"
          >
            <option value="">All games</option>
            {shell.games.map((g) => (
              <option key={g.id} value={g.slug}>
                {g.shortName || g.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-[#5B2FA3] px-5 text-sm font-bold text-white transition hover:bg-[#6E3BC2] sm:col-span-2"
          >
            Search
          </button>
        </form>
      </header>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 p-10 text-center text-white backdrop-blur-xl">
          <Users className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-white">
            No players found
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Try another name or clear your game filter.
          </p>
          <Link
            href="/players"
            className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Clear filters
          </Link>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 sm:hidden">
            {items.map((p) => (
              <Link
                key={p.id}
                href={playerProfileHref(p.gameSlug, p.slug)}
                className="flex items-center gap-3.5 rounded-2xl border border-white/12 bg-[#0B0814]/70 p-3.5 text-white backdrop-blur-xl transition hover:border-[#8E5CF6]/60"
              >
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#120926]">
                  <Media
                    src={p.photoUrl}
                    alt={p.ign}
                    fallbackText={p.ign}
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover object-top"
                    rounded="none"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-heading text-base font-bold text-white">
                      {p.ign}
                    </p>
                    <span className="shrink-0 rounded bg-[#5B2FA3]/40 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                      {p.gameSlug}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-white/65">
                    {p.teamName ?? 'Free Agent'}
                    {p.nationality ? ` · ${p.nationality}` : ''}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/70 text-white backdrop-blur-xl sm:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Player</th>
                  <th className="px-5 py-3.5">Game</th>
                  <th className="px-5 py-3.5">Team</th>
                  <th className="px-5 py-3.5">Country</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {items.map((p) => (
                  <tr key={p.id} className="transition hover:bg-white/[0.04]">
                    <td className="px-5 py-3.5">
                      <Link
                        href={playerProfileHref(p.gameSlug, p.slug)}
                        className="flex items-center gap-3 font-heading font-bold text-white hover:text-[#C4A8FF]"
                      >
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#120926]">
                          <Media
                            src={p.photoUrl}
                            alt={p.ign}
                            fallbackText={p.ign}
                            className="h-full w-full"
                            imgClassName="h-full w-full object-cover object-top"
                            rounded="none"
                          />
                        </div>
                        <span>{p.ign}</span>
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#C4A8FF] uppercase">
                      {p.gameSlug}
                    </td>
                    <td className="px-5 py-3.5 text-white/80">
                      {p.teamName ?? 'Free Agent'}
                    </td>
                    <td className="px-5 py-3.5 text-white/60">{p.nationality}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              basePath="/players"
              searchParams={{ q, game }}
            />
          </div>
        </>
      )}
    </div>
  )
}
