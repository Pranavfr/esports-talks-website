import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Calendar, ExternalLink, MapPin } from 'lucide-react'
import { getPublicTournamentDetail } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Card, Chip, LiveBadge, StatCard } from '@/components/ui/primitives'
import { CreditsBar } from '@/components/credits-bar'
import { PhotoGallerySection } from '@/components/photo-gallery-section'
import { TournamentDetailClient } from '@/components/tournament/tournament-detail-client'
import { formatDate, formatPrizePool } from '@/lib/format'

export const revalidate = 60
export const dynamicParams = true

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}): Promise<Metadata> {
  const { game, slug } = await params
  const tournament = await getPublicTournamentDetail(game, slug)
  if (!tournament) return { title: 'Tournament Not Found' }
  return {
    title: tournament.name,
    description: `${tournament.name} standings, schedule, matches, and prize pool on EsportsTalks.`,
    openGraph: tournament.bannerUrl
      ? { images: [{ url: tournament.bannerUrl }] }
      : undefined,
  }
}

export default async function TournamentDetailPage({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}) {
  const { game: gameSlug, slug } = await params
  const tournament = await getPublicTournamentDetail(gameSlug, slug)
  if (!tournament) notFound()

  const prizeDisplay =
    tournament.prizePoolInr > 0
      ? formatPrizePool(tournament.prizePoolInr, 'INR')
      : tournament.prizePoolUsd > 0
        ? formatPrizePool(tournament.prizePoolUsd, 'USD')
        : 'TBA'

  return (
    <div className="space-y-6">
      <Link
        href={`/${gameSlug}/tournaments`}
        className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[var(--game-accent,#C6F135)] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>All {gameSlug.toUpperCase()} tournaments</span>
      </Link>

      {/* Tournament Header Card */}
      <Card className="overflow-hidden">
        {tournament.bannerUrl && (
          <div className="relative h-40 w-full sm:h-52">
            <Media
              src={tournament.bannerUrl}
              alt={tournament.name}
              slug={`${tournament.slug}-banner`}
              variant="banner"
              className="h-full w-full rounded-none"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141925] via-[#141925]/60 to-transparent" />
          </div>
        )}

        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <Media
            src={tournament.logoUrl}
            alt={tournament.name}
            slug={tournament.slug}
            fallbackText={tournament.shortName}
            variant="logo"
            className="h-20 w-20 shrink-0"
            sizes="80px"
            priority
          />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {tournament.status === 'live' ? (
                <LiveBadge />
              ) : (
                <Chip>{tournament.status}</Chip>
              )}
              <Chip tone="accent">{tournament.tier}</Chip>
              <Chip>{tournament.engineType.replace(/_/g, ' ')}</Chip>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#E8ECF4] sm:text-3xl">
              {tournament.name}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#9AA6BF]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[var(--game-accent,#C6F135)]" aria-hidden="true" />
                <span>
                  {tournament.venue} · {tournament.region}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[var(--game-accent,#C6F135)]" aria-hidden="true" />
                <span>
                  {formatDate(tournament.startsAt)} – {formatDate(tournament.endsAt)}
                </span>
              </span>
              {tournament.sourceUrl && (
                <a
                  href={tournament.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--game-accent,#C6F135)] hover:underline"
                >
                  <span>Official Source</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Prize Pool" value={prizeDisplay} highlight />
        <StatCard label="Organizer" value={tournament.organizer || 'EsportsTalks'} />
        <StatCard label="Teams" value={tournament.participants.length} />
        <StatCard label="Matches" value={tournament.matches.length} />
      </div>

      {/* Engine-Driven Standings / Matches / Participants */}
      <TournamentDetailClient tournament={tournament} />

      {/* Gallery */}
      {tournament.galleryUrls && tournament.galleryUrls.length > 0 && (
        <PhotoGallerySection
          title="Tournament Gallery"
          images={tournament.galleryUrls}
        />
      )}

      <CreditsBar
        entityType="tournament"
        entityId={tournament.id}
        entityLabel="tournament"
      />
    </div>
  )
}
