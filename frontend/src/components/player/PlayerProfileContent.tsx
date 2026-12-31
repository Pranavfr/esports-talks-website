import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ExternalLink, Shield } from 'lucide-react'
import {
  cachedPlayerProfile,
  cachedEntityCredits,
  cachedShellData,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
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
import { isNonElimGame } from '@/lib/player-profile'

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
  const nonElim = isNonElimGame(gameSlug)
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
  const achievements = player.achievements ?? []

  const sections = [
    ...(player.bio ? [{ id: 'overview', label: 'Bio' }] : []),
    { id: 'career', label: `Career (${player.tenures.length})` },
    ...(achievements.length > 0
      ? [{ id: 'achievements', label: `Awards (${achievements.length})` }]
      : []),
    { id: 'results', label: `Results (${player.tournamentStats.length})` },
    ...(!nonElim || hasGear ? [{ id: 'gear', label: 'Gear & Settings' }] : []),
    ...(player.galleryUrls.length > 0
      ? [{ id: 'gallery', label: `Gallery (${player.galleryUrls.length})` }]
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
    <div className="min-h-screen bg-[#07060B] pb-14 text-white sm:pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />

      {/* 1. MATTE OBSIDIAN EDITORIAL HERO */}
      <section
        aria-label="Player dossier"
        className="relative overflow-hidden border-b border-white/[0.08] bg-[#0B0B10] pt-20 pb-0 sm:pt-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C4B5FD]/80 to-transparent"
        />

        <div className="mx-auto w-full max-w-[1600px] px-3.5 sm:px-6 lg:px-8">
          <div className="mb-4 [&_a]:text-[#A1A1AA] [&_a:hover]:text-white [&_span]:text-[#71717A] sm:mb-5">
            <Breadcrumbs
              items={[
                { label: 'Players', href: '/players' },
                { label: gameName, href: `/${gameSlug}/players` },
                { label: player.ign },
              ]}
            />
          </div>

          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-end sm:gap-8 lg:gap-10">
            {/* Portrait Frame */}
            <div className="relative h-32 w-28 shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-[#111115] sm:h-44 sm:w-36 lg:h-52 lg:w-44">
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

            {/* Identity & Affiliations */}
            <div className="min-w-0 flex-1 pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
                  {gameObj?.logoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={gameObj.logoUrl}
                      alt={gameName}
                      className="h-4 w-4 object-contain"
                    />
                  )}
                  {gameName}
                </span>
                <span className="text-white/20" aria-hidden="true">
                  /
                </span>
                <StatusPill status={player.status} />
                {player.role && (
                  <span className="rounded border border-white/[0.1] bg-[#15151A] px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#D4D4D8] uppercase">
                    <Term term={player.role}>{player.role}</Term>
                  </span>
                )}
              </div>

              <h1 className="mt-2 font-heading text-3xl leading-[1.02] font-black tracking-tight text-white uppercase sm:text-5xl xl:text-[58px]">
                {player.ign}
              </h1>

              {(player.realName || player.nationality || player.dateOfBirth) && (
                <p className="mt-2 font-mono text-xs text-[#A1A1AA] tabular-nums sm:text-sm">
                  {[
                    player.realName,
                    player.nationality,
                    computeAge(player.dateOfBirth),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}

              {/* Active Organizations + Creator / Leadership Cross-Links */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {currentTenures.length > 0 ? (
                  currentTenures.map((ten) => (
                    <Link
                      key={ten.id}
                      href={ten.orgSlug ? `/orgs/${ten.orgSlug}` : '/orgs'}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#111115] px-3 py-1.5 text-xs font-bold text-white transition hover:border-[#C4B5FD]/45 hover:bg-[#15151A]"
                    >
                      <Shield
                        className="h-3.5 w-3.5 text-[#C4B5FD]"
                        aria-hidden="true"
                      />
                      <span>{ten.orgName}</span>
                      <span className="border-l border-white/[0.1] pl-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#9CA3AF] uppercase">
                        {ten.tenureType}
                      </span>
                    </Link>
                  ))
                ) : player.currentOrg ? (
                  <Link
                    href={`/orgs/${player.currentOrg.slug}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#111115] px-3 py-1.5 text-xs font-bold text-white transition hover:border-[#C4B5FD]/45 hover:bg-[#15151A]"
                  >
                    {player.currentOrg.logoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={player.currentOrg.logoUrl}
                        alt={player.currentOrg.name}
                        className="h-4 w-4 object-contain"
                      />
                    ) : (
                      <Shield
                        className="h-3.5 w-3.5 text-[#C4B5FD]"
                        aria-hidden="true"
                      />
                    )}
                    <span>{player.currentOrg.name}</span>
                  </Link>
                ) : player.teamName ? (
                  'teamSlug' in player &&
                  typeof player.teamSlug === 'string' &&
                  player.teamSlug ? (
                    <Link
                      href={teamProfileHref(gameSlug, player.teamSlug)}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#111115] px-3 py-1.5 text-xs font-bold text-white transition hover:border-[#C4B5FD]/45 hover:bg-[#15151A]"
                    >
                      <Shield
                        className="h-3.5 w-3.5 text-[#C4B5FD]"
                        aria-hidden="true"
                      />
                      <span>{player.teamName}</span>
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#111115] px-3 py-1.5 text-xs font-bold text-white">
                      <Shield
                        className="h-3.5 w-3.5 text-[#C4B5FD]"
                        aria-hidden="true"
                      />
                      <span>{player.teamName}</span>
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#111115] px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#9CA3AF] uppercase">
                    Free Agent
                  </span>
                )}

                {player.linkedCreator && (
                  <Link
                    href={`/creators/${player.linkedCreator.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-[#111115] px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.08em] text-amber-300 uppercase transition hover:border-amber-300/60 hover:bg-[#15151A] hover:text-amber-200"
                  >
                    <span>{player.linkedCreator.category} Profile</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}

                {player.leadershipRoles?.map((lr) => (
                  <Link
                    key={`${lr.orgId}-${lr.role}`}
                    href={`/orgs/${lr.orgSlug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-[#111115] px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.08em] text-amber-300 uppercase transition hover:border-amber-300/60 hover:bg-[#15151A] hover:text-amber-200"
                  >
                    <span>
                      {lr.role} · {lr.orgName}
                    </span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                ))}
              </div>

              {/* Social Links + Suggest Edit */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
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
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.09] bg-[#111115] text-[#A1A1AA] transition hover:border-white/[0.22] hover:bg-[#15151A] hover:text-white"
                      >
                        {iconPath ? (
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-3.5 bg-current"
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

          {/* Minimalist Divided 4-Cell Telemetry Strip */}
          <div className="mt-6 grid grid-cols-2 border-t border-white/[0.1] sm:mt-8 sm:grid-cols-4">
            {nonElim ? (
              <div className="border-r border-b border-white/[0.1] py-3.5 pr-4 sm:border-b-0 sm:py-5 sm:pr-6">
                <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  Events
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-white tabular-nums sm:text-[28px]">
                  {player.tournamentStats.length.toLocaleString()}
                </p>
              </div>
            ) : (
              <div className="border-r border-b border-white/[0.1] py-3.5 pr-4 sm:border-b-0 sm:py-5 sm:pr-6">
                <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  Elims
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-white tabular-nums sm:text-[28px]">
                  {player.totalElims.toLocaleString()}
                </p>
              </div>
            )}

            <div className="border-b border-white/[0.1] py-3.5 pl-4 sm:border-r sm:border-b-0 sm:px-6 sm:py-5">
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Matches
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-white tabular-nums sm:text-[28px]">
                {player.matchesPlayed.toLocaleString()}
              </p>
            </div>

            <div className="border-r border-white/[0.1] py-3.5 pr-4 sm:px-6 sm:py-5">
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Titles
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-white tabular-nums sm:text-[28px]">
                {titlesCount}
              </p>
            </div>

            <div className="py-3.5 pl-4 sm:py-5 sm:pl-6">
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Best Finish
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-amber-300 tabular-nums sm:text-[28px]">
                {bestFinish}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1600px] space-y-6 px-3.5 pt-5 sm:space-y-8 sm:px-6 sm:pt-7 lg:px-8">
        {/* Section Jump Navigation */}
        <nav
          aria-label="Profile sections"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
        >
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="inline-flex shrink-0 items-center rounded-lg border border-white/[0.08] bg-[#111115] px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#A1A1AA] uppercase transition hover:border-white/[0.22] hover:bg-[#15151A] hover:text-white"
            >
              {s.label}
            </a>
          ))}
        </nav>

        {/* 2. PLAYER BIO (Only if bio exists) */}
        {player.bio && (
          <section
            id="overview"
            className="scroll-mt-24 overflow-hidden rounded-xl border border-white/[0.09] bg-[#111115]"
          >
            <div className="border-b border-white/[0.08] bg-[#15151A] px-3.5 py-3 sm:px-5 sm:py-3.5">
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Dossier Overview
              </p>
              <h2 className="mt-0.5 font-heading text-base font-black tracking-tight text-white uppercase sm:text-lg">
                About {player.ign}
              </h2>
            </div>
            <div className="p-3.5 sm:p-5">
              <p className="max-w-4xl text-sm leading-relaxed text-[#D4D4D8] sm:text-[15px]">
                {player.bio}
              </p>
            </div>
          </section>
        )}

        {/* 3. CAREER & ORG HISTORY */}
        <section id="career" className="scroll-mt-24 space-y-3.5 sm:space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Roster Timeline
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                Career &amp; Org History
              </h2>
            </div>
            <span className="font-mono text-[11px] font-semibold text-[#9CA3AF] tabular-nums uppercase">
              {player.tenures.length}{' '}
              {player.tenures.length === 1 ? 'tenure' : 'tenures'}
            </span>
          </div>

          {player.tenures.length === 0 ? (
            <EmptyState
              title="No roster history recorded"
              description="Past and current teams will appear here once added."
              actionLabel={`All ${gameName} players`}
              actionHref={`/${gameSlug}/players`}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {player.tenures.map((ten) => (
                <div
                  key={ten.id}
                  className={`flex flex-col justify-between rounded-xl border bg-[#111115] p-3.5 transition hover:border-white/[0.2] sm:p-5 ${
                    ten.isCurrent
                      ? 'border-white/[0.1] border-l-2 border-l-emerald-400'
                      : 'border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {ten.orgSlug ? (
                        <Link
                          href={`/orgs/${ten.orgSlug}`}
                          className="block truncate font-heading text-base font-black tracking-tight text-white uppercase transition hover:text-[#C4B5FD]"
                        >
                          {ten.orgName}
                        </Link>
                      ) : (
                        <span className="block truncate font-heading text-base font-black tracking-tight text-white uppercase">
                          {ten.orgName}
                        </span>
                      )}
                      <p className="mt-1 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#C4B5FD] uppercase">
                        {ten.role} · {ten.tenureType}
                      </p>
                    </div>
                    {ten.isCurrent && (
                      <span className="shrink-0 rounded border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.14em] text-emerald-400 uppercase">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="mt-3 border-t border-white/[0.07] pt-2.5 font-mono text-[11px] text-[#9CA3AF] tabular-nums">
                    {formatDateShort(ten.joinedAt)} –{' '}
                    {ten.leftAt ? formatDateShort(ten.leftAt) : 'Present'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3.5 INDIVIDUAL ACHIEVEMENTS & AWARDS */}
        {achievements.length > 0 && (
          <section
            id="achievements"
            className="scroll-mt-24 space-y-3.5 sm:space-y-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.08] pb-3">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                  Honors &amp; Recognition
                </p>
                <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                  Achievements &amp; Awards
                </h2>
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#9CA3AF] tabular-nums uppercase">
                {achievements.length}{' '}
                {achievements.length === 1 ? 'award' : 'awards'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {achievements.map((ach, idx) => (
                <div
                  key={`${ach.title}-${idx}`}
                  className="flex flex-col justify-between rounded-xl border border-white/[0.08] border-l-2 border-l-amber-400/80 bg-[#111115] p-3.5 transition hover:border-white/[0.2] sm:p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      {ach.category ? (
                        <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-amber-300 uppercase">
                          {ach.category.replace(/_/g, ' ')}
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-amber-300 uppercase">
                          Award
                        </span>
                      )}
                      {ach.year && (
                        <span className="font-mono text-[11px] font-semibold text-[#9CA3AF] tabular-nums">
                          {ach.year}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 font-heading text-base font-black tracking-tight text-white uppercase">
                      {ach.title}
                    </p>
                    {(ach.tournamentName || ach.gameSlug) && (
                      <p className="mt-1 font-mono text-[11px] text-[#9CA3AF]">
                        {[ach.tournamentName, ach.gameSlug?.toUpperCase()]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                  {ach.sourceUrl && (
                    <a
                      href={ach.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex w-fit items-center gap-1 border-t border-white/[0.07] pt-2.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#C4B5FD] uppercase transition hover:text-white"
                    >
                      Source <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 4. TOURNAMENT RESULTS */}
        <section
          id="results"
          className="scroll-mt-24 overflow-hidden rounded-xl border border-white/[0.09] bg-[#111115]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-3.5 py-3 sm:px-5 sm:py-4">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Competitive Record
              </p>
              <h2 className="mt-0.5 font-heading text-lg font-black tracking-tight text-white uppercase sm:text-xl">
                Tournament Results
              </h2>
            </div>
            <span className="font-mono text-[11px] font-semibold text-[#9CA3AF] tabular-nums uppercase">
              {player.tournamentStats.length}{' '}
              {player.tournamentStats.length === 1 ? 'event' : 'events'}
            </span>
          </div>

          {player.tournamentStats.length === 0 ? (
            <div className="p-3.5 sm:p-5">
              <EmptyState
                title="No tournament results yet"
                description="Tournament placements and stats will appear here."
                actionLabel={`Browse ${gameName} tournaments`}
                actionHref={`/${gameSlug}/tournaments`}
              />
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="divide-y divide-white/[0.06] sm:hidden">
                {player.tournamentStats.map((st) => {
                  const isGold = st.teamPlacement === 1
                  const isSilver = st.teamPlacement === 2
                  const isBronze = st.teamPlacement === 3
                  return (
                    <div
                      key={st.id}
                      className={`border-l-2 p-3.5 ${
                        isGold
                          ? 'border-l-amber-400 bg-amber-500/[0.06]'
                          : isSilver
                            ? 'border-l-zinc-300 bg-white/[0.02]'
                            : isBronze
                              ? 'border-l-orange-500 bg-orange-500/[0.04]'
                              : 'border-l-transparent'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          {st.tournamentSlug ? (
                            <Link
                              href={tournamentProfileHref(
                                gameSlug,
                                st.tournamentSlug
                              )}
                              className="block font-heading text-sm font-bold tracking-tight text-white transition hover:text-[#C4B5FD]"
                            >
                              {st.tournamentName}
                            </Link>
                          ) : (
                            <span className="block font-heading text-sm font-bold tracking-tight text-white">
                              {st.tournamentName}
                            </span>
                          )}
                        </div>
                        {st.teamPlacement ? (
                          <span
                            className={`shrink-0 font-mono text-sm font-black tabular-nums ${
                              isGold
                                ? 'text-amber-300'
                                : isSilver
                                  ? 'text-zinc-200'
                                  : isBronze
                                    ? 'text-orange-400'
                                    : 'text-[#A1A1AA]'
                            }`}
                          >
                            #{st.teamPlacement}
                          </span>
                        ) : (
                          <span className="font-mono text-xs text-[#71717A]">
                            —
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-center justify-between font-mono text-[11px] tabular-nums">
                        {!nonElim ? (
                          <span className="font-semibold text-[#C4B5FD]">
                            {st.elims} elims
                          </span>
                        ) : (
                          <span className="text-[#71717A]">Result</span>
                        )}
                        <span className="text-[#D4D4D8]">
                          {formatPrizePool(st.prizeShareInr) ?? '—'}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Desktop / Tablet Editorial Table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm text-white">
                  <thead>
                    <tr className="border-b border-white/[0.08] bg-white/[0.02] font-mono text-[10px] font-bold tracking-[0.16em] text-[#71717A] uppercase">
                      <th className="py-2.5 pl-5 pr-3">Finish</th>
                      <th className="px-3 py-2.5">Tournament</th>
                      {!nonElim && (
                        <th className="px-3 py-2.5 text-right">Elims</th>
                      )}
                      <th className="py-2.5 pl-3 pr-5 text-right">Prize</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {player.tournamentStats.map((st) => {
                      const isGold = st.teamPlacement === 1
                      const isSilver = st.teamPlacement === 2
                      const isBronze = st.teamPlacement === 3
                      return (
                        <tr
                          key={st.id}
                          className={`border-l-2 transition hover:bg-white/[0.04] ${
                            isGold
                              ? 'border-l-amber-400 bg-amber-500/[0.07]'
                              : isSilver
                                ? 'border-l-zinc-300 bg-white/[0.02]'
                                : isBronze
                                  ? 'border-l-orange-500 bg-orange-500/[0.04]'
                                  : 'border-l-transparent'
                          }`}
                        >
                          <td className="w-24 py-3 pl-5 pr-3 font-heading text-sm font-black tabular-nums">
                            {st.teamPlacement ? (
                              <span
                                className={
                                  isGold
                                    ? 'text-amber-300'
                                    : isSilver
                                      ? 'text-zinc-200'
                                      : isBronze
                                        ? 'text-orange-400'
                                        : 'text-[#A1A1AA]'
                                }
                              >
                                #{st.teamPlacement}
                              </span>
                            ) : (
                              <span className="text-[#71717A]">—</span>
                            )}
                          </td>
                          <td className="px-3 py-3 font-heading text-[13px] font-bold tracking-tight text-white">
                            {st.tournamentSlug ? (
                              <Link
                                href={tournamentProfileHref(
                                  gameSlug,
                                  st.tournamentSlug
                                )}
                                className="transition hover:text-[#C4B5FD] hover:underline"
                              >
                                {st.tournamentName}
                              </Link>
                            ) : (
                              st.tournamentName
                            )}
                          </td>
                          {!nonElim && (
                            <td className="px-3 py-3 text-right font-mono text-xs font-bold tabular-nums text-[#C4B5FD]">
                              {st.elims}
                            </td>
                          )}
                          <td className="py-3 pl-3 pr-5 text-right font-mono text-xs font-semibold tabular-nums text-[#D4D4D8]">
                            {formatPrizePool(st.prizeShareInr) ?? '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {/* 5. GEAR & SENSITIVITY */}
        {(!nonElim || hasGear) && (
          <section id="gear" className="scroll-mt-24 space-y-3.5 sm:space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.08] pb-3">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  Hardware &amp; Config
                </p>
                <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                  Gear &amp; Sensitivity
                </h2>
              </div>
            </div>

            {(gear.sensitivityCode || gear.gyroSensitivity) && (
              <HowItWorks title="About sensitivity codes">
                Sensitivity codes let you import a player&apos;s exact aim and{' '}
                <Term term="Gyroscope">gyroscope</Term> layout inside the game.
                Treat them as a starting point and adjust for your own screen
                size.
              </HowItWorks>
            )}

            {!hasGear ? (
              <EmptyState
                title="No gear or settings listed"
                description="Device and sensitivity settings haven't been added for this player yet."
                actionLabel="Submit an update"
                actionHref="/submit"
              />
            ) : (
              <div className="space-y-3 rounded-xl border border-white/[0.09] bg-[#111115] p-3.5 sm:space-y-4 sm:p-5">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {gear.device && (
                    <div className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-3.5">
                      <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                        Device
                      </p>
                      <p className="mt-1 font-heading text-sm font-bold text-white">
                        {gear.device}
                      </p>
                    </div>
                  )}
                  {gear.controlLayout && (
                    <div className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-3.5">
                      <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                        Control Layout
                      </p>
                      <p className="mt-1 font-heading text-sm font-bold text-white">
                        {gear.controlLayout}
                      </p>
                    </div>
                  )}
                  {gear.gyroSensitivity && (
                    <div className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-3.5">
                      <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                        Gyro Sensitivity
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                        {gear.gyroSensitivity}
                      </p>
                    </div>
                  )}
                  {gear.mouse && (
                    <div className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-3.5">
                      <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                        Mouse
                      </p>
                      <p className="mt-1 font-heading text-sm font-bold text-white">
                        {gear.mouse}
                      </p>
                    </div>
                  )}
                  {gear.dpi && (
                    <div className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-3.5">
                      <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                        DPI
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                        {gear.dpi}
                      </p>
                    </div>
                  )}
                  {gear.resolution && (
                    <div className="rounded-lg border border-white/[0.08] bg-[#0B0B10] p-3.5">
                      <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                        Resolution
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                        {gear.resolution}
                      </p>
                    </div>
                  )}
                </div>

                {gear.sensitivityCode && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#C4B5FD]/25 bg-[#15151A] p-3.5 sm:p-4">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
                        Sensitivity Code
                      </p>
                      <p className="mt-0.5 truncate font-mono text-sm font-bold text-white tabular-nums">
                        {gear.sensitivityCode}
                      </p>
                    </div>
                    <CopySensitivityButton code={gear.sensitivityCode} />
                  </div>
                )}

                {gear.crosshairCode && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#C4B5FD]/25 bg-[#15151A] p-3.5 sm:p-4">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
                        Crosshair Code
                      </p>
                      <p className="mt-0.5 truncate font-mono text-sm font-bold text-white tabular-nums">
                        {gear.crosshairCode}
                      </p>
                    </div>
                    <CopySensitivityButton code={gear.crosshairCode} />
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* 6. GALLERY */}
        {player.galleryUrls.length > 0 && (
          <section
            id="gallery"
            className="scroll-mt-24 space-y-3.5 sm:space-y-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.08] pb-3">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  Media Archive
                </p>
                <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                  Gallery
                </h2>
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#9CA3AF] tabular-nums uppercase">
                {player.galleryUrls.length}{' '}
                {player.galleryUrls.length === 1 ? 'photo' : 'photos'}
              </span>
            </div>
            <GalleryLightbox images={player.galleryUrls} title={player.ign} />
          </section>
        )}

        <CreditsBar credits={credits} />
      </main>
    </div>
  )
}
