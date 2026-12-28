import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  Crosshair,
  Crown,
  ExternalLink,
  Gamepad2,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react'
import {
  cachedPlayerProfile,
  cachedEntityCredits,
  cachedShellData,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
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

  const sections = [
    ...(player.bio ? [{ id: 'overview', label: 'Bio' }] : []),
    { id: 'career', label: `Career (${player.tenures.length})` },
    { id: 'results', label: `Results (${player.tournamentStats.length})` },
    ...(!nonElim || hasGear ? [{ id: 'gear', label: 'Gear & Settings' }] : []),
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
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
      <PageBackdrop src="/Purple Esports Gamer Silhouette.png" />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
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

      {/* 1. PRO ATHLETE SHOWCASE HERO */}
      <section
        aria-label="Player dossier"
        className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 text-white shadow-2xl backdrop-blur-xl"
      >
        {/* Ambient Portrait Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#8E5CF6]/20 blur-3xl sm:left-16 sm:translate-x-0"
        />

        <div className="relative p-5 sm:p-8">
          <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:items-center sm:text-left">
            <div className="relative h-40 w-36 shrink-0 overflow-hidden rounded-3xl border border-white/20 bg-[#120926] shadow-2xl sm:h-48 sm:w-44">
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

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
                  {gameObj?.logoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={gameObj.logoUrl}
                      alt={gameName}
                      className="h-3.5 w-3.5 rounded-xs object-contain"
                    />
                  )}
                  {gameName}
                </span>
                <StatusPill status={player.status} />
                {player.role && (
                  <span className="rounded-md border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                    <Term term={player.role}>{player.role}</Term>
                  </span>
                )}
              </div>

              <h1 className="mt-2.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                {player.ign}
              </h1>

              <p className="mt-1.5 text-sm text-white/75">
                {[
                  player.realName,
                  player.nationality,
                  computeAge(player.dateOfBirth),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>

              {/* Active Organizations + Creator / Leadership Cross-Links */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                {currentTenures.length > 0 ? (
                  currentTenures.map((ten) => (
                    <Link
                      key={ten.id}
                      href={ten.orgSlug ? `/orgs/${ten.orgSlug}` : '/orgs'}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#8E5CF6]/45 bg-[#5B2FA3]/25 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#C4A8FF] hover:bg-[#5B2FA3]/45"
                    >
                      <Shield className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                      <span>{ten.orgName}</span>
                      <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[10px] text-[#C4A8FF] uppercase">
                        {ten.tenureType}
                      </span>
                    </Link>
                  ))
                ) : player.currentOrg ? (
                  <Link
                    href={`/orgs/${player.currentOrg.slug}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#8E5CF6]/45 bg-[#5B2FA3]/25 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#C4A8FF] hover:bg-[#5B2FA3]/45"
                  >
                    {player.currentOrg.logoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={player.currentOrg.logoUrl}
                        alt={player.currentOrg.name}
                        className="h-4 w-4 rounded-xs object-contain"
                      />
                    ) : (
                      <Shield className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                    )}
                    <span>{player.currentOrg.name}</span>
                  </Link>
                ) : player.teamName ? (
                  'teamSlug' in player && typeof player.teamSlug === 'string' && player.teamSlug ? (
                    <Link
                      href={teamProfileHref(gameSlug, player.teamSlug)}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#8E5CF6]/60 hover:bg-white/15"
                    >
                      <Shield className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                      <span>{player.teamName}</span>
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white">
                      <Shield className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                      <span>{player.teamName}</span>
                    </span>
                  )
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
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-white/90 transition hover:border-[#8E5CF6] hover:bg-[#5B2FA3]/30"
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
        </div>

        {/* Bottom 4-Cell Telemetry Strip */}
        <div className="relative grid grid-cols-2 divide-x divide-y divide-white/10 border-t border-white/10 bg-white/[0.02] sm:grid-cols-4 sm:divide-y-0">
          {nonElim ? (
            <div className="px-4 py-3.5 text-center">
              <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                Events
              </p>
              <p className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-white sm:text-2xl">
                {player.tournamentStats.length}
              </p>
            </div>
          ) : (
            <div className="px-4 py-3.5 text-center">
              <p className="inline-flex items-center gap-1 font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                <Crosshair className="h-3 w-3 text-[#C4A8FF]" aria-hidden="true" />
                Elims
              </p>
              <p className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-white sm:text-2xl">
                {player.totalElims.toLocaleString()}
              </p>
            </div>
          )}

          <div className="px-4 py-3.5 text-center">
            <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
              Matches
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-white sm:text-2xl">
              {player.matchesPlayed.toLocaleString()}
            </p>
          </div>

          <div className="px-4 py-3.5 text-center">
            <p className="inline-flex items-center gap-1 font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
              <Trophy className="h-3 w-3 text-amber-300" aria-hidden="true" />
              Titles
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-white sm:text-2xl">
              {titlesCount}
            </p>
          </div>

          <div className="px-4 py-3.5 text-center">
            <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
              Best Finish
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-amber-300 sm:text-2xl">
              {bestFinish}
            </p>
          </div>
        </div>
      </section>

      {/* Jump Pill Bar */}
      <nav
        aria-label="Profile sections"
        className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
      >
        {sections.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="inline-flex shrink-0 items-center rounded-full border border-white/15 bg-[#0B0814]/70 px-4 py-2 font-mono text-xs font-bold text-white/85 backdrop-blur-md transition hover:border-[#8E5CF6] hover:bg-[#5B2FA3] hover:text-white"
          >
            {s.label}
          </a>
        ))}
      </nav>

      {/* 2. PLAYER BIO (Only if bio exists) */}
      {player.bio && (
        <section
          id="overview"
          className="scroll-mt-24 rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white backdrop-blur-xl sm:p-6"
        >
          <h2 className="font-heading text-lg font-bold text-white">
            About {player.ign}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-white/80 sm:text-base">
            {player.bio}
          </p>
        </section>
      )}

      {/* 3. CAREER & ORG HISTORY */}
      <section id="career" className="scroll-mt-24 space-y-4">
        <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {player.tenures.map((ten) => (
              <div
                key={ten.id}
                className={`rounded-2xl border bg-[#0B0814]/75 p-4 text-white backdrop-blur-xl transition hover:border-[#8E5CF6]/60 ${
                  ten.isCurrent ? 'border-[#8E5CF6]/45' : 'border-white/12'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {ten.orgSlug ? (
                      <Link
                        href={`/orgs/${ten.orgSlug}`}
                        className="truncate font-heading text-base font-bold text-white hover:text-[#C4A8FF] hover:underline"
                      >
                        {ten.orgName}
                      </Link>
                    ) : (
                      <span className="truncate font-heading text-base font-bold text-white">
                        {ten.orgName}
                      </span>
                    )}
                    <p className="mt-0.5 text-xs text-[#C4A8FF]">
                      {ten.role} ·{' '}
                      <span className="capitalize">{ten.tenureType}</span>
                    </p>
                  </div>
                  {ten.isCurrent && (
                    <span className="shrink-0 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 uppercase">
                      Active
                    </span>
                  )}
                </div>
                <p className="mt-3 border-t border-white/10 pt-2.5 font-mono text-[11px] text-white/55">
                  {formatDateShort(ten.joinedAt)} –{' '}
                  {ten.leftAt ? formatDateShort(ten.leftAt) : 'Present'}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3.5 INDIVIDUAL ACHIEVEMENTS & AWARDS */}
      {player.achievements && player.achievements.length > 0 && (
        <section id="achievements" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
              Achievements &amp; Awards
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {player.achievements.map((ach, idx) => (
              <div
                key={`${ach.title}-${idx}`}
                className="flex flex-col justify-between rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/10 via-[#0B0814]/85 to-[#120926]/85 p-4 text-white backdrop-blur-xl"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    {ach.category && (
                      <span className="rounded-md border border-amber-400/35 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 uppercase">
                        {ach.category.replace(/_/g, ' ')}
                      </span>
                    )}
                    {ach.year && (
                      <span className="font-mono text-[11px] text-white/55">
                        {ach.year}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 font-heading text-base font-extrabold text-white">
                    {ach.title}
                  </p>
                  {(ach.tournamentName || ach.gameSlug) && (
                    <p className="mt-1 text-xs text-white/65">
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
                    className="mt-3 inline-flex w-fit items-center gap-1 font-mono text-[10px] font-bold text-[#C4A8FF] hover:underline"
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
      <section id="results" className="scroll-mt-24 space-y-4">
        <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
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
          <>
            {/* Mobile Cards */}
            <div className="space-y-3 sm:hidden">
              {player.tournamentStats.map((st) => (
                <div
                  key={st.id}
                  className="rounded-2xl border border-white/12 bg-[#0B0814]/75 p-4 text-white backdrop-blur-xl"
                >
                  <div className="flex items-start justify-between gap-2">
                    {st.tournamentSlug ? (
                      <Link
                        href={tournamentProfileHref(gameSlug, st.tournamentSlug)}
                        className="font-heading text-sm font-bold text-white hover:text-[#C4A8FF]"
                      >
                        {st.tournamentName}
                      </Link>
                    ) : (
                      <span className="font-heading text-sm font-bold text-white">
                        {st.tournamentName}
                      </span>
                    )}
                    {st.teamPlacement && (
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-xs font-extrabold ${
                          st.teamPlacement === 1
                            ? 'bg-amber-400 text-[#190D33]'
                            : st.teamPlacement <= 3
                              ? 'bg-white/15 text-amber-200'
                              : 'bg-white/10 text-white/80'
                        }`}
                      >
                        #{st.teamPlacement}
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2.5 font-mono text-xs text-white/65">
                    {!nonElim && <span>{st.elims} elims</span>}
                    <span>{formatPrizePool(st.prizeShareInr) ?? '—'}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/75 backdrop-blur-xl sm:block">
              <table className="w-full border-collapse text-left text-sm text-white">
                <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Tournament</th>
                    <th className="px-5 py-3.5">Finish</th>
                    {!nonElim && <th className="px-5 py-3.5 text-right">Elims</th>}
                    <th className="px-5 py-3.5 text-right">Prize</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {player.tournamentStats.map((st) => (
                    <tr key={st.id} className="transition hover:bg-white/[0.04]">
                      <td className="px-5 py-3.5 font-heading font-semibold text-white">
                        {st.tournamentSlug ? (
                          <Link
                            href={tournamentProfileHref(gameSlug, st.tournamentSlug)}
                            className="hover:text-[#C4A8FF] hover:underline"
                          >
                            {st.tournamentName}
                          </Link>
                        ) : (
                          st.tournamentName
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono tabular-nums">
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
                      {!nonElim && (
                        <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums text-[#C4A8FF]">
                          {st.elims}
                        </td>
                      )}
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-white/75">
                        {formatPrizePool(st.prizeShareInr) ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* 5. GEAR & SENSITIVITY */}
      {(!nonElim || hasGear) && (
        <section id="gear" className="scroll-mt-24 space-y-4">
          <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
            Gear &amp; Sensitivity
          </h2>

          {(gear.sensitivityCode || gear.gyroSensitivity) && (
            <HowItWorks title="About sensitivity codes">
              Sensitivity codes let you import a player&apos;s exact aim and{' '}
              <Term term="Gyroscope">gyroscope</Term> layout inside the game.
              Treat them as a starting point and adjust for your own screen size.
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
            <div className="space-y-4 rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white backdrop-blur-xl sm:p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {gear.device && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                      Device
                    </p>
                    <p className="mt-1 font-heading text-sm font-bold text-white">
                      {gear.device}
                    </p>
                  </div>
                )}
                {gear.controlLayout && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                      Control Layout
                    </p>
                    <p className="mt-1 font-heading text-sm font-bold text-white">
                      {gear.controlLayout}
                    </p>
                  </div>
                )}
                {gear.gyroSensitivity && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                      Gyro Sensitivity
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-white">
                      {gear.gyroSensitivity}
                    </p>
                  </div>
                )}
                {gear.mouse && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                      Mouse
                    </p>
                    <p className="mt-1 font-heading text-sm font-bold text-white">
                      {gear.mouse}
                    </p>
                  </div>
                )}
                {gear.dpi && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                      DPI
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-white">
                      {gear.dpi}
                    </p>
                  </div>
                )}
                {gear.resolution && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                      Resolution
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-white">
                      {gear.resolution}
                    </p>
                  </div>
                )}
              </div>

              {gear.sensitivityCode && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#8E5CF6]/40 bg-[#5B2FA3]/20 p-4">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                      Sensitivity Code
                    </p>
                    <p className="truncate font-mono text-sm font-bold text-white">
                      {gear.sensitivityCode}
                    </p>
                  </div>
                  <CopySensitivityButton code={gear.sensitivityCode} />
                </div>
              )}

              {gear.crosshairCode && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#8E5CF6]/40 bg-[#5B2FA3]/20 p-4">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                      Crosshair Code
                    </p>
                    <p className="truncate font-mono text-sm font-bold text-white">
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

      {/* 6. GALLERY & CREDITS */}
      {player.galleryUrls.length > 0 && (
        <section id="gallery" className="scroll-mt-24 space-y-3">
          <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
            Gallery
          </h2>
          <GalleryLightbox images={player.galleryUrls} title={player.ign} />
        </section>
      )}

      <CreditsBar credits={credits} />
    </div>
  )
}
