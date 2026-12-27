import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  ExternalLink,
  Globe,
  MapPin,
  Shield,
  Sparkles,
  Tag,
  UserCheck,
} from 'lucide-react'
import { cachedOrgBySlug, cachedEntityCredits, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { SuggestDataButton } from '@/components/contribute/SuggestDataModal'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { GalleryLightbox } from '@/components/ui/GalleryLightbox'
import { EmptyState } from '@/components/ui/EmptyState'
import { teamProfileHref, resolveOrgCountry } from '@/lib/profile-hrefs'
import { playerProfileHref } from '@/lib/player-profile'

export const revalidate = 60

const SOCIAL_ICON_PATHS: Record<string, string> = {
  kick: '/social-icons/kick.svg',
  instagram: '/social-icons/instagram.svg',
  youtube: '/social-icons/youtube.svg',
  x: '/social-icons/x.svg',
  twitter: '/social-icons/x.svg',
  twitch: '/social-icons/twitch.svg',
  liquipedia: '/social-icons/liquipedia.svg',
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const org = await cachedOrgBySlug(slug)
  if (!org) return { title: 'Organisation not found' }

  const title = `${org.name} (${org.shortCode}) — Esports Organisation`
  const description =
    org.bio ||
    `${org.name} (${org.shortCode}) active rosters, creators, and club info.`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: org.logoUrl ? [org.logoUrl] : ['/logo.png'],
    },
  }
}

