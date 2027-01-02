import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ShareButton } from '@/components/ui/ShareButton'
import {
  cachedCodexByGame,
  cachedEntityCredits,
  cachedTournamentDetail,
  cachedShellData,
} from '@/lib/cache'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { SuggestDataButton } from '@/components/contribute/SuggestDataModal'
import { Media } from '@/components/ui/Media'
import { StageTracker } from '@/components/tournament/StageTracker'
import { Trophy } from 'lucide-react'
import { GalleryLightbox } from '@/components/ui/GalleryLightbox'
import { BattleRoyaleEngine } from '@/components/tournament/engines/BattleRoyaleEngine'
import { SeriesBracketEngine } from '@/components/tournament/engines/SeriesBracketEngine'
import { TeamMatchEngine } from '@/components/tournament/engines/TeamMatchEngine'
import { Solo1v1Engine } from '@/components/tournament/engines/Solo1v1Engine'
import { LeaguePointsEngine } from '@/components/tournament/engines/LeaguePointsEngine'
import { formatDateRange, formatPrizePool } from '@/lib/format'
import { getGameCardTheme } from '@/lib/game-theme'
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
  const champion = tournament.participants.find((p) => p.finalPlacement === 1) ?? null
  const statusKey = (tournament.status ?? '').toLowerCase().trim()
  const isLive = statusKey === 'live' || statusKey === 'ongoing'
  const statusBadgeClass = isLive
    ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
    : statusKey === 'upcoming'
      ? 'border-amber-400/30 bg-amber-400/10 text-amber-300'
      : 'border-white/[0.1] bg-white/[0.04] text-[#9CA3AF]'
  const statusLabel = isLive
    ? 'LIVE'
    : tournament.status
      ? tournament.status.toUpperCase()
      : 'UPCOMING'

  const hasCustomBanner =
    Boolean(tournament.bannerUrl) && tournament.bannerUrl !== '/hero-banner.webp'

  const gameTheme = getGameCardTheme(gameSlug)
  // Always use the curated matte game-world backdrop when a tournament lacks its own banner
  // (avoids unrelated promo/contributor banners stored in games.banner_url leaking onto events)
  const fallbackBackdrop = gameTheme.backdrop

  const hasBroadcastTelemetry =
    tournament.peakViewers > 0 ||
    tournament.avgViewers > 0 ||
    tournament.hoursWatched > 0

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
    <div className="min-h-screen w-full bg-[#07060B] text-white">
      <div className="mx-auto w-full max-w-[1600px] px-3.5 pt-4 pb-12 sm:px-6 sm:pt-5 lg:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />

        <div className="mb-3 [&_a]:text-[#C4B5FD] [&_a]:hover:text-white [&_span]:text-[#9CA3AF]">
          <Breadcrumbs
            items={[
              { label: gameName, href: `/${gameSlug}` },
              { label: 'Tournaments', href: `/${gameSlug}/tournaments` },
              { label: tournament.shortName || tournament.name },
            ]}
          />
        </div>

        {/* Unified Matte Obsidian Tournament Hero (zero duplicate fields) */}
        <header className={`mb-5 overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] bg-[#0B0B10] text-white sm:mb-6 ${gameTheme.topRailClass}`}>
          {/* Top Visual Banner — full uncropped artwork centered over ambient fill */}
          <div className="relative h-[180px] w-full overflow-hidden border-b border-white/[0.08] bg-[#111115] sm:h-[240px] md:h-[290px]">
            {hasCustomBanner ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tournament.bannerUrl!}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-2xl"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tournament.bannerUrl!}
                  alt={`${tournament.name} banner`}
                  className="relative z-10 h-full w-full object-contain object-center"
                />
              </>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fallbackBackdrop}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover object-center opacity-70"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(110deg, rgba(11,11,16,0.92) 0%, rgba(11,11,16,0.52) 55%, ${gameTheme.washRgba} 100%)`,
                  }}
                />
                {tournament.logoUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={tournament.logoUrl}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute right-6 top-1/2 h-32 w-32 -translate-y-1/2 object-contain opacity-[0.18] sm:right-12 sm:h-48 sm:w-48"
                  />
                )}
              </>
            )}

            {/* Matte gradient fade into hero body */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B10] via-[#0B0B10]/55 to-[#0B0B10]/20"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0B10]/85 via-transparent to-transparent"
            />

            {/* Clean generic editorial winner / leader tag */}
            {(tournament.status === 'completed' ? champion : leader) && (
              <div className="pointer-events-none absolute right-3.5 top-3.5 z-20 sm:right-5 sm:top-4">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#0B0B10]/90 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.12em] text-zinc-100 uppercase backdrop-blur-sm">
                  <Trophy className="h-3 w-3 text-zinc-300" aria-hidden="true" />
                  {tournament.status === 'completed' && champion
                    ? `Winner · ${champion.teamName}`
                    : `Leader · ${leader}`}
                </span>
              </div>
            )}
          </div>

          {/* Identity Row — Tournament Title Printed ONCE */}
          <div className="relative -mt-10 px-4 pb-5 sm:-mt-12 sm:px-6 sm:pb-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-3.5 sm:gap-5">
                <div className="h-16 w-16 shrink-0 sm:h-24 sm:w-24">
                  <Media
                    src={tournament.logoUrl || tournament.bannerUrl}
                    alt={tournament.name}
                    fallbackText={tournament.shortName || tournament.name}
                    priority
                    className="h-full w-full"
                    imgClassName="h-full w-full object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.75)]"
                    rounded="lg"
                  />
                </div>
                <div className="min-w-0 pb-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.12em] uppercase ${statusBadgeClass}`}
                    >
                      {isLive && (
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                      )}
                      {statusLabel}
                    </span>
                    <span className="rounded-md border border-white/[0.1] bg-[#15151A] px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.12em] text-[#C4B5FD] uppercase">
                      {tournament.tier}
                    </span>
                    {tournament.editionYear && (
                      <span className="rounded-md border border-white/[0.08] bg-[#15151A] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#9CA3AF] tabular-nums">
                        {tournament.editionYear}
                      </span>
                    )}
                    {tournament.verifiedLocked && (
                      <span className="inline-flex items-center rounded-full border border-[#C4B5FD]/30 bg-[#C4B5FD]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.12em] text-[#C4B5FD] uppercase">
                        Finalised
                      </span>
                    )}
                  </div>
                  <h1 className="mt-2 font-heading text-2xl font-black uppercase leading-[1.05] tracking-tight text-white sm:text-3xl lg:text-4xl">
                    {tournament.name}
                  </h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <ShareButton title={tournament.name} size="sm" />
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
          </div>

          {/* Unified Specs Strip — Full Uncropped Schedule, Location & Organizer */}
          <dl className="grid grid-cols-2 border-t border-white/[0.08] bg-[#111115] sm:grid-cols-3 lg:grid-cols-[0.95fr_0.55fr_1.45fr_1.35fr_1.1fr_0.65fr]">
            <div className="border-r border-b border-white/[0.08] px-4 py-3.5 sm:px-5 lg:border-b-0">
              <dt className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Prize Pool
              </dt>
              <dd className="mt-1 font-mono text-base font-black text-emerald-400 tabular-nums sm:text-lg">
                {prize || 'TBA'}
              </dd>
            </div>
            <div className="border-b border-white/[0.08] px-4 py-3.5 sm:border-r sm:px-5 lg:border-b-0">
              <dt className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Teams
              </dt>
              <dd className="mt-1 font-mono text-base font-black text-white tabular-nums sm:text-lg">
                {tournament.participants.length || 'TBA'}
              </dd>
            </div>
            <div className="border-r border-b border-white/[0.08] px-4 py-3.5 sm:border-r-0 sm:px-5 lg:border-r lg:border-b-0">
              <dt className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Schedule
              </dt>
              <dd className="mt-1 font-mono text-xs font-bold leading-snug text-[#D4D4D8] tabular-nums sm:text-[13px]">
                {dateRange || 'Dates TBA'}
              </dd>
            </div>
            <div className="border-b border-white/[0.08] px-4 py-3.5 sm:border-r sm:px-5 lg:border-b-0">
              <dt className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Location
              </dt>
              <dd className="mt-1 font-heading text-sm font-bold leading-snug text-white uppercase">
                {tournament.venue || tournament.region || 'TBA'}
              </dd>
              {tournament.venue && tournament.region && (
                <p className="mt-0.5 font-mono text-[10px] text-[#9CA3AF]">
                  {tournament.region}
                </p>
              )}
            </div>
            <div className="border-r border-white/[0.08] px-4 py-3.5 sm:px-5">
              <dt className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Organizer
              </dt>
              <dd className="mt-1 font-heading text-sm font-bold leading-snug text-white">
                {tournament.organizer || 'TBA'}
              </dd>
            </div>
            <div className="px-4 py-3.5 sm:px-5">
              <dt className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Game
              </dt>
              <dd className="mt-1 font-heading text-sm font-bold text-white">
                <Link href={`/${gameSlug}`} className="text-[#C4B5FD] hover:text-white hover:underline">
                  {gameName}
                </Link>
              </dd>
            </div>
          </dl>

          {/* Optional Broadcast Viewership Telemetry Row */}
          {hasBroadcastTelemetry && (
            <div className="grid grid-cols-2 gap-3 border-t border-white/[0.08] bg-[#15151A] px-4 py-3 sm:grid-cols-4 sm:gap-4 sm:px-5">
              <div>
                <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  Peak Viewers
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-white tabular-nums sm:text-base">
                  {tournament.peakViewers > 0 ? tournament.peakViewers.toLocaleString('en-US') : '—'}
                </p>
              </div>
              <div>
                <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  Avg Viewers
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#D4D4D8] tabular-nums sm:text-base">
                  {tournament.avgViewers > 0 ? tournament.avgViewers.toLocaleString('en-US') : '—'}
                </p>
              </div>
              <div>
                <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  Hours Watched
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#C4B5FD] tabular-nums sm:text-base">
                  {tournament.hoursWatched > 0 ? `${tournament.hoursWatched.toLocaleString('en-US')}h` : '—'}
                </p>
              </div>
              <div>
                <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  Airtime
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#D4D4D8] tabular-nums sm:text-base">
                  {tournament.airtimeMinutes > 0
                    ? `${Math.floor(tournament.airtimeMinutes / 60)}h ${tournament.airtimeMinutes % 60}m`
                    : '—'}
                  {tournament.viewershipSource ? (
                    <span className="ml-2 text-[9px] font-semibold text-[#9CA3AF] uppercase">
                      · {tournament.viewershipSource}
                    </span>
                  ) : null}
                </p>
              </div>
            </div>
          )}

          {/* Optional Format Summary Drawer */}
          {tournament.formatSummary && (
            <div className="border-t border-white/[0.08] bg-[#0B0B10] px-4 py-3 text-xs leading-relaxed text-[#D4D4D8] sm:px-5 sm:py-3.5 sm:text-sm">
              <span className="mr-2 font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Format:
              </span>
              {tournament.formatSummary}
            </div>
          )}
        </header>

        <div className="space-y-5 sm:space-y-6">

          <StageTracker
            stages={tournament.stages}
            tournamentStatus={tournament.status}
            activeStageName={activeStage}
          />

          {/* Stage tabs */}
          {tournament.stages.length > 1 && (
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {tournament.stages.map((st) => {
                const isSelected = activeStage === st.name
                return (
                  <Link
                    key={st.id}
                    href={tournamentProfileHref(gameSlug, tournament.slug, st.name)}
                    className={`inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-bold tracking-wide transition sm:px-4 sm:py-2 sm:text-sm ${
                      isSelected
                        ? 'border-[#C4B5FD]/45 bg-[#C4B5FD]/15 text-white'
                        : 'border-white/[0.08] bg-[#111115] text-[#9CA3AF] hover:border-white/[0.2] hover:bg-[#15151A] hover:text-white'
                    }`}
                  >
                    {st.name}
                  </Link>
                )
              })}
            </div>
          )}

          {/* Full-width main tournament engine */}
          <div className="min-w-0 space-y-5 overflow-x-auto sm:space-y-6">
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
              <div className="space-y-5 sm:space-y-6">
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
                <h2 className="font-heading text-lg font-black uppercase tracking-tight text-white sm:text-xl">
                  Gallery
                </h2>
                <GalleryLightbox
                  images={tournament.galleryUrls}
                  title={tournament.name}
                />
              </section>
            )}
          </div>

          {/* Full-width Participating Teams Grid */}
          <section
            aria-label="Participating teams"
            className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-3.5 py-2.5 sm:px-5 sm:py-3">
              <h2 className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase tabular-nums">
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
            <div className="p-3.5 sm:p-5">
              {displayedParticipants.length === 0 ? (
                <p className="text-xs text-[#9CA3AF]">
                  Teams will be listed once confirmed.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
                  {displayedParticipants.map((p) => (
                    <Link
                      key={p.id}
                      href={
                        p.teamSlug
                          ? teamProfileHref(gameSlug, p.teamSlug)
                          : `/${gameSlug}/teams`
                      }
                      className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#15151A]/60 p-2.5 text-xs font-semibold text-white transition hover:border-white/[0.2] hover:bg-[#15151A]"
                    >
                      <div className="h-7 w-7 shrink-0">
                        <Media
                          src={p.teamLogoUrl}
                          alt={p.teamName}
                          fallbackText={p.teamTag || p.teamName}
                          className="h-full w-full"
                          imgClassName="h-full w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
                          rounded="none"
                        />
                      </div>
                      <span className="truncate">{p.teamName}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>

          <CreditsBar credits={credits} />
        </div>
      </div>
    </div>
  )
}
