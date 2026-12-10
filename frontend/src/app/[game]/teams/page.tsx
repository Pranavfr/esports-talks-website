import type { Metadata } from 'next'
import Link from 'next/link'
import { Shield } from 'lucide-react'
import { getTeamsList } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Card, Chip, EmptyState } from '@/components/ui/primitives'
import { formatNumber } from '@/lib/format'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: 'Teams',
    description: `Active ${game.toUpperCase()} rosters, power ratings, and team profiles.`,
  }
}

export default async function GameTeamsPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params
  const teams = await getTeamsList(gameSlug)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Shield className="h-5 w-5 text-[var(--game-accent,#C6F135)]" aria-hidden="true" />
        <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
          Teams ({teams.length})
        </h2>
      </div>

      {teams.length === 0 ? (
        <EmptyState title="No teams registered for this game yet" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((t) => (
            <Link
              key={t.id}
              href={`/${gameSlug}/teams/${t.slug}`}
              className="group block"
            >
              <Card hover className="flex h-full flex-col justify-between gap-4 p-5">
                <div className="flex items-center gap-3.5">
                  <Media
                    src={t.logoUrl}
                    alt={t.name}
                    slug={t.slug}
                    fallbackText={t.tag}
                    variant="logo"
                    className="h-12 w-12 shrink-0"
                    sizes="48px"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate font-display text-base font-bold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)]">
                        {t.name}
                      </h3>
                      <Chip>{t.tag}</Chip>
                    </div>
                    <p className="mt-1 text-xs text-[#9AA6BF]">{t.region}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#232B3D] pt-3 text-xs text-[#9AA6BF]">
                  <span>
                    Power Rating:{' '}
                    <strong className="font-mono text-[#E8ECF4]">
                      {formatNumber(t.powerRating)}
                    </strong>
                  </span>
                  <span className="font-semibold text-[var(--game-accent,#C6F135)]">
                    View roster →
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
