import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRightLeft, ExternalLink } from 'lucide-react'
import { getPlayersList, getTransfersList } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Card, Chip, EmptyState } from '@/components/ui/primitives'
import { formatDate } from '@/lib/format'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: 'Transfers Wire',
    description: `Rostermania signings, releases, and loans for ${game.toUpperCase()}.`,
  }
}

export default async function GameTransfersPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ type?: string }>
}) {
  const { game: gameSlug } = await params
  const sp = await searchParams
  const typeFilter = sp.type || 'all'

  const [all, players] = await Promise.all([
    getTransfersList(gameSlug),
    getPlayersList(gameSlug),
  ])
  const playerPhotoMap = new Map(players.map((p) => [p.slug, p.photoUrl]))
  const types = Array.from(new Set(all.map((t) => t.transferType))).sort()
  const filtered =
    typeFilter === 'all'
      ? all
      : all.filter((t) => t.transferType === typeFilter)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="h-5 w-5 text-[var(--game-accent,#C6F135)]" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
            Rostermania Transfers ({filtered.length})
          </h2>
        </div>

        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          <Chip href={`/${gameSlug}/transfers`} active={typeFilter === 'all'}>
            All
          </Chip>
          {types.map((t) => (
            <Chip
              key={t}
              href={`/${gameSlug}/transfers?type=${encodeURIComponent(t)}`}
              active={typeFilter === t}
            >
              {t}
            </Chip>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No transfers found"
          description="No roster moves match this filter yet."
        />
      ) : (
        <Card className="divide-y divide-[#232B3D]">
          {filtered.map((tr) => (
            <div
              key={tr.id}
              className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <Media
                  src={playerPhotoMap.get(tr.playerSlug) ?? null}
                  alt={tr.playerIgn}
                  slug={tr.playerSlug || tr.id}
                  fallbackText={tr.playerIgn}
                  variant="photo"
                  className="h-11 w-11 shrink-0"
                  sizes="44px"
                />
                <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {tr.playerSlug ? (
                    <Link
                      href={`/${gameSlug}/players/${tr.playerSlug}`}
                      className="font-display text-base font-bold text-[#E8ECF4] hover:text-[var(--game-accent,#C6F135)]"
                    >
                      {tr.playerIgn}
                    </Link>
                  ) : (
                    <span className="font-display text-base font-bold text-[#E8ECF4]">
                      {tr.playerIgn}
                    </span>
                  )}
                  <Chip>{tr.transferType}</Chip>
                  <Chip
                    tone={tr.credibility === 'official' ? 'success' : 'warning'}
                  >
                    {tr.credibility}
                  </Chip>
                </div>

                <p className="text-sm text-[#9AA6BF]">
                  {tr.fromTeamName ?? 'Free Agent'} →{' '}
                  <strong className="text-[#E8ECF4]">
                    {tr.toTeamName ?? 'Free Agent'}
                  </strong>
                </p>

                {tr.summary && (
                  <p className="text-xs text-[#9AA6BF]">{tr.summary}</p>
                )}
              </div>
              </div>

              <div className="flex shrink-0 items-center gap-3 text-xs text-[#9AA6BF]">
                <span>{formatDate(tr.announcedAt)}</span>
                {tr.sourceUrl && (
                  <a
                    href={tr.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Source for ${tr.playerIgn} transfer`}
                    className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-[var(--game-accent,#C6F135)] hover:underline"
                  >
                    <span>Source</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}
