import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ShareButton } from '@/components/ui/ShareButton'
import {
  Award,
  Crosshair,
  ExternalLink,
  Gamepad2,
  Monitor,
  Mouse,
  Shield,
  Sliders,
  Smartphone,
  Trophy,
} from 'lucide-react'
import {
  cachedEntityCredits,
  cachedPlayerProfile,
  cachedShellData,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { Term } from '@/components/ui/Term'
import { EmptyState } from '@/components/ui/EmptyState'
import { GalleryLightbox } from '@/components/ui/GalleryLightbox'
import { CopySensitivityButton } from '@/components/player/CopySensitivityButton'
import { SuggestDataButton } from '@/components/contribute/SuggestDataModal'
import { formatDateShort, formatPrizePool } from '@/lib/format'
import { getGameCardTheme } from '@/lib/game-theme'
import { teamProfileHref, tournamentProfileHref } from '@/lib/profile-hrefs'
import { isNonElimGame } from '@/lib/player-profile'

type GameArchetype = 'battle_royale' | 'tactical_fps' | 'moba' | 'trophy_focus'

const BR_SLUGS = new Set([
  'bgmi',
  'pubgm',
  'pubg',
  'free-fire',
  'apex',
  'fortnite',
  'new-state-mobile',
  'warzone',
])
const FPS_SLUGS = new Set([
  'valorant',
  'cs2',
  'r6',
  'cod',
  'codm',
  'ow2',
  'marvel-rivals',
  'crossfire',
  'standoff-2',
  'standoff2',
  'halo-infinite',
  'fragpunk',
  'the-finals',
])
const MOBA_SLUGS = new Set([
  'dota2',
  'lol',
  'wild-rift',
  'mlbb',
  'hok',
  'aov',
  'pu',
  'smite-2',
  'deadlock',
])

function resolveArchetype(gameSlug: string, nonElim: boolean): GameArchetype {
  const s = gameSlug.toLowerCase().trim()
  if (BR_SLUGS.has(s) || s.includes('pubg') || s.includes('bgmi')) return 'battle_royale'
  if (FPS_SLUGS.has(s) || s.includes('valorant') || s.includes('cs2')) return 'tactical_fps'
  if (MOBA_SLUGS.has(s) || s.includes('dota') || s.includes('mlbb')) return 'moba'
  if (nonElim) return 'trophy_focus'
  return 'tactical_fps'
}

const ARCHETYPE_LABELS: Record<GameArchetype, { badge: string; statLabel: string; matchLabel: string }> = {
  battle_royale: { badge: 'Battle Royale', statLabel: 'Elims', matchLabel: 'Matches' },
  tactical_fps: { badge: 'Tactical Shooter', statLabel: 'Kills', matchLabel: 'Maps' },
  moba: { badge: 'MOBA Arena', statLabel: 'Kills', matchLabel: 'Games' },
  trophy_focus: { badge: 'Competitive Pro', statLabel: 'Events', matchLabel: 'Events' },
}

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
  const archetype = resolveArchetype(gameSlug, nonElim)
  const archMeta = ARCHETYPE_LABELS[archetype]
  const theme = getGameCardTheme(gameSlug)

  const titlesCount = player.tournamentStats.filter((s) => s.teamPlacement === 1).length
  const podiumsCount = player.tournamentStats.filter(
    (s) => s.teamPlacement && s.teamPlacement <= 3
  ).length
  const totalMvps = player.tournamentStats.reduce((sum, s) => sum + (s.mvps ?? 0), 0)
  const totalAssists = player.tournamentStats.reduce((sum, s) => sum + (s.assists ?? 0), 0)
  const totalDamage = player.tournamentStats.reduce((sum, s) => sum + (s.damage ?? 0), 0)
  const avgPerMatch =
    player.matchesPlayed > 0
      ? (player.totalElims / player.matchesPlayed).toFixed(2)
      : null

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

  const showElimCols = archetype !== 'trophy_focus'
  const showAssistsCol = archetype === 'moba' || archetype === 'tactical_fps' || totalAssists > 0
  const showDamageCol = archetype === 'battle_royale' || totalDamage > 0
  const showMvpCol = totalMvps > 0 || archetype === 'moba' || archetype === 'battle_royale'

  const sections = [
    ...(player.bio ? [{ id: 'overview', label: 'Bio' }] : []),
    { id: 'career', label: `Career (${player.tenures.length})` },
    { id: 'results', label: `Results (${player.tournamentStats.length})` },
    ...(achievements.length > 0
      ? [{ id: 'achievements', label: `Awards (${achievements.length})` }]
      : []),
    ...(showElimCols || hasGear ? [{ id: 'gear', label: 'Gear & Config' }] : []),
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

      {/* 1. GAME-THEMED MATTE OBSIDIAN HERO */}
      <section
        aria-label="Player dossier"
        className={`relative overflow-hidden border-t-2 border-b border-white/[0.08] bg-[#0B0B10] pt-4 pb-0 sm:pt-5 ${theme.topRailClass}`}
      >
        {/* Subtle game-world matte backdrop behind hero */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={theme.backdrop}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(100deg, rgba(11,11,16,0.97) 0%, rgba(11,11,16,0.86) 52%, ${theme.washRgba} 100%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0B0B10] to-transparent"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-3.5 sm:px-6 lg:px-8">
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
            <div className={`relative h-32 w-28 shrink-0 overflow-hidden rounded-2xl border border-t-2 border-white/[0.12] bg-[#111115] shadow-2xl sm:h-44 sm:w-36 lg:h-52 lg:w-44 ${theme.topRailClass}`}>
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
                <StatusPill status={player.status} />
                {player.role && (
                  <span className="rounded-md border border-white/[0.1] bg-[#15151A] px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#D4D4D8] uppercase">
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

              {/* Active Organizations — WITH ORG LOGOS */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {currentTenures.length > 0 ? (
                  currentTenures.map((ten) => (
                    <Link
                      key={ten.id}
                      href={ten.orgSlug ? `/orgs/${ten.orgSlug}` : '/orgs'}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-[#111115]/95 px-3 py-1.5 text-xs font-bold text-white transition hover:border-white/[0.26] hover:bg-[#15151A]"
                    >
                      {ten.orgLogoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={ten.orgLogoUrl}
                          alt={ten.orgName}
                          className="h-5 w-5 shrink-0 object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]"
                        />
                      ) : (
                        <Shield
                          className={`h-4 w-4 shrink-0 ${theme.textClass}`}
                          aria-hidden="true"
                        />
                      )}
                      <span>{ten.orgName}</span>
                      <span className="border-l border-white/[0.1] pl-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#9CA3AF] uppercase">
                        {ten.tenureType}
                      </span>
                    </Link>
                  ))
                ) : player.currentOrg ? (
                  <Link
                    href={`/orgs/${player.currentOrg.slug}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-[#111115]/95 px-3 py-1.5 text-xs font-bold text-white transition hover:border-white/[0.26] hover:bg-[#15151A]"
                  >
                    {player.currentOrg.logoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={player.currentOrg.logoUrl}
                        alt={player.currentOrg.name}
                        className="h-5 w-5 shrink-0 object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]"
                      />
                    ) : (
                      <Shield
                        className={`h-4 w-4 shrink-0 ${theme.textClass}`}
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
                      className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-[#111115]/95 px-3 py-1.5 text-xs font-bold text-white transition hover:border-white/[0.26] hover:bg-[#15151A]"
                    >
                      <Shield
                        className={`h-4 w-4 shrink-0 ${theme.textClass}`}
                        aria-hidden="true"
                      />
                      <span>{player.teamName}</span>
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-[#111115]/95 px-3 py-1.5 text-xs font-bold text-white">
                      <Shield
                        className={`h-4 w-4 shrink-0 ${theme.textClass}`}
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
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-[#111115]/95 px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.08em] text-amber-300 uppercase transition hover:border-amber-300/60 hover:bg-[#15151A]"
                  >
                    <span>{player.linkedCreator.category} Profile</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}

                {player.leadershipRoles?.map((lr) => (
                  <Link
                    key={`${lr.orgId}-${lr.role}`}
                    href={`/orgs/${lr.orgSlug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-[#111115]/95 px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.08em] text-amber-300 uppercase transition hover:border-amber-300/60 hover:bg-[#15151A]"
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
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.09] bg-[#111115]/90 text-[#A1A1AA] transition hover:border-white/[0.22] hover:bg-[#15151A] hover:text-white"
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
                <ShareButton title={player.ign} size="sm" />
              </div>
            </div>
          </div>

          {/* GAME-ADAPTIVE TELEMETRY STRIP */}
          <div className="mt-6 grid grid-cols-2 border-t border-white/[0.1] sm:mt-8 sm:grid-cols-3 lg:grid-cols-6">
            {archetype === 'trophy_focus' ? (
              <>
                <div className="border-r border-b border-white/[0.08] py-3.5 pr-4 lg:border-b-0 lg:py-5">
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    Events Played
                  </p>
                  <p className="mt-1 font-mono text-2xl font-black text-white tabular-nums sm:text-[26px]">
                    {player.tournamentStats.length}
                  </p>
                </div>
                <div className="border-b border-white/[0.08] py-3.5 pl-4 sm:border-r lg:border-b-0 lg:px-5 lg:py-5">
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    Titles (#1)
                  </p>
                  <p className="mt-1 font-mono text-2xl font-black text-amber-300 tabular-nums sm:text-[26px]">
                    {titlesCount}
                  </p>
                </div>
                <div className="border-r border-b border-white/[0.08] py-3.5 pr-4 sm:border-r-0 sm:pl-4 lg:border-r lg:border-b-0 lg:px-5 lg:py-5">
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    Podiums (Top 3)
                  </p>
                  <p className="mt-1 font-mono text-2xl font-black text-emerald-400 tabular-nums sm:text-[26px]">
                    {podiumsCount}
                  </p>
                </div>
                <div className="border-b border-white/[0.08] py-3.5 pl-4 sm:border-r sm:pl-0 sm:pr-4 lg:border-b-0 lg:px-5 lg:py-5">
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    Best Finish
                  </p>
                  <p className="mt-1 font-mono text-2xl font-black text-amber-300 tabular-nums sm:text-[26px]">
                    {bestFinish}
                  </p>
                </div>
                <div className="border-r border-white/[0.08] py-3.5 pr-4 sm:px-4 lg:px-5 lg:py-5">
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    Awards
                  </p>
                  <p className="mt-1 font-mono text-2xl font-black text-[#C4B5FD] tabular-nums sm:text-[26px]">
                    {achievements.length}
                  </p>
                </div>
                <div className="py-3.5 pl-4 lg:py-5 lg:pl-5">
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    Career Orgs
                  </p>
                  <p className="mt-1 font-mono text-2xl font-black text-white tabular-nums sm:text-[26px]">
                    {player.tenures.length}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="border-r border-b border-white/[0.08] py-3.5 pr-4 lg:border-b-0 lg:py-5">
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    {archMeta.statLabel}
                  </p>
                  <p className={`mt-1 font-mono text-2xl font-black tabular-nums sm:text-[26px] ${theme.textClass}`}>
                    {player.totalElims.toLocaleString()}
                  </p>
                </div>
                <div className="border-b border-white/[0.08] py-3.5 pl-4 sm:border-r lg:border-b-0 lg:px-5 lg:py-5">
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    {archMeta.matchLabel}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-black text-white tabular-nums sm:text-[26px]">
                    {player.matchesPlayed.toLocaleString()}
                  </p>
                </div>
                <div className="border-r border-b border-white/[0.08] py-3.5 pr-4 sm:border-r-0 sm:pl-4 lg:border-r lg:border-b-0 lg:px-5 lg:py-5">
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    Avg / Match
                  </p>
                  <p className="mt-1 font-mono text-2xl font-black text-white tabular-nums sm:text-[26px]">
                    {avgPerMatch ?? '—'}
                  </p>
                </div>
                <div className="border-b border-white/[0.08] py-3.5 pl-4 sm:border-r sm:pl-0 sm:pr-4 lg:border-b-0 lg:px-5 lg:py-5">
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    {archetype === 'moba' ? 'Assists' : archetype === 'battle_royale' && totalDamage > 0 ? 'Damage' : 'MVPs'}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-black text-emerald-400 tabular-nums sm:text-[26px]">
                    {archetype === 'moba'
                      ? totalAssists.toLocaleString()
                      : archetype === 'battle_royale' && totalDamage > 0
                        ? Math.round(totalDamage).toLocaleString()
                        : totalMvps}
                  </p>
                </div>
                <div className="border-r border-white/[0.08] py-3.5 pr-4 sm:px-4 lg:px-5 lg:py-5">
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    Titles (#1)
                  </p>
                  <p className="mt-1 font-mono text-2xl font-black text-amber-300 tabular-nums sm:text-[26px]">
                    {titlesCount}
                  </p>
                </div>
                <div className="py-3.5 pl-4 lg:py-5 lg:pl-5">
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    Best Finish
                  </p>
                  <p className="mt-1 font-mono text-2xl font-black text-amber-300 tabular-nums sm:text-[26px]">
                    {bestFinish}
                  </p>
                </div>
              </>
            )}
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

        {/* 2. PLAYER BIO */}
        {player.bio && (
          <section
            id="overview"
            className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111115]"
          >
            <div className="border-b border-white/[0.08] bg-[#15151A] px-4 py-3 sm:px-5">
              <p className={`font-mono text-[9px] font-bold tracking-[0.18em] uppercase ${theme.textClass}`}>
                Dossier Overview
              </p>
              <h2 className="mt-0.5 font-heading text-base font-black tracking-tight text-white uppercase sm:text-lg">
                About {player.ign}
              </h2>
            </div>
            <div className="p-4 sm:p-5">
              <p className="max-w-4xl text-sm leading-relaxed text-[#D4D4D8] sm:text-[15px]">
                {player.bio}
              </p>
            </div>
          </section>
        )}

        {/* 3. CAREER & ORG HISTORY — WITH REAL ORG LOGOS & WATERMARK */}
        <section id="career" className="scroll-mt-24 space-y-3.5 sm:space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div>
              <p className={`font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${theme.textClass}`}>
                Roster Timeline
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                Career &amp; Org History
              </h2>
            </div>
            <span className="font-mono text-[11px] font-semibold text-[#9CA3AF] tabular-nums uppercase">
              {player.tenures.length} {player.tenures.length === 1 ? 'tenure' : 'tenures'}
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
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#111115] p-4 transition duration-200 hover:-translate-y-0.5 hover:bg-[#15151A] ${
                    ten.isCurrent
                      ? 'border-white/[0.12] border-l-[3px] border-l-emerald-400'
                      : 'border-white/[0.08] hover:border-white/[0.2]'
                  }`}
                >
                  {/* Subtle Org Logo Watermark */}
                  {ten.orgLogoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={ten.orgLogoUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-3 -bottom-3 h-20 w-20 object-contain opacity-[0.06] transition duration-300 group-hover:opacity-[0.12]"
                    />
                  )}

                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center">
                        {ten.orgLogoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={ten.orgLogoUrl}
                            alt={ten.orgName}
                            className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center rounded-lg border border-white/[0.1] bg-[#15151A] font-mono text-[10px] font-black text-[#C4B5FD]">
                            {(ten.orgShortCode || ten.orgName).slice(0, 3).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        {ten.orgSlug ? (
                          <Link
                            href={`/orgs/${ten.orgSlug}`}
                            className="block truncate font-heading text-sm font-black tracking-tight text-white uppercase transition hover:text-[#C4B5FD]"
                          >
                            {ten.orgName}
                          </Link>
                        ) : (
                          <span className="block truncate font-heading text-sm font-black tracking-tight text-white uppercase">
                            {ten.orgName}
                          </span>
                        )}
                        <p className={`mt-0.5 truncate font-mono text-[10px] font-bold tracking-[0.08em] uppercase ${theme.textClass}`}>
                          {ten.role} · {ten.tenureType}
                        </p>
                      </div>
                    </div>
                    {ten.isCurrent && (
                      <span className="shrink-0 rounded border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.14em] text-emerald-400 uppercase">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="relative z-10 mt-3.5 border-t border-white/[0.07] pt-2.5 font-mono text-[11px] text-[#9CA3AF] tabular-nums">
                    {formatDateShort(ten.joinedAt)} –{' '}
                    {ten.leftAt ? formatDateShort(ten.leftAt) : 'Present'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4. TOURNAMENT RESULTS — WITH TOURNAMENT LOGOS & GAME-SPECIFIC STATS */}
        <section
          id="results"
          className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111115]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-4 py-3 sm:px-5 sm:py-4">
            <div>
              <p className={`font-mono text-[9px] font-bold tracking-[0.18em] uppercase ${theme.textClass}`}>
                Competitive Record
              </p>
              <h2 className="mt-0.5 flex items-center gap-2 font-heading text-lg font-black tracking-tight text-white uppercase sm:text-xl">
                <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
                Tournament Results
              </h2>
            </div>
            <span className="rounded-lg border border-white/[0.08] bg-[#0B0B10] px-2.5 py-1 font-mono text-[11px] font-bold text-[#9CA3AF] tabular-nums uppercase">
              {player.tournamentStats.length}{' '}
              {player.tournamentStats.length === 1 ? 'event' : 'events'}
            </span>
          </div>

          {player.tournamentStats.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                title="No tournament results yet"
                description="Tournament placements and stats will appear here."
                actionLabel={`Browse ${gameName} tournaments`}
                actionHref={`/${gameSlug}/tournaments`}
              />
            </div>
          ) : (
            <>
              {/* Mobile Cards WITH TOURNAMENT LOGOS */}
              <div className="divide-y divide-white/[0.06] sm:hidden">
                {player.tournamentStats.map((st) => {
                  const isGold = st.teamPlacement === 1
                  const isSilver = st.teamPlacement === 2
                  const isBronze = st.teamPlacement === 3
                  return (
                    <div
                      key={st.id}
                      className={`border-l-[3px] p-3.5 ${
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
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center">
                            {st.tournamentLogoUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={st.tournamentLogoUrl}
                                alt={st.tournamentName}
                                className="h-full w-full object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]"
                              />
                            ) : (
                              <span className="flex h-full w-full items-center justify-center rounded-lg border border-white/[0.08] bg-[#15151A]">
                                <Trophy className="h-4 w-4 text-amber-300/60" aria-hidden="true" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            {st.tournamentSlug ? (
                              <Link
                                href={tournamentProfileHref(gameSlug, st.tournamentSlug)}
                                className="block truncate font-heading text-sm font-bold tracking-tight text-white transition hover:text-[#C4B5FD]"
                              >
                                {st.tournamentName}
                              </Link>
                            ) : (
                              <span className="block truncate font-heading text-sm font-bold tracking-tight text-white">
                                {st.tournamentName}
                              </span>
                            )}
                            <span className="font-mono text-[9px] font-bold text-[#9CA3AF] uppercase">
                              {st.tournamentTier}
                            </span>
                          </div>
                        </div>
                        {st.teamPlacement ? (
                          <span
                            className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-xs font-black tabular-nums ${
                              isGold
                                ? 'border-amber-400/35 bg-amber-400/15 text-amber-300'
                                : isSilver
                                  ? 'border-zinc-300/30 bg-zinc-300/10 text-zinc-200'
                                  : isBronze
                                    ? 'border-orange-400/30 bg-orange-400/10 text-orange-300'
                                    : 'border-white/[0.08] bg-[#15151A] text-[#A1A1AA]'
                            }`}
                          >
                            #{st.teamPlacement}
                          </span>
                        ) : (
                          <span className="font-mono text-xs text-[#71717A]">—</span>
                        )}
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                        <div className="flex items-center gap-3">
                          {showElimCols && (
                            <span className={`font-bold ${theme.textClass}`}>
                              {st.elims} {archMeta.statLabel.toLowerCase()}
                            </span>
                          )}
                          {showMvpCol && st.mvps > 0 && (
                            <span className="text-amber-300">{st.mvps} MVP</span>
                          )}
                        </div>
                        <span className="font-bold text-emerald-400">
                          {formatPrizePool(st.prizeShareInr) ?? '—'}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Desktop / Tablet Editorial Table WITH TOURNAMENT LOGOS */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[600px] border-collapse text-left text-sm text-white">
                  <thead>
                    <tr className="border-b border-white/[0.08] bg-[#0B0B10] font-mono text-[10px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                      <th className="w-24 py-3 pl-5 pr-3">Finish</th>
                      <th className="px-3 py-3">Tournament</th>
                      <th className="px-3 py-3 text-center">Tier</th>
                      {showElimCols && (
                        <>
                          <th className="px-3 py-3 text-right">{archMeta.matchLabel}</th>
                          <th className="px-3 py-3 text-right">{archMeta.statLabel}</th>
                        </>
                      )}
                      {showAssistsCol && (
                        <th className="px-3 py-3 text-right">Assists</th>
                      )}
                      {showDamageCol && (
                        <th className="px-3 py-3 text-right">Damage</th>
                      )}
                      {showMvpCol && (
                        <th className="px-3 py-3 text-right">MVPs</th>
                      )}
                      <th className="py-3 pl-3 pr-5 text-right">Prize</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {player.tournamentStats.map((st) => {
                      const isGold = st.teamPlacement === 1
                      const isSilver = st.teamPlacement === 2
                      const isBronze = st.teamPlacement === 3
                      return (
                        <tr
                          key={st.id}
                          className={`border-l-[3px] transition hover:bg-white/[0.03] ${
                            isGold
                              ? 'border-l-amber-400 bg-amber-500/[0.06]'
                              : isSilver
                                ? 'border-l-zinc-300 bg-white/[0.02]'
                                : isBronze
                                  ? 'border-l-orange-400 bg-orange-500/[0.04]'
                                  : 'border-l-transparent'
                          }`}
                        >
                          <td className="py-3 pl-5 pr-3 font-mono text-xs font-black tabular-nums">
                            {st.teamPlacement ? (
                              <span
                                className={`inline-flex items-center rounded border px-2 py-0.5 ${
                                  isGold
                                    ? 'border-amber-400/35 bg-amber-400/15 text-amber-300'
                                    : isSilver
                                      ? 'border-zinc-300/30 bg-zinc-300/10 text-zinc-200'
                                      : isBronze
                                        ? 'border-orange-400/30 bg-orange-400/10 text-orange-300'
                                        : 'border-white/[0.08] bg-[#15151A] text-[#A1A1AA]'
                                }`}
                              >
                                #{st.teamPlacement}
                              </span>
                            ) : (
                              <span className="text-[#71717A]">—</span>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center">
                                {st.tournamentLogoUrl ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={st.tournamentLogoUrl}
                                    alt={st.tournamentName}
                                    className="h-full w-full object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]"
                                  />
                                ) : (
                                  <span className="flex h-full w-full items-center justify-center rounded-md border border-white/[0.08] bg-[#15151A]">
                                    <Trophy className="h-3.5 w-3.5 text-amber-300/55" aria-hidden="true" />
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                {st.tournamentSlug ? (
                                  <Link
                                    href={tournamentProfileHref(gameSlug, st.tournamentSlug)}
                                    className="block truncate font-heading text-[13px] font-bold tracking-tight text-white transition hover:text-[#C4B5FD] hover:underline"
                                  >
                                    {st.tournamentName}
                                  </Link>
                                ) : (
                                  <span className="block truncate font-heading text-[13px] font-bold tracking-tight text-white">
                                    {st.tournamentName}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-center">
                            <span className="rounded border border-white/[0.08] bg-[#15151A] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#9CA3AF] uppercase">
                              {st.tournamentTier}
                            </span>
                          </td>
                          {showElimCols && (
                            <>
                              <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-[#9CA3AF]">
                                {st.matchesPlayed > 0 ? st.matchesPlayed : '—'}
                              </td>
                              <td className={`px-3 py-3 text-right font-mono text-sm font-bold tabular-nums ${theme.textClass}`}>
                                {st.elims}
                              </td>
                            </>
                          )}
                          {showAssistsCol && (
                            <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-[#D4D4D8]">
                              {st.assists > 0 ? st.assists : '—'}
                            </td>
                          )}
                          {showDamageCol && (
                            <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-[#D4D4D8]">
                              {st.damage > 0 ? Math.round(st.damage).toLocaleString() : '—'}
                            </td>
                          )}
                          {showMvpCol && (
                            <td className="px-3 py-3 text-right font-mono text-xs font-bold tabular-nums text-amber-300">
                              {st.mvps > 0 ? st.mvps : '—'}
                            </td>
                          )}
                          <td className="py-3 pl-3 pr-5 text-right font-mono text-xs font-bold tabular-nums text-emerald-400">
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

        {/* 5. INDIVIDUAL ACHIEVEMENTS & AWARDS */}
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
                <h2 className="mt-0.5 flex items-center gap-2 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                  <Award className="h-5 w-5 text-amber-300" aria-hidden="true" />
                  Achievements &amp; Awards
                </h2>
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#9CA3AF] tabular-nums uppercase">
                {achievements.length}{' '}
                {achievements.length === 1 ? 'award' : 'awards'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {(() => {
                const normalize = (v: string) =>
                  v.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
                const fallbackTourneys = player.tournamentStats
                  .filter((st) => st.tournamentLogoUrl || st.tournamentSlug)
                  .map((st) => ({
                    slug: st.tournamentSlug,
                    logoUrl: st.tournamentLogoUrl,
                    nameNorm: normalize(st.tournamentName),
                    shortNorm: st.tournamentShortName ? normalize(st.tournamentShortName) : '',
                  }))

                const findFallbackLogo = (rawName?: string | null, fallbackTitle?: string | null) => {
                  for (const cand of [rawName, fallbackTitle]) {
                    if (!cand) continue
                    const norm = normalize(cand)
                    if (!norm) continue
                    const exact = fallbackTourneys.find(
                      (t) => t.nameNorm === norm || (t.shortNorm && t.shortNorm === norm)
                    )
                    if (exact) return exact
                    const sub = fallbackTourneys.find(
                      (t) =>
                        (t.nameNorm.length >= 4 && (norm.includes(t.nameNorm) || t.nameNorm.includes(norm))) ||
                        (t.shortNorm.length >= 4 && (norm.includes(t.shortNorm) || t.shortNorm.includes(norm)))
                    )
                    if (sub) return sub
                  }
                  return null
                }

                return [...achievements]
                  .sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0))
                  .map((ach, idx) => {
                    const achWithTourney = ach as typeof ach & {
                      tournamentLogoUrl?: string | null
                      tournamentSlug?: string | null
                    }
                    const fallbackMatch =
                      !achWithTourney.tournamentLogoUrl || !achWithTourney.tournamentSlug
                        ? findFallbackLogo(ach.tournamentName, ach.title)
                        : null
                    const logoUrl = achWithTourney.tournamentLogoUrl ?? fallbackMatch?.logoUrl ?? null
                    const tourneySlug = achWithTourney.tournamentSlug ?? fallbackMatch?.slug ?? null

                  return (
                    <div
                      key={`${ach.title}-${idx}`}
                      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.09] border-t-amber-400/75 bg-[#0D0D12] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-amber-400/45 hover:bg-[#13131A]"
                    >
                      {/* Subtle Tournament Logo or Award Watermark */}
                      {logoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={logoUrl}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-3 -bottom-3 h-20 w-20 object-contain opacity-[0.07] transition duration-300 group-hover:opacity-[0.14]"
                        />
                      ) : (
                        <Award
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-2 -bottom-2 h-16 w-16 text-amber-400/[0.06] transition group-hover:text-amber-400/[0.12]"
                        />
                      )}

                      <div className="relative z-10">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-400/25 bg-[#15151C] p-1.5 shadow-sm">
                            {logoUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={logoUrl}
                                alt={ach.tournamentName || ach.title}
                                className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
                              />
                            ) : (
                              <Award className="h-5 w-5 text-amber-300" aria-hidden="true" />
                            )}
                          </div>

                          <div className="flex flex-col items-end gap-1">
                            <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[9px] font-bold tracking-[0.12em] text-amber-300 uppercase">
                              {ach.category ? ach.category.replace(/_/g, ' ') : 'Award'}
                            </span>
                            {ach.year && (
                              <span className="font-mono text-[10px] font-bold text-[#9CA3AF] tabular-nums">
                                {ach.year}
                              </span>
                            )}
                          </div>
                        </div>

                        <p className="mt-3.5 line-clamp-2 font-heading text-sm font-black leading-snug tracking-tight text-white uppercase group-hover:text-amber-100 sm:text-[15px]">
                          {ach.title}
                        </p>

                        {ach.tournamentName && (
                          tourneySlug ? (
                            <Link
                              href={tournamentProfileHref(gameSlug, tourneySlug)}
                              className="mt-1.5 block truncate font-mono text-[11px] font-semibold text-[#A1A1AA] transition hover:text-amber-300"
                            >
                              {ach.tournamentName}
                            </Link>
                          ) : (
                            <p className="mt-1.5 truncate font-mono text-[11px] font-medium text-[#9CA3AF]">
                              {ach.tournamentName}
                            </p>
                          )
                        )}
                      </div>
                    </div>
                  )
                })
              })()}
            </div>
          </section>
        )}

        {/* 6. GEAR & SENSITIVITY */}
        {(showElimCols || hasGear) && (
          <section id="gear" className="scroll-mt-24 space-y-3.5 sm:space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.08] pb-3">
              <div>
                <p className={`font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${theme.textClass}`}>
                  Hardware &amp; Config
                </p>
                <h2 className="mt-0.5 flex items-center gap-2 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                  <Sliders className={`h-5 w-5 ${theme.textClass}`} aria-hidden="true" />
                  Gear &amp; Sensitivity
                </h2>
              </div>
            </div>

            {!hasGear ? (
              <EmptyState
                title="No gear or settings listed"
                description="Device and sensitivity settings haven't been added for this player yet."
                actionLabel="Submit an update"
                actionHref="/submit"
              />
            ) : (
              <div className="space-y-3 rounded-2xl border border-white/[0.09] bg-[#111115] p-4 sm:space-y-4 sm:p-5">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {gear.device && (
                    <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0B0B10] p-3.5">
                      <Smartphone className={`h-5 w-5 shrink-0 ${theme.textClass}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                          Device
                        </p>
                        <p className="mt-0.5 truncate font-heading text-sm font-bold text-white">
                          {gear.device}
                        </p>
                      </div>
                    </div>
                  )}
                  {gear.controlLayout && (
                    <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0B0B10] p-3.5">
                      <Gamepad2 className={`h-5 w-5 shrink-0 ${theme.textClass}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                          Control Layout
                        </p>
                        <p className="mt-0.5 truncate font-heading text-sm font-bold text-white">
                          {gear.controlLayout}
                        </p>
                      </div>
                    </div>
                  )}
                  {gear.gyroSensitivity && (
                    <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0B0B10] p-3.5">
                      <Crosshair className={`h-5 w-5 shrink-0 ${theme.textClass}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                          Gyro Sensitivity
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-white tabular-nums">
                          {gear.gyroSensitivity}
                        </p>
                      </div>
                    </div>
                  )}
                  {gear.mouse && (
                    <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0B0B10] p-3.5">
                      <Mouse className={`h-5 w-5 shrink-0 ${theme.textClass}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                          Mouse
                        </p>
                        <p className="mt-0.5 truncate font-heading text-sm font-bold text-white">
                          {gear.mouse}
                        </p>
                      </div>
                    </div>
                  )}
                  {gear.dpi && (
                    <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0B0B10] p-3.5">
                      <Sliders className={`h-5 w-5 shrink-0 ${theme.textClass}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                          DPI
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-white tabular-nums">
                          {gear.dpi}
                        </p>
                      </div>
                    </div>
                  )}
                  {gear.resolution && (
                    <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0B0B10] p-3.5">
                      <Monitor className={`h-5 w-5 shrink-0 ${theme.textClass}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                          Resolution
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-white tabular-nums">
                          {gear.resolution}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {gear.sensitivityCode && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C4B5FD]/25 bg-[#15151A] p-3.5 sm:p-4">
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
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C4B5FD]/25 bg-[#15151A] p-3.5 sm:p-4">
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

        {/* 7. GALLERY */}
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
                {player.galleryUrls.length} photos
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
