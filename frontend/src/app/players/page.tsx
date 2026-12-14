import type { Metadata } from 'next'
import Link from 'next/link'
import { Search, Users } from 'lucide-react'
import {
  getPlayersList,
  getPublicShellData,
  getTeamsList,
} from '@esportstalks/backend'
import { SectionEmblemIllustration } from '@/components/esports-illustrations'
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

  const [shell, allPlayers, allTeams] = await Promise.all([
    getPublicShellData(),
    getPlayersList(),
    getTeamsList(),
  ])
  const teamSlugMap = new Map(allTeams.map((t) => [t.id, t.slug]))

  const filtered = allPlayers
    .filter((p) => {
      if (activeGame !== 'all' && p.gameSlug !== activeGame) return false
      if (q) {
        const hay = `${p.ign} ${p.realName ?? ''} ${p.teamName ?? ''} ${p.teamTag ?? ''} ${p.role}`.toLowerCase()
        if (!hay.includes(q.toLowerCase())) return false
      }
      return true
    })
    .sort((a, b) => {
      const scoreA = (a.photoUrl ? 1000 : 0) + (a.teamName ? 250 : 0) + a.totalElims
      const scoreB = (b.photoUrl ? 1000 : 0) + (b.teamName ? 250 : 0) + b.totalElims
      if (scoreB !== scoreA) return scoreB - scoreA
      return a.ign.localeCompare(b.ign)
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

      <header className="relative overflow-hidden rounded-[20px] border border-[#232B3D] bg-gradient-to-br from-[#141A28] to-[#0B0E14] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <SectionEmblemIllustration kind="players" className="h-12 w-12 shrink-0" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Global Roster · {formatNumber(allPlayers.length)} Players</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
                Pro Players Directory
              </h1>
              <p className="max-w-2xl text-xs text-[#9AA6BF] sm:text-sm">
                Explore pro athletes across {shell.games.length} titles, active teams, tenures, roles, and career finish records.
              </p>
            </div>
          </div>

          <Link
            href="/transfers"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[12px] border border-[#2A3142] bg-[#1C2333] px-4 text-xs font-semibold text-[#E8ECF4] transition hover:border-[#38BDF8]"
          >
            <span>Rostermania Wire →</span>
          </Link>
        </div>
      </header>

      {/* Top Featured Athletes on Unfiltered Page 1 */}
      {!q && activeGame === 'all' && safePage === 1 && paginated.length >= 3 && (
        <section className="space-y-3">
          <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
            Featured Career Finish Leaders
          </span>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {paginated.slice(0, 3).map((p, idx) => (
              <Link
                key={`mvp-${p.id}`}
                href={`/${p.gameSlug}/players/${p.slug}`}
                className="group block"
              >
                <Card
                  hover
                  className="flex items-center gap-4 border-[#38BDF8]/30 bg-gradient-to-br from-[#161F30] to-[#111622] p-4"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-black ${
                      idx === 0
                        ? 'bg-[#C6F135] text-[#0B0E14]'
                        : 'bg-[#1C2333] text-[#38BDF8]'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <Media
                    src={p.photoUrl}
                    alt={p.ign}
                    slug={p.slug}
                    fallbackText={p.ign}
                    variant="photo"
                    className="h-14 w-14 shrink-0 rounded-xl"
                    sizes="56px"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Chip tone="accent">{p.gameSlug.toUpperCase()}</Chip>
                      <span className="text-[11px] text-[#9AA6BF]">{p.role}</span>
                    </div>
                    <p className="mt-1 truncate font-display text-lg font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                      {p.ign}
                    </p>
                    <p className="font-mono text-xs font-bold text-[#C6F135]">
                      {formatNumber(p.totalElims)} Finishes
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Search + Game Filter */}
      <Card className="space-y-3 p-4">
        <form action="/players" method="get" className="flex flex-wrap gap-2.5">
          {activeGame !== 'all' && (
            <input type="hidden" name="game" value={activeGame} />
          )}
          <div className="relative min-w-[200px] flex-1">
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
              className="h-11 w-full rounded-[12px] border border-[#2A3142] bg-[#0B0E14] pl-10 pr-4 text-sm text-[#E8ECF4] placeholder-[#9AA6BF]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center rounded-[12px] bg-[#C6F135] px-5 text-sm font-bold text-[#0B0E14] transition hover:brightness-95"
          >
            Search
          </button>
        </form>

        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-[#232B3D] pt-3">
          <Chip
            href={buildUrl({ game: 'all', page: 1 })}
            active={activeGame === 'all'}
          >
            All Games ({formatNumber(filtered.length)})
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
            <Card
              key={p.id}
              hover
              className="flex h-full flex-col justify-between gap-4 p-4 sm:p-5"
            >
              <Link
                href={`/${p.gameSlug}/players/${p.slug}`}
                className="group flex items-center gap-3.5"
              >
                <Media
                  src={p.photoUrl}
                  alt={p.ign}
                  slug={p.slug}
                  fallbackText={p.ign}
                  variant="photo"
                  className="h-14 w-14 shrink-0 rounded-xl border border-[#232B3D]"
                  sizes="56px"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="truncate font-display text-base font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                      {p.ign}
                    </h2>
                    <Chip tone="accent">{p.gameSlug.toUpperCase()}</Chip>
                  </div>
                  <p className="truncate text-xs text-[#9AA6BF]">
                    {p.realName ? `${p.realName} · ` : ''}
                    {p.nationality}
                  </p>
                  <p className="mt-1 truncate text-xs font-semibold text-[#38BDF8]">
                    {p.role}
                  </p>
                </div>
              </Link>

              <div className="flex items-center justify-between gap-2 border-t border-[#232B3D] pt-3 text-xs">
                {p.currentTeamId && p.teamName && teamSlugMap.get(p.currentTeamId) ? (
                  <Link
                    href={`/${p.gameSlug}/teams/${teamSlugMap.get(p.currentTeamId)}`}
                    className="truncate font-semibold text-[#C6F135] hover:underline"
                  >
                    {p.teamName}
                    {p.teamTag ? ` [${p.teamTag}]` : ''}
                  </Link>
                ) : p.teamName ? (
                  <span className="truncate font-semibold text-[#E8ECF4]">
                    {p.teamName}
                  </span>
                ) : (
                  <span className="text-[#9AA6BF]">Free Agent</span>
                )}
                <span className="shrink-0 font-mono text-[#E8ECF4]">
                  {formatNumber(p.totalElims)} Finishes
                </span>
              </div>
            </Card>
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
