import type { Metadata } from 'next'
import Link from 'next/link'
import { Users } from 'lucide-react'
import { getPlayersList } from '@esportstalks/backend'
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
    title: 'Players',
    description: `Pro players, roles, and career stats for ${game.toUpperCase()}.`,
  }
}

export default async function GamePlayersPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params
  const rawPlayers = await getPlayersList(gameSlug)
  const players = [...rawPlayers].sort((a, b) => {
    if (b.totalElims !== a.totalElims) return b.totalElims - a.totalElims
    return (b.photoUrl ? 1 : 0) - (a.photoUrl ? 1 : 0)
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Users className="h-5 w-5 text-[var(--game-accent,#C6F135)]" aria-hidden="true" />
        <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
          Players ({players.length})
        </h2>
      </div>

      {players.length === 0 ? (
        <EmptyState title="No players tracked for this game yet" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {players.map((p) => (
            <Link
              key={p.id}
              href={`/${gameSlug}/players/${p.slug}`}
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
                      <h3 className="truncate font-display text-base font-bold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)]">
                        {p.ign}
                      </h3>
                      <Chip>{p.status}</Chip>
                    </div>
                    <p className="truncate text-xs text-[#9AA6BF]">
                      {p.realName ? `${p.realName} · ` : ''}
                      {p.nationality}
                    </p>
                    <p className="mt-1 truncate text-xs font-medium text-[var(--game-accent,#C6F135)]">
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
    </div>
  )
}
