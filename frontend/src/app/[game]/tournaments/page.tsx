import type { Metadata } from 'next'
import Link from 'next/link'
import { MapPin, Trophy } from 'lucide-react'
import { getTournamentsList } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Card, Chip, EmptyState, LiveBadge } from '@/components/ui/primitives'
import { formatDate, formatPrizePool } from '@/lib/format'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: 'Tournaments',
    description: `Live, upcoming, and completed ${game.toUpperCase()} tournaments and prize pools.`,
  }
}

export default async function GameTournamentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ status?: string }>
}) {
  const { game: gameSlug } = await params
  const sp = await searchParams
  const statusFilter = sp.status || 'all'

  const all = await getTournamentsList(gameSlug)
  const filtered =
    statusFilter === 'all' ? all : all.filter((t) => t.status === statusFilter)

  const chips = [
    { key: 'all', label: `All (${all.length})` },
    {
      key: 'live',
      label: `Live (${all.filter((t) => t.status === 'live').length})`,
    },
    {
      key: 'upcoming',
      label: `Upcoming (${all.filter((t) => t.status === 'upcoming').length})`,
    },
    {
      key: 'completed',
      label: `Completed (${all.filter((t) => t.status === 'completed').length})`,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-[var(--game-accent,#C6F135)]" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
            Tournaments
          </h2>
        </div>

        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          {chips.map((c) => (
            <Chip
              key={c.key}
              href={
                c.key === 'all'
                  ? `/${gameSlug}/tournaments`
                  : `/${gameSlug}/tournaments?status=${c.key}`
              }
              active={statusFilter === c.key}
            >
              {c.label}
            </Chip>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No tournaments found"
          description="No events match this status filter right now."
          actionHref={`/${gameSlug}/tournaments`}
          actionLabel="Show all tournaments"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <Link
              key={t.id}
              href={`/${gameSlug}/tournaments/${t.slug}`}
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
                      <Chip>{t.tier}</Chip>
                    </div>
                    <h3 className="mt-2 line-clamp-2 font-display text-base font-bold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)]">
                      {t.name}
                    </h3>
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
