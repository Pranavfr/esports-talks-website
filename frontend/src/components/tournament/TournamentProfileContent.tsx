import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cachedTournamentDetail, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { SuggestDataButton } from '@/components/contribute/SuggestDataModal'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { InShort } from '@/components/wiki/InShort'
import { StageTracker } from '@/components/tournament/StageTracker'
import { GalleryLightbox } from '@/components/ui/GalleryLightbox'
import { BattleRoyaleEngine } from '@/components/tournament/engines/BattleRoyaleEngine'
import { SeriesBracketEngine } from '@/components/tournament/engines/SeriesBracketEngine'
import { TeamMatchEngine } from '@/components/tournament/engines/TeamMatchEngine'
import { Solo1v1Engine } from '@/components/tournament/engines/Solo1v1Engine'
import { LeaguePointsEngine } from '@/components/tournament/engines/LeaguePointsEngine'
import { formatDateRange, formatDateShort, formatPrizePool } from '@/lib/format'
import {
  teamProfileHref,
  tournamentProfileHref,
} from '@/lib/profile-hrefs'

export default async function TournamentProfileContent({
  gameSlug,
  slug,
  stageParam,
}: {
  gameSlug: string
  slug: string
  stageParam?: string
}) {
  const [tournament, shell] = await Promise.all([
    cachedTournamentDetail(gameSlug, slug),
    cachedShellData(),
  ])

  if (!tournament) notFound()

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameObj?.name || gameSlug.toUpperCase()
  const prize = formatPrizePool(tournament.prizePoolInr, tournament.prizePoolUsd)
  const dateRange = formatDateRange(tournament.startsAt, tournament.endsAt)

  const activeStage =
    stageParam && tournament.stages.some((s) => s.name === stageParam)
      ? stageParam
      : null

  const filteredMatches = activeStage
    ? tournament.matches.filter((m) => m.stageName === activeStage)
    : tournament.matches

  const teamLogos: Record<string, string | null> = {}
  for (const p of tournament.participants) {
    if (p.teamName) teamLogos[p.teamName.toLowerCase()] = p.teamLogoUrl ?? null
    if (p.teamTag) teamLogos[p.teamTag.toLowerCase()] = p.teamLogoUrl ?? null
  }

  const leader = tournament.standings?.[0]?.teamName ?? null
  const currentStageLabel =
    activeStage ?? tournament.stages[tournament.stages.length - 1]?.name ?? null

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SportsEvent',
    name: tournament.name,
    startDate: tournament.startsAt,
    endDate: tournament.endsAt,
    location: {
      '@type': 'Place',
      name: tournament.venue || tournament.region,
    },
    organizer: {
      '@type': 'Organization',
      name: tournament.organizer,
    },
  }

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Tournament Trophy Podium.jpg" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Tournaments', href: `/${gameSlug}/tournaments` },
            { label: tournament.shortName || tournament.name },
          ]}
        />
      </div>

      {/* Header with Tournament Poster */}
      <header className="et-card mb-6 overflow-hidden">
        <div className="relative h-[160px] w-full overflow-hidden border-b border-[#E4DCF4] bg-[#2A1556] sm:h-[220px] md:h-[260px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={tournament.bannerUrl || '/Tournament Pass and Trophy.jpg'}
            alt={`${tournament.name} poster`}
            className="h-full w-full object-cover"
          />
          </div>
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
          <Media
            src={tournament.logoUrl || tournament.bannerUrl}
            alt={tournament.name}
            fallbackText={tournament.shortName || tournament.name}
            priority
            className="h-16 w-16 shrink-0 border border-[#E4DCF4] bg-white sm:h-24 sm:w-24"
            rounded="2xl"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={tournament.status} />
              {tournament.verifiedLocked && <StatusPill status="finalised" />}
              <span className="rounded-full bg-[#EDE6FA] px-2.5 py-0.5 text-xs font-bold text-[#3B1D6E]">
                {tournament.tier}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-[#2A1556] sm:text-3xl">
              {tournament.name}
            </h1>
            <p className="mt-1.5 text-sm text-[#5F5875]">
              {[tournament.tier, prize, tournament.venue, dateRange]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>
      </header>

      <div className="space-y-6">
        <InShort
          clauses={[
            `${tournament.name} is a ${tournament.tier} ${gameName} tournament.`,
            tournament.participants.length > 0
              ? `${tournament.participants.length} teams competing.`
              : null,
            currentStageLabel ? `Stage: ${currentStageLabel}.` : null,
            leader ? `Current leader: ${leader}.` : null,
          ]}
        />

        <StageTracker
          stages={tournament.stages}
          tournamentStatus={tournament.status}
          activeStageName={activeStage}
        />

        {/* Stage tabs */}
        {tournament.stages.length > 1 && (
          <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <Link
              href={tournamentProfileHref(gameSlug, tournament.slug)}
              className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                !activeStage
                  ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
                  : 'border-[#E4DCF4] bg-white text-[#2A1556] hover:border-[#5B2FA3]'
              }`}
            >
              All stages
            </Link>
            {tournament.stages.map((st) => {
              const isSelected = activeStage === st.name
              return (
                <Link
                  key={st.id}
                  href={tournamentProfileHref(gameSlug, tournament.slug, st.name)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                    isSelected
                      ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
                      : 'border-[#E4DCF4] bg-white text-[#2A1556] hover:border-[#5B2FA3]'
                  }`}
                >
                  {st.name}
                </Link>
              )
            })}
          </div>
        )}

        {/* Two-column body */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_270px] md:items-start lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            {tournament.engineType === 'battle_royale' && (
              <BattleRoyaleEngine
                gameSlug={gameSlug}
                standings={tournament.standings}
                matches={filteredMatches}
                playerStats={tournament.playerStats}
              />
            )}
            {tournament.engineType === 'series_bracket' && (
              <SeriesBracketEngine
                gameSlug={gameSlug}
                matches={filteredMatches}
              />
            )}
            {(tournament.engineType === 'moba_5v5' ||
              tournament.engineType === 'team_match') && (
              <TeamMatchEngine
                gameSlug={gameSlug}
                matches={filteredMatches}
                playerStats={tournament.playerStats}
                teamLogos={teamLogos}
              />
            )}
            {tournament.engineType === 'solo_1v1' && (
              <Solo1v1Engine
                gameSlug={gameSlug}
                matches={filteredMatches}
                teamLogos={teamLogos}
              />
            )}
            {tournament.engineType === 'league_points' && (
              <LeaguePointsEngine
                gameSlug={gameSlug}
                matches={filteredMatches}
              />
            )}

            {tournament.galleryUrls.length > 0 && (
              <section aria-label="Tournament gallery" className="mt-8 space-y-3">
                <h2 className="text-xl font-bold text-[#2A1556]">Gallery</h2>
                <GalleryLightbox
                  images={tournament.galleryUrls}
                  title={tournament.name}
                />
              </section>
            )}
          </div>

          {/* Side column: Details Infobox + Participants grid */}
          <aside aria-label="Tournament details" className="space-y-6">
            <div className="et-card overflow-hidden">
              <div className="border-b border-[#E4DCF4] bg-[#F6F3FC] px-5 py-3">
                <h2 className="text-sm font-bold text-[#2A1556]">Details</h2>
              </div>
              <dl className="divide-y divide-[#E4DCF4] px-5 text-sm">
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-[#5F5875]">Game</dt>
                  <dd className="font-semibold text-[#2A1556]">
                    <Link href={`/${gameSlug}`} className="text-[#5B2FA3] hover:underline">
                      {gameName}
                    </Link>
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-[#5F5875]">Tier</dt>
                  <dd className="font-semibold text-[#2A1556]">{tournament.tier}</dd>
                </div>
                {prize && (
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-[#5F5875]">Prize pool</dt>
                    <dd className="font-bold text-[#2A1556]">{prize}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-[#5F5875]">Region</dt>
                  <dd className="font-medium text-[#1E1633]">{tournament.region}</dd>
                </div>
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-[#5F5875]">Starts</dt>
                  <dd className="font-medium text-[#1E1633]">
                    {formatDateShort(tournament.startsAt) ?? 'TBA'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-[#5F5875]">Ends</dt>
                  <dd className="font-medium text-[#1E1633]">
                    {formatDateShort(tournament.endsAt) ?? 'TBA'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="et-card p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#2A1556]">
                  Participants ({tournament.participants.length})
                </h2>
                <SuggestDataButton
                  entityType="tournament"
                  entityId={tournament.id}
                  entitySlug={tournament.slug}
                  entityName={tournament.name}
                  gameSlug={gameSlug}
                  locked={tournament.verifiedLocked}
                  baseSnapshot={{
                    prizePoolInr: tournament.prizePoolInr,
                    formatSummary: tournament.formatSummary ?? '',
                    venue: tournament.venue ?? '',
                    organizer: tournament.organizer ?? '',
                  }}
                  variant="compact"
                />
              </div>
              {tournament.participants.length === 0 ? (
                <p className="mt-2 text-xs text-[#5F5875]">
                  Teams will be listed once confirmed.
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {tournament.participants.map((p) => (
                    <Link
                      key={p.id}
                      href={
                        p.teamSlug
                          ? teamProfileHref(gameSlug, p.teamSlug)
                          : `/${gameSlug}/teams`
                      }
                      className="flex items-center gap-2 rounded-xl border border-[#E4DCF4] bg-[#F6F3FC]/60 p-2 text-xs font-semibold text-[#2A1556] transition hover:border-[#5B2FA3]"
                    >
                      <Media
                        src={p.teamLogoUrl}
                        alt={p.teamName}
                        fallbackText={p.teamTag || p.teamName}
                        className="h-7 w-7 shrink-0"
                        rounded="md"
                      />
                      <span className="truncate">{p.teamName}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