export default async function OrgDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [org, shell] = await Promise.all([
    cachedOrgBySlug(slug),
    cachedShellData(),
  ])
  if (!org) notFound()

  const displayCountry = resolveOrgCountry(org.region, org.country)
  const regionBadge =
    org.region && org.region.toUpperCase() !== displayCountry.toUpperCase()
      ? `${org.region} · ${displayCountry}`
      : displayCountry || org.region

  const gameBySlug = new Map(shell.games.map((g) => [g.slug, g]))
  const credits = await cachedEntityCredits('org', org.id)

  const resolvePersonHref = (rawName: string): string | null => {
    const clean = rawName.trim().toLowerCase()
    if (!clean) return null
    const creatorMatch = org.creators.find(
      (c) =>
        c.name.trim().toLowerCase() === clean ||
        (c.realName ?? '').trim().toLowerCase() === clean
    )
    if (creatorMatch) return `/creators/${creatorMatch.slug}`

    const playerMatch = org.players.find(
      (p) =>
        p.ign.trim().toLowerCase() === clean ||
        (p.realName ?? '').trim().toLowerCase() === clean
    )
    if (playerMatch) return playerProfileHref(playerMatch.gameSlug, playerMatch.slug)

    return null
  }

  const hasFactCards = Boolean(
    org.headquarters ||
      (org.founders && org.founders.length > 0) ||
      org.ceo ||
      (org.sponsors && org.sponsors.length > 0) ||
      org.aliases.length > 0 ||
      org.disbandedYear
  )

  const sections = [
    ...(org.bio || hasFactCards ? [{ id: 'overview', label: 'Overview' }] : []),
    { id: 'divisions', label: `Divisions (${org.teams.length})` },
    ...(org.creators.length > 0
      ? [{ id: 'creators', label: `Creators (${org.creators.length})` }]
      : []),
    ...(org.galleryUrls.length > 0 ? [{ id: 'gallery', label: 'Gallery' }] : []),
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: org.name,
    alternateName: org.shortCode,
    ...(org.logoUrl ? { logo: org.logoUrl } : {}),
    ...(org.websiteUrl ? { url: org.websiteUrl } : {}),
  }

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
      <PageBackdrop src="/Teams and Organizations Banner.jpg" />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: 'Organisations', href: '/orgs' },
            { label: org.name },
          ]}
        />
      </div>

      {/* 1. CLUB SHOWCASE HERO */}
      <section
        aria-label="Organization overview"
        className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 text-white shadow-2xl backdrop-blur-xl"
      >
        {org.bannerUrl ? (
          <div className="relative h-32 w-full overflow-hidden border-b border-white/10 sm:h-48">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={org.bannerUrl}
              alt={`${org.name} banner`}
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0814] via-[#0B0814]/25 to-transparent"
            />
          </div>
        ) : (
          /* Ambient Brand Aura when no custom banner is uploaded */
          org.logoUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={org.logoUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full object-cover opacity-20 blur-3xl saturate-150 sm:left-16 sm:translate-x-0"
            />
          )
        )}

        <div className={`relative p-5 sm:p-8 ${org.bannerUrl ? '-mt-10 sm:-mt-14' : ''}`}>
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-end sm:text-left">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-3xl border border-white/20 bg-[#120926] p-2.5 shadow-2xl sm:h-32 sm:w-32">
              <Media
                src={org.logoUrl}
                alt={org.name}
                fallbackText={org.shortCode || org.name.slice(0, 3).toUpperCase()}
                priority
                className="h-full w-full"
                imgClassName="h-full w-full object-contain"
                rounded="none"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                {org.shortCode && (
                  <span className="rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wider text-white uppercase">
                    {org.shortCode}
                  </span>
                )}
                <StatusPill status={org.status} />
                <span className="rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#C4A8FF] uppercase">
                  {regionBadge}
                </span>
              </div>

              <h1 className="mt-2.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                {org.name}
              </h1>

              {/* Socials + Website + Suggest Edit */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                {org.websiteUrl && (
                  <a
                    href={org.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-white/[0.06] px-3 text-xs font-bold text-white transition hover:border-[#8E5CF6] hover:bg-[#5B2FA3]/30"
                  >
                    <Globe className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                    Website
                  </a>
                )}
                {org.socials &&
                  Object.entries(org.socials).map(([platform, rawUrl]) => {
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
                  entityType="org"
                  entityId={org.id}
                  entitySlug={org.slug}
                  entityName={org.name}
                  baseSnapshot={{
                    country: org.country,
                    region: org.region,
                    foundedYear: org.foundedYear ?? '',
                    headquarters: org.headquarters ?? '',
                    ceo: org.ceo ?? '',
                    websiteUrl: org.websiteUrl ?? '',
                    instagram: org.socials?.instagram ?? '',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Telemetry Strip */}
        <div className="relative grid grid-cols-2 divide-x divide-y divide-white/10 border-t border-white/10 bg-white/[0.02] sm:grid-cols-5 sm:divide-y-0">
          <div className="px-4 py-3.5 text-center">
            <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
              Divisions
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-white sm:text-2xl">
              {org.teams.length}
            </p>
          </div>
          <div className="px-4 py-3.5 text-center">
            <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
              Active Players
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-emerald-300 sm:text-2xl">
              {org.players.length}
            </p>
          </div>
          <div className="px-4 py-3.5 text-center">
            <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
              Creators
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-white sm:text-2xl">
              {org.creators.length}
            </p>
          </div>
          <div className="px-4 py-3.5 text-center">
            <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
              Founded
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold tabular-nums text-white sm:text-2xl">
              {org.foundedYear ?? '—'}
            </p>
          </div>
          <div className="col-span-2 px-4 py-3.5 text-center sm:col-span-1">
            <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
              Region
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold text-[#C4A8FF] uppercase sm:text-2xl">
              {org.region}
            </p>
          </div>
        </div>
      </section>

      {/* Jump Pill Bar */}
      <nav
        aria-label="Organization sections"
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

      {/* 2. OVERVIEW & KEY FACTS BENTO (Full-width, zero sidebar!) */}
      {(org.bio || hasFactCards) && (
        <section
          id="overview"
          className={`scroll-mt-24 grid grid-cols-1 gap-4 ${
            org.bio && hasFactCards ? 'lg:grid-cols-12' : ''
          }`}
        >
          {org.bio && (
            <div
              className={`rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white backdrop-blur-xl sm:p-6 ${
                hasFactCards ? 'lg:col-span-6' : ''
              }`}
            >
              <h2 className="font-heading text-lg font-bold text-white">
                About {org.name}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-white/80 sm:text-base">
                {org.bio}
              </p>
            </div>
          )}

          {hasFactCards && (
            <div
              className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${
                org.bio ? 'lg:col-span-6' : 'lg:grid-cols-4'
              }`}
            >
              {org.headquarters && (
                <div className="rounded-2xl border border-white/12 bg-[#0B0814]/75 p-4 backdrop-blur-xl">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white/55">
                    <MapPin className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                    Headquarters
                  </div>
                  <p className="mt-1.5 font-heading text-sm font-bold text-white">
                    {org.headquarters}
                  </p>
                </div>
              )}

              {org.founders && org.founders.length > 0 && (
                <div className="rounded-2xl border border-white/12 bg-[#0B0814]/75 p-4 backdrop-blur-xl">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white/55">
                    <Building2 className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                    Founders
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {org.founders.map((founder) => {
                      const href = resolvePersonHref(founder)
                      return href ? (
                        <Link
                          key={founder}
                          href={href}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#8E5CF6]/45 bg-[#5B2FA3]/25 px-2.5 py-1 font-heading text-xs font-bold text-[#C4A8FF] transition hover:border-[#C4A8FF] hover:bg-[#5B2FA3] hover:text-white"
                        >
                          <span>{founder}</span>
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      ) : (
                        <span
                          key={founder}
                          className="inline-flex items-center rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-heading text-xs font-bold text-white"
                        >
                          {founder}
                        </span>
                      )
                    })}
                  </div>
                </div>
              )}

              {org.ceo && (
                <div className="rounded-2xl border border-white/12 bg-[#0B0814]/75 p-4 backdrop-blur-xl">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white/55">
                    <UserCheck className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                    CEO / Lead
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {org.ceo
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .map((ceoName) => {
                        const href = resolvePersonHref(ceoName)
                        return href ? (
                          <Link
                            key={ceoName}
                            href={href}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#8E5CF6]/45 bg-[#5B2FA3]/25 px-2.5 py-1 font-heading text-xs font-bold text-[#C4A8FF] transition hover:border-[#C4A8FF] hover:bg-[#5B2FA3] hover:text-white"
                          >
                            <span>{ceoName}</span>
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        ) : (
                          <span
                            key={ceoName}
                            className="inline-flex items-center rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-heading text-xs font-bold text-white"
                          >
                            {ceoName}
                          </span>
                        )
                      })}
                  </div>
                </div>
              )}

              {org.aliases.length > 0 && (
                <div className="rounded-2xl border border-white/12 bg-[#0B0814]/75 p-4 backdrop-blur-xl">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white/55">
                    <Tag className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                    Also Known As
                  </div>
                  <p className="mt-1.5 font-heading text-sm font-bold text-white">
                    {org.aliases.join(', ')}
                  </p>
                </div>
              )}

              {org.disbandedYear && (
                <div className="rounded-2xl border border-rose-400/25 bg-[#0B0814]/75 p-4 backdrop-blur-xl">
                  <div className="flex items-center gap-2 text-xs font-semibold text-rose-300/80">
                    <Calendar className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
                    Disbanded
                  </div>
                  <p className="mt-1.5 font-mono text-sm font-bold text-rose-200">
                    {org.disbandedYear}
                  </p>
                </div>
              )}

              {org.sponsors && org.sponsors.length > 0 && (
                <div className="rounded-2xl border border-white/12 bg-[#0B0814]/75 p-4 backdrop-blur-xl sm:col-span-2">
                  <p className="text-xs font-semibold text-white/55">
                    Partners &amp; Sponsors
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {org.sponsors.map((sp) => (
                      <span
                        key={sp}
                        className="rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1 text-xs font-semibold text-white/85"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* 3. DIVISIONS & LINEUPS (Compact Esports Division Cards) */}
      <section id="divisions" className="scroll-mt-24 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-[#C4A8FF]" aria-hidden="true" />
            <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
              Divisions &amp; Lineups
            </h2>
          </div>
          <span className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-xs font-semibold text-white/75">
            {org.teams.length} {org.teams.length === 1 ? 'squad' : 'squads'}
          </span>
        </div>

        {org.teams.length === 0 ? (
          <EmptyState
            title="No divisions listed yet"
            description="Active rosters will appear here."
            actionLabel="Browse all players"
            actionHref="/players"
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {org.teams.map((tm) => {
              const game = gameBySlug.get(tm.gameSlug)
              const hasTeamScopedPlayers = org.players.some((p) => p.currentTeamId === tm.id)
              const divisionPlayers = hasTeamScopedPlayers
                ? org.players.filter((p) => p.currentTeamId === tm.id)
                : org.players.filter((p) => !p.currentTeamId && p.gameSlug === tm.gameSlug)
              return (
                <div
                  key={tm.id}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/12 bg-[#0B0814]/80 p-5 text-white backdrop-blur-xl transition duration-200 hover:border-[#8E5CF6]/70"
                >
                  <div
                    aria-hidden="true"
                    className="absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-r from-[#8E5CF6] via-[#C4A8FF]/60 to-transparent opacity-60 transition-opacity group-hover:opacity-100"
                  />

                  <div>
                    <Link
                      href={teamProfileHref(tm.gameSlug, tm.slug)}
                      className="flex items-center gap-4"
                    >
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-[#120926] p-2 transition group-hover:border-[#8E5CF6]/60">
                        {game?.logoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={game.logoUrl}
                            alt={tm.gameName}
                            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
                          />
                        ) : (
                          <span className="font-mono text-xs font-extrabold text-[#C4A8FF]">
                            {game?.shortName || tm.gameSlug.toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-heading text-base font-extrabold text-white group-hover:text-[#C4A8FF] sm:text-lg">
                          {tm.gameFullName || tm.gameName}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <StatusPill status={tm.status} />
                          <span className="font-mono text-[11px] text-white/55">
                            {divisionPlayers.length}{' '}
                            {divisionPlayers.length === 1 ? 'player' : 'players'}
                          </span>
                        </div>
                      </div>
                    </Link>

                    {/* Active Roster Players inside Division */}
                    {divisionPlayers.length > 0 ? (
                      <div className="mt-4 flex flex-wrap gap-1.5 border-t border-white/10 pt-3.5">
                        {divisionPlayers.map((p) => (
                          <Link
                            key={p.id}
                            href={playerProfileHref(p.gameSlug, p.slug)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs transition hover:border-[#8E5CF6]/60 hover:bg-[#5B2FA3]/30"
                          >
                            <span className="font-heading font-bold text-white">
                              {p.ign}
                            </span>
                            {p.role && (
                              <span className="text-[10px] text-white/50">
                                · {p.role}
                              </span>
                            )}
                            {p.tenureType === 'loan' && (
                              <span className="rounded bg-amber-500/20 px-1 py-0.5 font-mono text-[9px] font-bold text-amber-300 uppercase">
                                Loan
                              </span>
                            )}
                            {p.rosterStatus === 'benched' && (
                              <span className="rounded bg-white/10 px-1 py-0.5 font-mono text-[9px] font-bold text-white/60 uppercase">
                                Bench
                              </span>
                            )}
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-4 border-t border-white/10 pt-3 text-xs text-white/45">
                        No active players listed in this division yet.
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="rounded-md border border-white/12 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-bold text-white/65 uppercase">
                      {game?.shortName || tm.gameSlug}
                    </span>
                    <Link
                      href={teamProfileHref(tm.gameSlug, tm.slug)}
                      className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#C4A8FF] hover:text-white"
                    >
                      View Roster
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* 4. CREATORS & TALENT (2-col on mobile, 4-col on desktop) */}
      {org.creators.length > 0 && (
        <section id="creators" className="scroll-mt-24 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-amber-300" aria-hidden="true" />
              <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
                Creators &amp; Talent
              </h2>
            </div>
            <span className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-xs font-semibold text-white/75">
              {org.creators.length} {org.creators.length === 1 ? 'member' : 'members'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {org.creators.map((c) => (
              <Link
                key={c.id}
                href={`/creators/${c.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-white/12 bg-[#0B0814]/75 p-3.5 text-white backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-[#8E5CF6]/70 hover:bg-[#120926]/90 sm:flex-row sm:items-center sm:gap-3.5 sm:p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#120926]">
                    <Media
                      src={c.photoUrl}
                      alt={c.name}
                      fallbackText={c.name}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover object-top"
                      rounded="none"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-heading text-sm font-bold text-white group-hover:text-[#C4A8FF]">
                      {c.name}
                    </p>
                    {c.realName && (
                      <p className="truncate text-[11px] text-white/55">
                        {c.realName}
                      </p>
                    )}
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      <span className="inline-block rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#C4A8FF] capitalize">
                        {c.category}
                      </span>
                      {c.gameName && (
                        <span className="inline-block rounded-md border border-[#8E5CF6]/35 bg-[#5B2FA3]/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white/80 uppercase">
                          {c.gameName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <ArrowUpRight
                  className="hidden h-4 w-4 shrink-0 text-white/35 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#C4A8FF] sm:block"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 5. GALLERY & CREDITS */}
      {org.galleryUrls.length > 0 && (
        <section id="gallery" className="scroll-mt-24 space-y-3">
          <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
            Gallery
          </h2>
          <GalleryLightbox images={org.galleryUrls} title={org.name} />
        </section>
      )}

      <CreditsBar credits={credits} />
    </div>
  )
}
