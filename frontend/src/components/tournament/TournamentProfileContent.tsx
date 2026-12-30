import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  cachedCodexByGame,
  cachedEntityCredits,
  cachedTournamentDetail,
  cachedShellData,
} from '@/lib/cache'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { SuggestDataButton } from '@/components/contribute/SuggestDataModal'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { StageTracker } from '@/components/tournament/StageTracker'
import { Trophy } from 'lucide-react'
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

  const credits = await cachedEntityCredits('tournament', tournament.id)

  const heroIndex: Record<
    string,
    { name: string; slug: string; imageUrl: string | null }
  > = {}
  if (
    tournament.engineType === 'moba_5v5' ||
    tournament.engineType === 'team_match'
  ) {
    const codexData = await cachedCodexByGame(gameSlug, 'heroes').catch(() => null)
    for (const entry of codexData?.entries ?? []) {
      const key = entry.name
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '')
      heroIndex[key] = {
        name: entry.name,
        slug: entry.slug,
        imageUrl: entry.imageUrl ?? null,
      }
      heroIndex[entry.slug.replace(/[^a-z0-9]/gi, '').toLowerCase()] = heroIndex[key]
    }
  }

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameObj?.name || gameSlug.toUpperCase()
  const prize = formatPrizePool(tournament.prizePoolInr, tournament.prizePoolUsd)
  const dateRange = formatDateRange(tournament.startsAt, tournament.endsAt)

  const resolveDefaultStage = (): string | null => {
    if (tournament.stages.length === 0) return null
    if (tournament.status === 'completed') {
      const grandFinal = tournament.stages.find((s) => /grand\s*finals?/i.test(s.name))
      if (grandFinal) return grandFinal.name
      const anyFinal = [...tournament.stages].reverse().find((s) => /\bfinals?\b/i.test(s.name))
      if (anyFinal) return anyFinal.name
      return tournament.stages[tournament.stages.length - 1].name
    }
    // Live / upcoming: pick the stage where match data was fed last
    const stageNames = new Set(tournament.stages.map((s) => s.name))
    const matchesWithData = tournament.matches.filter(
      (m) =>
        m.stageName &&
        stageNames.has(m.stageName) &&
        ((m.brResults && m.brResults.length > 0) ||
          m.teamAScore !== null ||
          m.teamBScore !== null ||
          m.status === 'live' ||
          m.status === 'completed')
    )
    if (matchesWithData.length > 0) {
      let latestStage = matchesWithData[0].stageName!
      let latestTime = -Infinity
      let latestIdx = -1
      for (const m of matchesWithData) {
        const ts = m.scheduledAt ? Date.parse(m.scheduledAt) : NaN
        const sIdx = tournament.stages.findIndex((s) => s.name === m.stageName)
        if (Number.isFinite(ts) && ts > latestTime) {
          latestTime = ts
          latestStage = m.stageName!
          latestIdx = sIdx
        } else if (!Number.isFinite(ts) && latestTime === -Infinity && sIdx >= latestIdx) {
          latestIdx = sIdx
          latestStage = m.stageName!
        }
      }
      return latestStage
    }
    // Fallback: latest stage that has standings populated, else first stage
    for (let i = tournament.stages.length - 1; i >= 0; i--) {
      const name = tournament.stages[i].name
      if ((tournament.stageStandings?.[name]?.length ?? 0) > 0) return name
    }
    return tournament.stages[0].name
  }

  const activeStage =
    stageParam && tournament.stages.some((s) => s.name === stageParam)
      ? stageParam
      : resolveDefaultStage()

  const activeStageObj = activeStage
    ? tournament.stages.find((s) => s.name === activeStage) ?? null
    : null

  const displayedStandings =
    (activeStage && tournament.stageStandings?.[activeStage]) ||
    tournament.standings

  const displayedParticipants = activeStage
    ? tournament.participants.filter((p) => {
        const meta = p as typeof p & { stageId?: string | null; stageName?: string | null }
        if (meta.stageId && activeStageObj) return meta.stageId === activeStageObj.id
        if (meta.stageName) return meta.stageName === activeStage
        return true
      })
    : tournament.participants

  const filteredMatches = activeStage
    ? tournament.matches.filter((m) => m.stageName === activeStage)
    : tournament.matches

  const teamLogos: Record<string, string | null> = {}
  for (const p of tournament.participants) {
    if (p.teamName) teamLogos[p.teamName.toLowerCase()] = p.teamLogoUrl ?? null
    if (p.teamTag) teamLogos[p.teamTag.toLowerCase()] = p.teamLogoUrl ?? null
  }

  const leader = displayedStandings?.[0]?.teamName ?? null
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
    <div className="relative z-0 w-full px-3 pt-4 pb-10 sm:px-5 lg:px-6 xl:px-8">
      <PageBackdrop src="/Tournament Trophy Podium.jpg" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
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

      {/* Dark-Glass Broadcast Hero with Winning-Team Banner or Styled Title Poster */}
      <header className="mb-6 overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 text-white shadow-2xl backdrop-blur-xl">
        {tournament.bannerUrl && tournament.bannerUrl !== '/hero-banner.png' ? (
          <div className="relative h-[180px] w-full overflow-hidden border-b border-white/10 bg-[#120926] sm:h-[250px] md:h-[310px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={tournament.bannerUrl}
              alt={`${tournament.name}${leader ? ` — Champion ${leader}` : ''} banner`}
              className="h-full w-full object-cover object-[center_24%]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0814] via-[#0B0814]/45 to-transparent"
            />
            {tournament.status === 'completed' &&
              tournament.participants.find((p) => p.finalPlacement === 1) && (
                <div className="pointer-events-none absolute right-4 top-4 sm:right-6 sm:top-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/45 bg-[#0B0814]/70 px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-amber-200 uppercase shadow-lg backdrop-blur-md">
                    <Trophy className="h-3 w-3 text-amber-300" aria-hidden="true" />
                    Champion:{' '}
                    {
                      tournament.participants.find((p) => p.finalPlacement === 1)
                        ?.teamName
                    }
                  </span>
                </div>
              )}
          </div>
        ) : (
          <div className="relative flex h-[180px] w-full flex-col justify-between overflow-hidden border-b border-white/10 bg-gradient-to-br from-[#120726] via-[#2A1556] to-[#110820] px-5 pb-14 pt-5 text-white sm:h-[230px] sm:px-7 sm:pb-16 sm:pt-7 md:h-[270px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_25%,rgba(142,92,246,0.38),transparent_55%),radial-gradient(circle_at_15%_90%,rgba(236,72,153,0.18),transparent_50%)]"
            />
            {tournament.logoUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={tournament.logoUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute right-6 top-1/2 h-40 w-40 -translate-y-1/2 object-contain opacity-[0.14] sm:h-56 sm:w-56"
              />
            )}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold tracking-[0.18em] text-[#C4A8FF] uppercase">
                <span>{gameName}</span>
                <span className="text-white/35">·</span>
                <span>{tournament.tier}</span>
                {tournament.editionYear && (
                  <>
                    <span className="text-white/35">·</span>
                    <span>{tournament.editionYear}</span>
                  </>
                )}
                {tournament.region && (
                  <>
                    <span className="text-white/35">·</span>
                    <span>{tournament.region}</span>
                  </>
                )}
              </div>
              {tournament.status === 'completed' &&
                tournament.participants.find((p) => p.finalPlacement === 1) && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/45 bg-amber-400/15 px-3 py-0.5 font-mono text-[10px] font-bold tracking-wider text-amber-200 uppercase backdrop-blur-md">
                    <Trophy className="h-3 w-3 text-amber-300" aria-hidden="true" />
                    Champion:{' '}
                    {
                      tournament.participants.find((p) => p.finalPlacement === 1)
                        ?.teamName
                    }
                  </span>
                )}
            </div>
            <div className="relative z-10 max-w-3xl">
              <p className="font-heading text-2xl font-black leading-tight tracking-tight text-white drop-shadow-sm sm:text-4xl md:text-[42px]">
                {tournament.name}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/75 sm:text-sm">
                {prize && <span className="font-semibold text-white">{prize}</span>}
                {tournament.venue && (
                  <span className="text-white/65">· {tournament.venue}</span>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="relative -mt-10 px-5 pb-5 sm:-mt-12 sm:px-7 sm:pb-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-white/25 bg-[#120926] p-1.5 shadow-2xl sm:h-24 sm:w-24">
                <Media
                  src={tournament.logoUrl || tournament.bannerUrl}
                  alt={tournament.name}
                  fallbackText={tournament.shortName || tournament.name}
                  priority
                  className="h-full w-full"
                  imgClassName="h-full w-full object-contain"
                  rounded="xl"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill status={tournament.status} />
                  {tournament.verifiedLocked && <StatusPill status="finalised" />}
                  <span className="rounded-md border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                    {tournament.tier}
                  </span>
                  {tournament.organizer && (
                    <span className="rounded-md border border-white/12 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white/70">
                      by {tournament.organizer}
                    </span>
                  )}
                </div>
                <h1 className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {tournament.name}
                </h1>
              </div>
            </div>

            <div className="shrink-0">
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
          </div>

          {/* 4-Stat Strip */}
          <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                Prize Pool
              </p>
              <p className="mt-0.5 font-heading text-base font-extrabold text-emerald-300">
                {prize || 'TBA'}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                Teams
              </p>
              <p className="mt-0.5 font-heading text-base font-extrabold text-white">
                {tournament.participants.length || 'TBA'}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                Location
              </p>
              <p className="mt-0.5 truncate font-heading text-sm font-bold text-white">
                {tournament.venue || tournament.region || 'TBA'}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                Schedule
              </p>
              <p className="mt-0.5 truncate font-mono text-xs font-semibold text-white/85">
                {dateRange || 'Dates TBA'}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="space-y-6">
        {/* Full-width Tournament Details Card (right below hero card, above stages) */}
        <section
          aria-label="Tournament details"
          className="overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/75 text-white backdrop-blur-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/[0.04] px-5 py-3">
            <h2 className="font-mono text-xs font-bold tracking-[0.18em] text-[#C4A8FF] uppercase">
              Tournament Details
            </h2>
            {leader && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-200 uppercase">
                <Trophy className="h-3 w-3 text-amber-300" aria-hidden="true" />
                {tournament.status === 'completed' ? 'Champion' : 'Leader'}: {leader}
              </span>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-4 p-5 text-sm sm:grid-cols-4 lg:grid-cols-8">
            <div>
              <dt className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">Game</dt>
              <dd className="mt-1 font-semibold text-white">
                <Link href={`/${gameSlug}`} className="text-[#C4A8FF] hover:text-white hover:underline">
                  {gameName}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">Tier</dt>
              <dd className="mt-1 font-semibold text-white">{tournament.tier}</dd>
            </div>
            {prize && (
              <div>
                <dt className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">Prize Pool</dt>
                <dd className="mt-1 font-bold text-emerald-300">{prize}</dd>
              </div>
            )}
            {tournament.organizer && (
              <div>
                <dt className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">Organizer</dt>
                <dd className="mt-1 font-medium text-white">{tournament.organizer}</dd>
              </div>
            )}
            <div>
              <dt className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">Region</dt>
              <dd className="mt-1 font-medium text-white">{tournament.region}</dd>
            </div>
            {tournament.venue && (
              <div>
                <dt className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">Venue</dt>
                <dd className="mt-1 font-medium text-white">{tournament.venue}</dd>
              </div>
            )}
            <div>
              <dt className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">Starts</dt>
              <dd className="mt-1 font-medium text-white">{formatDateShort(tournament.startsAt) ?? 'TBA'}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">Ends</dt>
              <dd className="mt-1 font-medium text-white">{formatDateShort(tournament.endsAt) ?? 'TBA'}</dd>
            </div>
          </dl>
          {tournament.formatSummary && (
            <div className="border-t border-white/10 px-5 py-3.5 text-sm text-white/80">
              <span className="mr-2 font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                Format:
              </span>
              {tournament.formatSummary}
            </div>
          )}
        </section>

        <StageTracker
          stages={tournament.stages}
          tournamentStatus={tournament.status}
          activeStageName={activeStage}
        />

        {/* Stage tabs (no redundant "All stages" button) */}
        {tournament.stages.length > 1 && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {tournament.stages.map((st) => {
              const isSelected = activeStage === st.name
              return (
                <Link
                  key={st.id}
                  href={tournamentProfileHref(gameSlug, tournament.slug, st.name)}
                  className={`inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-bold transition sm:text-sm ${
                    isSelected
                      ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                      : 'border-white/15 bg-[#0B0814]/70 text-white/80 hover:border-[#8E5CF6]/60 hover:text-white'
                  }`}
                >
                  {st.name}
                </Link>
              )
            })}
          </div>
        )}

        {/* Full-width main tournament engine (zero sidebar squeezing!) */}
        <div className="min-w-0 space-y-6">
          {tournament.engineType === 'battle_royale' && (
            <BattleRoyaleEngine
              gameSlug={gameSlug}
              standings={displayedStandings}
              matches={filteredMatches}
              playerStats={tournament.playerStats}
              activeStageName={activeStage}
              qualifyCount={activeStageObj?.qualifyCount ?? null}
              advancementZones={activeStageObj?.advancementZones ?? undefined}
            />
          )}
          {tournament.engineType === 'series_bracket' && (
            <SeriesBracketEngine
              gameSlug={gameSlug}
              matches={filteredMatches}
              playerStats={tournament.playerStats}
              teamLogos={teamLogos}
            />
          )}
          {(tournament.engineType === 'moba_5v5' ||
            tournament.engineType === 'team_match') && (
            <div className="space-y-6">
              <TeamMatchEngine
                gameSlug={gameSlug}
                matches={filteredMatches}
                playerStats={tournament.playerStats}
                teamLogos={teamLogos}
                heroIndex={heroIndex}
              />
              {filteredMatches.some(
                (m) => m.fixture?.round || m.fixture?.bracketSide
              ) && (
                <SeriesBracketEngine
                  gameSlug={gameSlug}
                  matches={filteredMatches}
                  playerStats={tournament.playerStats}
                  teamLogos={teamLogos}
                />
              )}
            </div>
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
              standings={displayedStandings}
            />
          )}

          {tournament.galleryUrls.length > 0 && (
            <section aria-label="Tournament gallery" className="space-y-3">
              <h2 className="font-heading text-xl font-bold text-white">
                Gallery
              </h2>
              <GalleryLightbox
                images={tournament.galleryUrls}
                title={tournament.name}
              />
            </section>
          )}
        </div>

        {/* Full-width Participating Teams Grid (relocated out of cramped sidebar) */}
        <section
          aria-label="Participating teams"
          className="rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white backdrop-blur-xl"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-mono text-xs font-bold tracking-[0.18em] text-[#C4A8FF] uppercase">
              Participating Teams ({displayedParticipants.length})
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
          {displayedParticipants.length === 0 ? (
            <p className="mt-2 text-xs text-white/60">
              Teams will be listed once confirmed.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
              {displayedParticipants.map((p) => (
                <Link
                  key={p.id}
                  href={
                    p.teamSlug
                      ? teamProfileHref(gameSlug, p.teamSlug)
                      : `/${gameSlug}/teams`
                  }
                  className="flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] p-2.5 text-xs font-semibold text-white transition hover:border-[#8E5CF6]/60 hover:bg-white/[0.08]"
                >
                  <div className="h-7 w-7 shrink-0 overflow-hidden rounded-md border border-white/15 bg-[#120926] p-0.5">
                    <Media
                      src={p.teamLogoUrl}
                      alt={p.teamName}
                      fallbackText={p.teamTag || p.teamName}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-contain"
                      rounded="none"
                    />
                  </div>
                  <span className="truncate">{p.teamName}</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <CreditsBar credits={credits} />
      </div>
    </div>
  )
}
