import type { Metadata } from 'next'
import Link from 'next/link'
import { Search, Users } from 'lucide-react'
import { getPlayersList, getPublicShellData } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import {
  Breadcrumbs,
  Card,
  Chip,
  EmptyState,
  Pagination,
} from '@/components/ui/primitives'
import { formatNumber } from '@/lib/format'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Pro Players Directory',
  description:
    'Explore active pro players, free agents, career stats, and sensitivity loadouts.',
}

export default async function GlobalPlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; game?: string; page?: string }>
}) {
  const sp = await searchParams
  const q = (sp.q ?? '').trim()
  const activeGame = sp.game || 'all'
  const page = Math.max(1, Number(sp.page) || 1)
  const pageSize = 24

  const [shell, allPlayers] = await Promise.all([
    getPublicShellData(),
    getPlayersList(),
  ])

  const filtered = allPlayers
    .filter((p) => {
      if (activeGame !== 'all' && p.gameSlug !== activeGame) return false
      if (q) {
        const hay = `${p.ign} ${p.realName ?? ''} ${p.teamName ?? ''} ${p.role}`.toLowerCase()
        if (!hay.includes(q.toLowerCase())) return false
      }
      return true
    })
    .sort((a, b) => {
      if (b.totalElims !== a.totalElims) return b.totalElims - a.totalElims
      return (b.photoUrl ? 1 : 0) - (a.photoUrl ? 1 : 0)
    })

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  )

  function buildUrl(next: { game?: string; q?: string; page?: number }) {
    const params = new URLSearchParams()
    const g = next.game ?? activeGame
    const query = next.q ?? q
    const p = next.page ?? 1
    if (g && g !== 'all') params.set('game', g)
    if (query) params.set('q', query)
    if (p > 1) params.set('page', String(p))
    const qs = params.toString()
    return qs ? `/players?${qs}` : '/players'
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Players' }]} />

      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6F135]">
          <Users className="h-4 w-4" aria-hidden="true" />
          <span>Global Roster</span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
          Pro Players Directory
        </h1>
        <p className="text-sm text-[#9AA6BF]">
          Browse verified pro athletes, free agents, roles, and career stats.
        </p>
      </header>

      {/* Search + Game Filter */}
      <Card className="space-y-3 p-4">
        <form action="/players" method="get" className="flex flex-wrap gap-2.5">
          {activeGame !== 'all' && (
            <input type="hidden" name="game" value={activeGame} />
          )}
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA6BF]"
              aria-hidden="true"
            />
            <label htmlFor="players-search" className="sr-only">
              Search players by IGN, real name, team, or role
            </label>
            <input
              id="players-search"
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search IGN, real name, team, or role..."
              className="h-11 w-full rounded-[10px] border border-[#2A3142] bg-[#0B0E14] pl-10 pr-4 text-sm text-[#E8ECF4] placeholder-[#9AA6BF]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#C6F135] px-5 text-sm font-semibold text-[#0B0E14]"
          >
            Search
          </button>
        </form>

        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-[#232B3D] pt-3">
          <Chip
            href={buildUrl({ game: 'all', page: 1 })}
            active={activeGame === 'all'}
          >
            All Games ({allPlayers.length})
          </Chip>
          {shell.games.map((g) => (
            <Chip
              key={g.id}
              href={buildUrl({ game: g.slug, page: 1 })}
              active={activeGame === g.slug}
            >
              {g.shortName}
            </Chip>
          ))}
        </div>
      </Card>

      {paginated.length === 0 ? (
        <EmptyState
          title="No players found"
          description="Try a different search query or game filter."
          actionHref="/players"
          actionLabel="Reset filters"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paginated.map((p) => (
            <Link
              key={p.id}
              href={`/${p.gameSlug}/players/${p.slug}`}
              className="group block"
            >
              <Card hover className="flex h-full flex-col justify-between gap-4 p-4">
                <div className="flex items-center gap-3.5">
                  <Media
                    src={p.photoUrl}
                    alt={p.ign}
                    slug={p.slug}
                    fallbackText={p.ign}
                    variant="photo"
                    className="h-14 w-14 shrink-0"
                    sizes="56px"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="truncate font-display text-base font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                        {p.ign}
                      </h2>
                      <Chip>{p.gameSlug.toUpperCase()}</Chip>
                    </div>
                    <p className="truncate text-xs text-[#9AA6BF]">
                      {p.realName ? `${p.realName} · ` : ''}
                      {p.nationality}
                    </p>
                    <p className="mt-1 truncate text-xs font-medium text-[#C6F135]">
                      {p.role}
                      {p.teamTag ? ` · [${p.teamTag}]` : ' · Free Agent'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#232B3D] pt-3 text-xs text-[#9AA6BF]">
                  <span>
                    Finishes:{' '}
                    <strong className="font-mono text-[#E8ECF4]">
                      {formatNumber(p.totalElims)}
                    </strong>
                  </span>
                  <span>
                    Matches:{' '}
                    <strong className="font-mono text-[#E8ECF4]">
                      {formatNumber(p.matchesPlayed)}
                    </strong>
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Pagination
        page={safePage}
        totalPages={totalPages}
        buildHref={(p) => buildUrl({ page: p })}
      />
    </div>
  )
}
