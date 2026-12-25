import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Crown, ExternalLink, Shield, Sparkles, Trophy, Crosshair } from 'lucide-react'
import {
  cachedPlayerProfile,
  cachedEntityCredits,
  cachedShellData,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { InShort } from '@/components/wiki/InShort'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { Term } from '@/components/ui/Term'
import { HowItWorks } from '@/components/ui/HowItWorks'
import { EmptyState } from '@/components/ui/EmptyState'
import { GalleryLightbox } from '@/components/ui/GalleryLightbox'
import { CopySensitivityButton } from '@/components/player/CopySensitivityButton'
import { SuggestDataButton } from '@/components/contribute/SuggestDataModal'
import { formatDateShort, formatPrizePool } from '@/lib/format'
import { teamProfileHref, tournamentProfileHref } from '@/lib/profile-hrefs'

const SOCIAL_ICON_PATHS: Record<string, string> = {
  instagram: '/social-icons/instagram.svg',
  youtube: '/social-icons/youtube.svg',
  x: '/social-icons/x.svg',
  twitter: '/social-icons/x.svg',
  twitch: '/social-icons/twitch.svg',
  kick: '/social-icons/kick.svg',
  liquipedia: '/social-icons/liquipedia.svg',
}

function computeAge(dob: string | null | undefined): string | null {
  if (!dob) return null
  const d = new Date(dob)
  if (Number.isNaN(d.getTime())) return dob
  const ageDiff = Date.now() - d.getTime()
  const age = Math.floor(ageDiff / (365.25 * 24 * 60 * 60 * 1000))
  return `${formatDateShort(dob) ?? dob} (age ${age})`
}

export default async function PlayerProfileContent({
  gameSlug,
  slug,
}: {
  gameSlug: string
  slug: string
}) {
  const [player, shell] = await Promise.all([
    cachedPlayerProfile(gameSlug, slug),
    cachedShellData(),
  ])

  if (!player) notFound()

  const credits = await cachedEntityCredits('player', player.id)
  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()
  const titlesCount = player.tournamentStats.filter(
    (s) => s.teamPlacement === 1
  ).length

  const bestPlacement = player.tournamentStats.reduce<number | null>(
    (best, s) => {
      if (!s.teamPlacement) return best
      return best === null ? s.teamPlacement : Math.min(best, s.teamPlacement)
    },
    null
  )
  const bestFinish = bestPlacement ? `#${bestPlacement}` : '—'

  const gear = player.gearConfig ?? {}
  const hasGear = Boolean(
    gear.device ||
      gear.controlLayout ||
      gear.gyroSensitivity ||
      gear.sensitivityCode ||
      gear.mouse ||
      gear.dpi ||
      gear.crosshairCode ||
      gear.resolution
  )

  const currentTenures = player.tenures.filter((t) => t.isCurrent)

  const sections = [
    { id: 'overview', label: 'Overview' },
    { id: 'career', label: 'Career & Orgs' },
    { id: 'results', label: 'Tournament Results' },
    { id: 'gear', label: 'Gear & Sensitivity' },
    ...(player.galleryUrls.length > 0
      ? [{ id: 'gallery', label: 'Gallery' }]
      : []),
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: player.realName || player.ign,
    alternateName: player.ign,
    nationality: player.nationality,
    jobTitle: `${gameName} Esports Player (${player.role})`,
    ...(player.photoUrl ? { image: player.photoUrl } : {}),
  }

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Purple Esports Gamer Silhouette.png" />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: 'Players', href: '/players' },
            { label: gameName, href: `/${gameSlug}/players` },
            { label: player.ign },
          ]}
        />
      </div>

      {/* 1. PRO ATHLETE HERO DOSSIER (Image + Identity + Active Orgs + Key Stats) */}
      <section
        aria-label="Player dossier"
        className="overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/65 p-6 text-white shadow-2xl backdrop-blur-xl sm:p-8"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Portrait + Core Identity + Active Org Showcase */}
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="relative mx-auto h-44 w-36 shrink-0 overflow-hidden rounded-2xl border border-white/25 bg-[#120926] shadow-xl sm:mx-0 sm:h-52 sm:w-44">
              <Media
                src={player.photoUrl}
                alt={player.ign}
                fallbackText={player.ign}
                priority
                className="h-full w-full"
                imgClassName="h-full w-full object-cover object-top"
                rounded="none"
              />
            </div>

            <div className="min-w-0 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
                  {gameName}
                </span>
                <StatusPill status={player.status} />
                <span className="rounded-md border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                  <Term term={player.role}>{player.role}</Term>
                </span>
              </div>

              <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                {player.ign}
              </h1>

              <p className="mt-1.5 text-sm text-white/80">
                {[
                  player.realName,
                  player.nationality,
                  computeAge(player.dateOfBirth),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>

              {/* Active Organizations / Team Badges */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
                {currentTenures.length > 0 ? (
                  currentTenures.map((ten) => (
                    <Link
                      key={ten.id}
                      href={ten.orgSlug ? `/orgs/${ten.orgSlug}` : '/orgs'}
                      className="inline-flex items-center gap-2.5 rounded-xl border border-[#8E5CF6]/45 bg-[#5B2FA3]/25 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#C4A8FF] hover:bg-[#5B2FA3]/45"
                    >
                      <Shield className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
                      <span>{ten.orgName}</span>
                      <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[10px] text-[#C4A8FF] uppercase">
                        {ten.tenureType}
                      </span>
                    </Link>
                  ))
                ) : player.currentOrg ? (
                  <Link
                    href={`/orgs/${player.currentOrg.slug}`}
                    className="inline-flex items-center gap-2.5 rounded-xl border border-[#8E5CF6]/45 bg-[#5B2FA3]/25 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#C4A8FF] hover:bg-[#5B2FA3]/45"
                  >
                    <Shield className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
                    <span>{player.currentOrg.name}</span>
                  </Link>
                ) : player.teamName ? (
                  <Link
                    href={teamProfileHref(
                      gameSlug,
                      player.teamName.toLowerCase().replace(/\s+/g, '-')
                    )}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white"
                  >
                    <Shield className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
                    <span>{player.teamName}</span>
                  </Link>
                ) : (
                  <span className="inline-flex items-center rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-xs text-white/70">
                    Free Agent
                  </span>
                )}

                {player.linkedCreator && (
                  <Link
                    href={`/creators/${player.linkedCreator.slug}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/25 hover:text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>{player.linkedCreator.category} Profile</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}

                {player.leadershipRoles?.map((lr) => (
                  <Link
                    key={`${lr.orgId}-${lr.role}`}
                    href={`/orgs/${lr.orgSlug}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/25 hover:text-white"
                  >
                    <Crown className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>
                      {lr.role} · {lr.orgName}
                    </span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                ))}
              </div>

              {/* Social Links + Suggest Edit */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                {player.socials &&
                  Object.entries(player.socials).map(([platform, rawUrl]) => {
                    const url = typeof rawUrl === 'string' ? rawUrl : ''
                    if (!url) return null
                    const iconPath = SOCIAL_ICON_PATHS[platform.toLowerCase()]
                    return (
                      <a
                        key={platform}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${platform} profile`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/90 transition hover:border-[#A855F7] hover:bg-white/20"
                      >
                        {iconPath ? (
                          <span
                            aria-hidden="true"
                            className="h-4 w-4 bg-current"
                            style={{
                              maskImage: `url("${iconPath}")`,
                              maskPosition: 'center',
                              maskRepeat: 'no-repeat',
                              maskSize: 'contain',
                              WebkitMaskImage: `url("${iconPath}")`,
                              WebkitMaskPosition: 'center',
                              WebkitMaskRepeat: 'no-repeat',
                              WebkitMaskSize: 'contain',
                            }}
                          />
                        ) : (
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </a>
                    )
                  })}
                <SuggestDataButton
                  entityType="player"
                  entityId={player.id}
                  entitySlug={player.slug}
                  entityName={player.ign}
                  gameSlug={gameSlug}
                  baseSnapshot={{
                    realName: player.realName ?? '',
                    nationality: player.nationality,
                    role: player.role,
                    device: gear.device ?? '',
                    sensitivityCode: gear.sensitivityCode ?? '',
                    instagram: player.socials?.instagram ?? '',
                    youtube: player.socials?.youtube ?? '',
                  }}
                  variant="compact"
                />
              </div>
            </div>
          </div>

          {/* Right: 4 Compact Telemetry Stat Tiles */}
          <div className="grid grid-cols-2 gap-3 lg:w-[320px] lg:shrink-0">
            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                Elims
              </div>
              <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-white">
                {player.totalElims.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                Matches
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-white">
                {player.matchesPlayed.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                Titles
              </div>
              <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-white">
                {titlesCount}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                Best Finish
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-amber-300">
                {bestFinish}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Section Jump Pill Bar */}
      <nav
        aria-label="Profile sections"
        className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-1"
      >
        {sections.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="inline-flex shrink-0 items-center rounded-full border border-white/15 bg-[#0B0814]/55 px-4 py-2 font-mono text-xs font-bold text-white/85 backdrop-blur-md transition hover:border-[#A855F7] hover:bg-[#5B2FA3] hover:text-white"
          >
            {s.label}
          </a>
        ))}
      </nav>

      {/* 3. Asymmetric 2-Column Body */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-start">
        {/* Left Column: Overview + Results + Gear */}
        <div className="min-w-0 space-y-6">
          <section id="overview" className="scroll-mt-24 space-y-4">
            <InShort
              variant="dark"
              clauses={[
                (() => {
                  const nat =
                    player.nationality.toLowerCase() === 'india'
                      ? 'Indian'
                      : player.nationality
                  const article = /^[aeiou]/i.test(nat) ? 'an' : 'a'
                  return `${player.ign}${player.realName ? ` (${player.realName})` : ''} is ${article} ${nat} ${gameName} ${player.role}.`
                })(),
                player.teamName
                  ? `Currently plays for ${player.teamName}.`
                  : null,
                player.totalElims > 0
                  ? `Recorded ${player.totalElims.toLocaleString()} eliminations across ${player.matchesPlayed} matches.`
                  : null,
                titlesCount > 0
                  ? `Won ${titlesCount} tournament title${titlesCount > 1 ? 's' : ''}.`
                  : null,
              ]}
            />

            {player.bio && (
              <div className="rounded-2xl border border-white/15 bg-[#0B0814]/55 p-6 backdrop-blur-xl">
                <p className="font-mono text-[10px] font-bold tracking-widest text-[#C4A8FF] uppercase">
                  Player Bio
                </p>
                <p className="mt-2 leading-relaxed text-[#E8E2F5]">{player.bio}</p>
              </div>
            )}
          </section>

          {/* Tournament Results */}
          <section id="results" className="scroll-mt-24 space-y-3">
            <h2 className="font-heading text-xl font-extrabold text-white">
              Tournament Results
            </h2>
            {player.tournamentStats.length === 0 ? (
              <EmptyState
                title="No tournament results yet"
                description="Tournament placements and stats will appear here."
                actionLabel={`Browse ${gameName} tournaments`}
                actionHref={`/${gameSlug}/tournaments`}
              />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-white/15 bg-[#0B0814]/55 backdrop-blur-xl">
                <table className="w-full border-collapse text-left text-sm text-white">
                  <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold uppercase tracking-wider text-[#C4A8FF]">
                    <tr>
                      <th className="px-4 py-3">Tournament</th>
                      <th className="px-4 py-3">Finish</th>
                      <th className="px-4 py-3 text-right">Elims</th>
                      <th className="px-4 py-3 text-right">Prize</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {player.tournamentStats.map((st) => (
                      <tr key={st.id} className="hover:bg-white/[0.04]">
                        <td className="px-4 py-3 font-semibold text-white">
                          {st.tournamentSlug ? (
                            <Link
                              href={tournamentProfileHref(
                                gameSlug,
                                st.tournamentSlug
                              )}
                              className="hover:text-[#C4A8FF] hover:underline"
                            >
                              {st.tournamentName}
                            </Link>
                          ) : (
                            st.tournamentName
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          {st.teamPlacement ? (
                            <span
                              className={`inline-flex rounded-md px-2 py-0.5 text-xs font-extrabold ${
                                st.teamPlacement === 1
                                  ? 'bg-amber-400 text-[#190D33]'
                                  : st.teamPlacement <= 3
                                    ? 'bg-white/15 text-amber-200'
                                    : 'text-white/80'
                              }`}
                            >
                              #{st.teamPlacement}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                          {st.elims}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-white/75">
                          {formatPrizePool(st.prizeShareInr) ?? '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Gear & settings */}
          <section id="gear" className="scroll-mt-24 space-y-3">
            <h2 className="font-heading text-xl font-extrabold text-white">
              Gear &amp; Sensitivity
            </h2>
            <HowItWorks title="About sensitivity codes">
              Sensitivity codes let you import a player&apos;s exact aim and{' '}
              <Term term="Gyroscope">gyroscope</Term> layout inside the game.
              Treat them as a starting point and adjust for your own screen size.
            </HowItWorks>

            {!hasGear ? (
              <EmptyState
                title="No gear or settings listed"
                description="Device and sensitivity settings haven't been added for this player yet."
                actionLabel="Submit an update"
                actionHref="/submit"
              />
            ) : (
              <div className="rounded-2xl border border-white/15 bg-[#0B0814]/55 p-5 text-white backdrop-blur-xl">
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {gear.device && (
                    <div>
                      <dt className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                        Device
                      </dt>
                      <dd className="mt-0.5 text-sm font-bold text-white">
                        {gear.device}
                      </dd>
                    </div>
                  )}
                  {gear.controlLayout && (
                    <div>
                      <dt className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                        Control layout
                      </dt>
                      <dd className="mt-0.5 text-sm font-bold text-white">
                        {gear.controlLayout}
                      </dd>
                    </div>
                  )}
                  {gear.gyroSensitivity && (
                    <div>
                      <dt className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                        Gyro sensitivity
                      </dt>
                      <dd className="mt-0.5 font-mono text-sm font-bold text-white">
                        {gear.gyroSensitivity}
                      </dd>
                    </div>
                  )}
                  {gear.mouse && (
                    <div>
                      <dt className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                        Mouse
                      </dt>
                      <dd className="mt-0.5 text-sm font-bold text-white">
                        {gear.mouse}
                      </dd>
                    </div>
                  )}
                  {gear.dpi && (
                    <div>
                      <dt className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                        DPI
                      </dt>
                      <dd className="mt-0.5 font-mono text-sm font-bold text-white">
                        {gear.dpi}
                      </dd>
                    </div>
                  )}
                  {gear.resolution && (
                    <div>
                      <dt className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                        Resolution
                      </dt>
                      <dd className="mt-0.5 font-mono text-sm font-bold text-white">
                        {gear.resolution}
                      </dd>
                    </div>
                  )}
                </dl>

                {gear.sensitivityCode && (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/5 p-3.5">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                        Sensitivity code
                      </p>
                      <p className="truncate font-mono text-sm font-bold text-white">
                        {gear.sensitivityCode}
                      </p>
                    </div>
                    <CopySensitivityButton code={gear.sensitivityCode} />
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Career & Org History + Gallery */}
        <aside className="space-y-6">
          <section id="career" className="scroll-mt-24 space-y-3">
            <h2 className="font-heading text-xl font-extrabold text-white">
              Career &amp; Org History
            </h2>
            {player.tenures.length === 0 ? (
              <EmptyState
                title="No roster history recorded"
                description="Past and current teams will appear here once added."
                actionLabel={`All ${gameName} players`}
                actionHref={`/${gameSlug}/players`}
              />
            ) : (
              <div className="rounded-2xl border border-white/15 bg-[#0B0814]/55 p-5 backdrop-blur-xl">
                <ol className="relative space-y-5 border-l-2 border-white/15 pl-5">
                  {player.tenures.map((ten) => (
                    <li key={ten.id} className="relative">
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-[#0B0814] ${
                          ten.isCurrent ? 'bg-[#A855F7]' : 'bg-white/35'
                        }`}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {ten.orgSlug ? (
                            <Link
                              href={`/orgs/${ten.orgSlug}`}
                              className="font-heading font-bold text-white hover:text-[#C4A8FF] hover:underline"
                            >
                              {ten.orgName}
                            </Link>
                          ) : (
                            <span className="font-heading font-bold text-white">
                              {ten.orgName}
                            </span>
                          )}
                          {ten.isCurrent && (
                            <span className="rounded-full bg-[#6D28D9] px-2 py-0.5 font-mono text-[10px] font-bold text-white uppercase">
                              Active
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[11px] text-white/65">
                          {formatDateShort(ten.joinedAt)} –{' '}
                          {ten.leftAt ? formatDateShort(ten.leftAt) : 'Present'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#C4A8FF]">
                        {ten.role} ·{' '}
                        <span className="capitalize">{ten.tenureType}</span>
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>

          {player.galleryUrls.length > 0 && (
            <section id="gallery" className="scroll-mt-24 space-y-3">
              <h2 className="font-heading text-xl font-extrabold text-white">
                Gallery
              </h2>
              <GalleryLightbox images={player.galleryUrls} title={player.ign} />
            </section>
          )}

          <CreditsBar credits={credits} />
        </aside>
      </div>
    </div>
  )
}
