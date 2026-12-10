import type { Metadata } from 'next'
import Link from 'next/link'
import { MapPin, Trophy } from 'lucide-react'
import { getPublicShellData, getTournamentsList } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import {
  Breadcrumbs,
  Card,
  Chip,
  EmptyState,
  LiveBadge,
} from '@/components/ui/primitives'
import { formatDate, formatPrizePool } from '@/lib/format'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Tournaments',
  description:
    'Live, upcoming, and completed esports tournaments across every tracked game.',
}

export default async function GlobalTournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ game?: string; status?: string }>
}) {
  const sp = await searchParams
  const activeGame = sp.game || 'all'
  const statusFilter = sp.status || 'all'

  const [shell, allTournaments] = await Promise.all([
    getPublicShellData(),
    getTournamentsList(activeGame === 'all' ? undefined : activeGame),
  ])

  const filtered =
    statusFilter === 'all'
      ? allTournaments
      : allTournaments.filter((t) => t.status === statusFilter)

  function buildUrl(next: { game?: string; status?: string }) {
    const params = new URLSearchParams()
    const g = next.game ?? activeGame
    const s = next.status ?? statusFilter
    if (g && g !== 'all') params.set('game', g)
    if (s && s !== 'all') params.set('status', s)
    const qs = params.toString()
    return qs ? `/tournaments?${qs}` : '/tournaments'
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Home', href: '/' }, { label: 'Tournaments' }]}
      />

      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6F135]">
          <Trophy className="h-4 w-4" aria-hidden="true" />
          <span>Global Circuits</span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
          Esports Tournaments
        </h1>
        <p className="text-sm text-[#9AA6BF]">
          Browse live, upcoming, and completed tournaments across all titles.
        </p>
      </header>

      {/* Filters */}
      <Card className="space-y-3 p-4">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
            Game:
          </span>
          <Chip
            href={buildUrl({ game: 'all' })}
            active={activeGame === 'all'}
          >
            All Games
          </Chip>
          {shell.games.map((g) => (
            <Chip
              key={g.id}
              href={buildUrl({ game: g.slug })}
              active={activeGame === g.slug}
            >
              {g.shortName}
            </Chip>
          ))}
        </div>

        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-[#232B3D] pt-3">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
            Status:
          </span>
          {[
            { key: 'all', label: 'All' },
            { key: 'live', label: 'Live' },
            { key: 'upcoming', label: 'Upcoming' },
            { key: 'completed', label: 'Completed' },
          ].map((s) => (
            <Chip
              key={s.key}
              href={buildUrl({ status: s.key })}
              active={statusFilter === s.key}
            >
              {s.label}
            </Chip>
          ))}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No tournaments found"
          description="Try clearing your game or status filter."
          actionHref="/tournaments"
          actionLabel="Show all tournaments"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <Link
              key={t.id}
              href={`/${t.gameSlug}/tournaments/${t.slug}`}
              className="group block"
            >
              <Card hover className="flex h-full flex-col justify-between gap-4 p-5">
                <div className="flex items-start gap-3.5">
                  <Media
                    src={t.logoUrl}
                    alt={t.name}
                    slug={t.slug}
                    fallbackText={t.shortName}
                    variant="logo"
                    className="h-12 w-12 shrink-0"
                    sizes="48px"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {t.status === 'live' ? (
                        <LiveBadge />
                      ) : (
                        <Chip
                          tone={t.status === 'upcoming' ? 'warning' : 'default'}
                        >
                          {t.status}
                        </Chip>
                      )}
                      <Chip tone="accent">{t.gameSlug.toUpperCase()}</Chip>
                      <Chip>{t.tier}</Chip>
                    </div>
                    <h2 className="mt-2 line-clamp-2 font-display text-base font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                      {t.name}
                    </h2>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#9AA6BF]">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      <span>{t.venue || t.region}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#232B3D] pt-3 text-xs text-[#9AA6BF]">
                  <span className="font-semibold text-[#E8ECF4]">
                    {t.prizePoolInr > 0
                      ? formatPrizePool(t.prizePoolInr, 'INR')
                      : t.prizePoolUsd > 0
                        ? formatPrizePool(t.prizePoolUsd, 'USD')
                        : 'TBA'}
                  </span>
                  <span>
                    {formatDate(t.startsAt)} – {formatDate(t.endsAt)}
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
