import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedPlayersList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { EmptyState } from '@/components/ui/EmptyState'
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

      <header className="mb-6">
        <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
          Players
        </h1>
        <p className="mt-1.5 text-sm text-white/80">
          Search pro players, rosters, career stats, and sensitivity settings.
        </p>
      </header>

      <form method="GET" action="/players" className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <input
          type="search"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search by IGN, real name, or team…"
          aria-label="Search players"
          className="h-11 w-full min-w-[200px] flex-1 rounded-xl border border-[#E4DCF4] bg-white px-4 text-sm text-[#1E1633] placeholder:text-[#5F5875]"
        />
        <select
          name="game"
          defaultValue={game ?? ''}
          aria-label="Filter by game"
          className="h-11 w-full rounded-xl border border-[#E4DCF4] bg-white px-4 text-sm text-[#1E1633] sm:w-auto"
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
          className="h-11 w-full rounded-xl bg-[#5B2FA3] px-5 text-sm font-semibold text-white hover:bg-[#3B1D6E] sm:w-auto"
        >
          Search
        </button>
      </form>

      {items.length === 0 ? (
        <EmptyState
          title="No players found"
          description="Try another name or clear your game filter."
          actionLabel="Clear filters"
          actionHref="/players"
        />
      ) : (
        <>
          <div className="et-card overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
                <tr>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Game</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3">Country</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DCF4]">
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F6F3FC]/60">
                    <td className="px-4 py-3">
                      <Link
                        href={playerProfileHref(p.gameSlug, p.slug)}
                        className="flex items-center gap-3 font-bold text-[#2A1556] hover:text-[#5B2FA3]"
                      >
                        <Media
                          src={p.photoUrl}
                          alt={p.ign}
                          fallbackText={p.ign}
                          className="h-9 w-9 shrink-0"
                          rounded="full"
                        />
                        <span>{p.ign}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-semibold uppercase text-[#5F5875]">
                      {p.gameSlug}
                    </td>
                    <td className="px-4 py-3 text-[#1E1633]">
                      {p.teamName ?? 'Free Agent'}
                    </td>
                    <td className="px-4 py-3 text-[#5F5875]">{p.nationality}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/players"
            searchParams={{ q, game }}
          />
        </>
      )}
    </div>
  )
}
