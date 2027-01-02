import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { resolveOgImage } from '@/lib/seo'
import { ShareButton } from '@/components/ui/ShareButton'
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Crown,
  Medal,
  Building2,
  Calendar,
  ExternalLink,
  Globe,
  Images,
  MapPin,
  Shield,
  Tag,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react'
import { cachedOrgBySlug, cachedEntityCredits, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { SuggestDataButton } from '@/components/contribute/SuggestDataModal'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { CountryFlag } from '@/components/ui/CountryFlag'
import { GalleryLightbox } from '@/components/ui/GalleryLightbox'
import { EmptyState } from '@/components/ui/EmptyState'
import { teamProfileHref } from '@/lib/profile-hrefs'
import { playerProfileHref } from '@/lib/player-profile'
import { getGameCardTheme } from '@/lib/game-theme'

export const revalidate = 300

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

  const img = resolveOgImage(
    org.logoUrl,
    org.teams?.find((t) => t.logoUrl)?.logoUrl
  )

  return {
    title,
    description,
    alternates: { canonical: `/orgs/${org.slug}` },
    openGraph: {
      title,
      description,
      siteName: 'EsportsTalks',
      url: `/orgs/${org.slug}`,
      images: [{ url: img, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [img],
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

  const regionBadge = org.region || ''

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
    ...(org.collectiveAchievements && org.collectiveAchievements.length > 0
      ? [{ id: 'achievements', label: `Achievements (${org.collectiveAchievements.length})` }]
      : []),
    ...(org.galleryUrls.length > 0
      ? [{ id: 'gallery', label: `Gallery (${org.galleryUrls.length})` }]
      : []),
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: org.name,
    alternateName: org.shortCode,
    ...(org.logoUrl ? { logo: org.logoUrl } : {}),
    ...(org.websiteUrl ? { url: org.websiteUrl } : {}),
  }

  const socialEntries = org.socials
    ? Object.entries(org.socials).filter(
        ([, rawUrl]) => typeof rawUrl === 'string' && rawUrl.trim().length > 0
      )
    : []

  return (
    <div className="min-h-screen bg-[#07060B] pb-14 text-white sm:pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      {/* 1. MATTE OBSIDIAN CLUB HERO */}
      <section
        aria-label="Organization overview"
        className="relative overflow-hidden border-b border-white/[0.08] bg-[#0B0B10] pt-0"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C4B5FD]/50 to-transparent"
        />

        {org.bannerUrl && (
          <div className="relative h-28 w-full overflow-hidden border-b border-white/[0.07] sm:h-44 lg:h-52">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={org.bannerUrl}
              alt={`${org.name} banner`}
              className="h-full w-full object-cover opacity-80"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B10] via-[#0B0B10]/45 to-transparent"
            />
          </div>
        )}

        <div className="mx-auto w-full max-w-[1600px] px-3.5 sm:px-6 lg:px-8">
          <div className={`${org.bannerUrl ? 'pt-3' : 'pt-4 sm:pt-5'} [&_a]:text-[#9CA3AF] [&_a:hover]:text-white [&_span]:text-zinc-300`}>
            <Breadcrumbs
              items={[
                { label: 'Organisations', href: '/orgs' },
                { label: org.name },
              ]}
            />
          </div>

          <div className={`pb-5 sm:pb-7 ${org.bannerUrl ? 'pt-2 sm:pt-3' : 'pt-4 sm:pt-6'}`}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
              {/* Frameless transparent org logo */}
              <div className="flex h-20 w-20 shrink-0 items-center justify-center sm:h-28 sm:w-28">
                <Media
                  src={org.logoUrl}
                  alt={org.name}
                  fallbackText={org.shortCode || org.name.slice(0, 3).toUpperCase()}
                  priority
                  className="h-full w-full bg-transparent"
                  imgClassName="h-full w-full object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]"
                  rounded="none"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    Esports Organisation
                  </span>
                  {org.shortCode && (
                    <span className="rounded border border-white/[0.1] bg-[#15151A] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#C4B5FD] uppercase">
                      {org.shortCode}
                    </span>
                  )}
                  <StatusPill status={org.status} />
                  {regionBadge && (
                    <span className="inline-flex items-center rounded-md border border-white/[0.09] bg-[#15151A] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-zinc-200 uppercase">
                      <CountryFlag value={regionBadge} />
                    </span>
                  )}
                </div>

                <h1 className="mt-2 font-heading text-3xl leading-[1.05] font-black tracking-tight text-white uppercase sm:text-5xl xl:text-[54px]">
                  {org.name}
                </h1>

                {/* Socials + Website + Suggest Edit */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2 sm:mt-4">
                  {org.websiteUrl && (
                    <a
                      href={org.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#15151A] px-3 font-mono text-[11px] font-semibold text-white transition hover:border-white/[0.22] hover:bg-white/[0.06]"
                    >
                      <Globe className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                      Website
                    </a>
                  )}
                  {socialEntries.map(([platform, rawUrl]) => {
                    const url = typeof rawUrl === 'string' ? rawUrl : ''
                    const iconPath = SOCIAL_ICON_PATHS[platform.toLowerCase()]
                    return (
                      <a
                        key={platform}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${platform} profile`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-[#15151A] text-zinc-300 transition hover:border-white/[0.22] hover:bg-white/[0.06] hover:text-white"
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
                  <ShareButton title={org.name} size="sm" />
                  <SuggestDataButton
                    entityType="org"
                    entityId={org.id}
                    entitySlug={org.slug}
                    entityName={org.name}
                    baseSnapshot={{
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

          {/* Editorial Telemetry Stat Strip */}
          <div className="grid grid-cols-2 border-t border-white/[0.08] py-3 sm:grid-cols-5 sm:py-4">
            <div className="border-r border-b border-white/[0.08] pr-3 pb-3 sm:border-b-0 sm:pr-6 sm:pb-0">
              <p className="font-heading text-xl font-black tracking-tight text-white tabular-nums sm:text-[26px]">
                {org.teams.length}
              </p>
              <p className="mt-0.5 text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Divisions
              </p>
            </div>
            <div className="border-b border-white/[0.08] pb-3 pl-3 sm:border-r sm:border-b-0 sm:pr-6 sm:pb-0 sm:pl-6">
              <p className="font-heading text-xl font-black tracking-tight text-emerald-300 tabular-nums sm:text-[26px]">
                {org.players.length}
              </p>
              <p className="mt-0.5 text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Active Players
              </p>
            </div>
            <div className="border-r border-white/[0.08] pt-3 pr-3 sm:pt-0 sm:pr-6 sm:pl-6">
              <p className="font-heading text-xl font-black tracking-tight text-white tabular-nums sm:text-[26px]">
                {org.creators.length}
              </p>
              <p className="mt-0.5 text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Creators
              </p>
            </div>
            <div className="pt-3 pl-3 sm:border-r sm:border-white/[0.08] sm:pt-0 sm:pr-6 sm:pl-6">
              <p className="font-mono text-xl font-black tracking-tight text-white tabular-nums sm:text-[26px]">
                {org.foundedYear ?? '—'}
              </p>
              <p className="mt-0.5 text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Founded
              </p>
            </div>
            <div className="col-span-2 border-t border-white/[0.08] pt-3 sm:col-span-1 sm:border-t-0 sm:pt-0 sm:pl-6">
              <p className="truncate font-mono text-xl font-black tracking-tight text-amber-300 tabular-nums sm:text-[26px]">
                {org.earnings.estimatedTotalUsd >= 1_000_000
                  ? `$${(org.earnings.estimatedTotalUsd / 1_000_000).toFixed(2)}M`
                  : org.earnings.estimatedTotalUsd >= 1_000
                    ? `$${(org.earnings.estimatedTotalUsd / 1_000).toFixed(1)}K`
                    : org.earnings.estimatedTotalUsd > 0
                      ? `$${org.earnings.estimatedTotalUsd.toLocaleString()}`
                      : (org.region || 'Global')}
              </p>
              <p className="mt-0.5 text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                {org.earnings.estimatedTotalUsd > 0
                  ? `Est. Earnings${org.earnings.eventsCount > 0 ? ` · ${org.earnings.eventsCount} ev` : ''}`
                  : 'Region'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN FULL-WIDTH CONTENT */}
      <main className="mx-auto w-full max-w-[1600px] space-y-6 px-3.5 pt-5 sm:space-y-8 sm:px-6 sm:pt-7 lg:px-8">
        {/* Section Jump Bar */}
        <nav
          aria-label="Organization sections"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
        >
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="inline-flex shrink-0 items-center rounded-lg border border-white/[0.09] bg-[#111115] px-3.5 py-2 font-mono text-[11px] font-bold tracking-wider text-zinc-300 uppercase transition hover:border-white/[0.2] hover:bg-[#15151A] hover:text-white"
            >
              {s.label}
            </a>
          ))}
        </nav>

        {/* 2. OVERVIEW & CLUB DOSSIER */}
        {(org.bio || hasFactCards) && (
          <section
            id="overview"
            className={`scroll-mt-24 grid grid-cols-1 gap-3.5 sm:gap-4 ${
              org.bio && hasFactCards ? 'lg:grid-cols-12' : ''
            }`}
          >
            {org.bio && (
              <div
                className={`overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111115] ${
                  hasFactCards ? 'lg:col-span-6' : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#15151A] px-3.5 py-3 sm:px-5 sm:py-3.5">
                  <p className="text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                    Club Profile
                  </p>
                  <span className="font-mono text-[10px] font-semibold text-[#C4B5FD] uppercase">
                    {org.shortCode || org.region}
                  </span>
                </div>
                <div className="p-3.5 sm:p-5">
                  <h2 className="font-heading text-lg font-black tracking-tight text-white uppercase sm:text-xl">
                    About {org.name}
                  </h2>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-[#A1A1AA] sm:text-sm">
                    {org.bio}
                  </p>
                </div>
              </div>
            )}

            {hasFactCards && (
              <div
                className={`grid grid-cols-2 gap-2.5 sm:gap-3.5 ${
                  org.bio ? 'lg:col-span-6' : 'lg:grid-cols-4'
                }`}
              >
                {org.headquarters && (
                  <div className="rounded-2xl border border-white/[0.09] bg-[#111115] p-3.5 sm:p-5">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C4B5FD]" aria-hidden="true" />
                      HQ
                    </div>
                    <p className="mt-2 font-heading text-sm font-black tracking-tight text-white sm:text-base">
                      {org.headquarters}
                    </p>
                  </div>
                )}

                {org.founders && org.founders.length > 0 && (
                  <div className="col-span-2 rounded-2xl border border-white/[0.09] bg-[#111115] p-3.5 sm:col-span-1 sm:p-5">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-[#C4B5FD]" aria-hidden="true" />
                      Founders
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {org.founders.map((founder) => {
                        const href = resolvePersonHref(founder)
                        return href ? (
                          <Link
                            key={founder}
                            href={href}
                            className="inline-flex items-center gap-1 rounded-md border border-[#C4B5FD]/30 bg-[#15151A] px-2 py-1 font-heading text-xs font-bold text-[#C4B5FD] transition hover:border-[#C4B5FD]/60 hover:text-white"
                          >
                            <span>{founder}</span>
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        ) : (
                          <span
                            key={founder}
                            className="inline-flex items-center rounded-md border border-white/[0.08] bg-[#15151A] px-2 py-1 font-heading text-xs font-bold text-white"
                          >
                            {founder}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                )}

                {org.ceo && (
                  <div className="col-span-2 rounded-2xl border border-white/[0.09] bg-[#111115] p-3.5 sm:col-span-1 sm:p-5">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#C4B5FD]" aria-hidden="true" />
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
                              className="inline-flex items-center gap-1 rounded-md border border-[#C4B5FD]/30 bg-[#15151A] px-2 py-1 font-heading text-xs font-bold text-[#C4B5FD] transition hover:border-[#C4B5FD]/60 hover:text-white"
                            >
                              <span>{ceoName}</span>
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          ) : (
                            <span
                              key={ceoName}
                              className="inline-flex items-center rounded-md border border-white/[0.08] bg-[#15151A] px-2 py-1 font-heading text-xs font-bold text-white"
                            >
                              {ceoName}
                            </span>
                          )
                        })}
                    </div>
                  </div>
                )}

                {org.aliases.length > 0 && (
                  <div className="rounded-2xl border border-white/[0.09] bg-[#111115] p-3.5 sm:p-5">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                      <Tag className="h-3.5 w-3.5 shrink-0 text-[#C4B5FD]" aria-hidden="true" />
                      Aliases
                    </div>
                    <p className="mt-2 font-heading text-sm font-bold text-white">
                      {org.aliases.join(', ')}
                    </p>
                  </div>
                )}

                {org.disbandedYear && (
                  <div className="rounded-2xl border border-rose-500/25 bg-[#111115] p-3.5 sm:p-5">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-rose-300/90 uppercase">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-rose-300" aria-hidden="true" />
                      Disbanded
                    </div>
                    <p className="mt-2 font-mono text-base font-black tabular-nums text-rose-200">
                      {org.disbandedYear}
                    </p>
                  </div>
                )}

                {org.sponsors && org.sponsors.length > 0 && (
                  <div className="col-span-2 rounded-2xl border border-white/[0.09] bg-[#111115] p-3.5 sm:p-5">
                    <p className="text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                      Partners &amp; Sponsors
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {org.sponsors.map((sp) => (
                        <span
                          key={sp}
                          className="rounded-md border border-white/[0.08] bg-[#15151A] px-2.5 py-1 font-mono text-[11px] font-semibold text-zinc-200"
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

        {/* 4. DIVISIONS & LINEUPS */}
        <section id="divisions" className="scroll-mt-24 space-y-3.5 sm:space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                Competitive Squads
              </p>
              <h2 className="mt-1 flex items-center gap-2 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                <Shield className="h-5 w-5 text-[#C4B5FD]" aria-hidden="true" />
                Divisions &amp; Lineups
              </h2>
            </div>
            <span className="rounded-md border border-white/[0.09] bg-[#15151A] px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-zinc-300 uppercase">
              {org.teams.length} {org.teams.length === 1 ? 'Squad' : 'Squads'}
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
                const theme = getGameCardTheme(tm.gameSlug)
                const headerBg = theme.backdrop
                const hasTeamScopedPlayers = org.players.some((p) => p.currentTeamId === tm.id)
                const divisionPlayers = hasTeamScopedPlayers
                  ? org.players.filter((p) => p.currentTeamId === tm.id)
                  : org.players.filter((p) => !p.currentTeamId && p.gameSlug === tm.gameSlug)

                return (
                  <article
                    key={tm.id}
                    className={`group flex flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.09] bg-[#111115] transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] ${theme.topRailClass}`}
                  >
                    <div>
                      {/* Game-Themed World Backdrop Header */}
                      <Link
                        href={teamProfileHref(tm.gameSlug, tm.slug)}
                        className="relative flex h-28 items-end overflow-hidden border-b border-white/[0.08] bg-[#15151A] p-4 sm:h-32 sm:p-5"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={headerBg}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-75 transition duration-500 group-hover:scale-105 group-hover:opacity-90"
                        />
                        {/* Subtle game-color matte gradient wash */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background: `linear-gradient(105deg, rgba(11,11,16,0.92) 0%, rgba(11,11,16,0.62) 55%, ${theme.washRgba} 100%)`,
                          }}
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#111115] to-transparent"
                        />

                        <div className="relative z-10 flex w-full items-center gap-3.5">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center sm:h-14 sm:w-14">
                            {game?.logoUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={game.logoUrl}
                                alt={tm.gameName}
                                className="h-full w-full object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] transition-transform duration-200 group-hover:scale-105"
                              />
                            ) : (
                              <span className={`font-mono text-sm font-black ${theme.textClass}`}>
                                {game?.shortName || tm.gameSlug.toUpperCase()}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className={`font-mono text-[9px] font-bold tracking-[0.18em] uppercase ${theme.textClass}`}>
                              {game?.shortName || tm.gameSlug} Division
                            </p>
                            <h3 className="mt-0.5 truncate font-heading text-lg font-black leading-tight tracking-tight text-white uppercase sm:text-xl">
                              {tm.gameFullName || tm.gameName}
                            </h3>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <StatusPill status={tm.status} />
                              <span className="font-mono text-[10px] font-bold tabular-nums text-zinc-200 uppercase">
                                {divisionPlayers.length}{' '}
                                {divisionPlayers.length === 1 ? 'Player' : 'Players'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </Link>

                      {/* Upgraded Active Roster Player Tiles — Frameless Bigger Portrait */}
                      <div className="p-3.5 sm:p-4">
                        {divisionPlayers.length > 0 ? (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {divisionPlayers.map((p) => (
                              <Link
                                key={p.id}
                                href={playerProfileHref(p.gameSlug, p.slug)}
                                className={`group/player flex min-h-[64px] min-w-0 items-center overflow-hidden rounded-xl border border-white/[0.08] bg-[#15151A]/85 transition duration-150 hover:bg-[#191922] ${theme.playerHoverBorder}`}
                              >
                                <div className="relative h-16 w-14 shrink-0 overflow-hidden sm:h-[68px] sm:w-16">
                                  <Media
                                    src={p.photoUrl}
                                    alt={p.ign}
                                    fallbackText={p.ign}
                                    className="h-full w-full"
                                    imgClassName="h-full w-full object-cover object-top transition duration-300 group-hover/player:scale-105"
                                    rounded="none"
                                  />
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-[#15151A]/90 to-transparent"
                                  />
                                </div>
                                <div className="min-w-0 flex-1 px-3 py-2">
                                  <div className="flex items-center gap-1.5">
                                    <p className="truncate font-heading text-sm font-black tracking-tight text-white uppercase">
                                      {p.ign}
                                    </p>
                                    {p.tenureType === 'loan' && (
                                      <span className="shrink-0 rounded bg-amber-500/20 px-1 py-0.5 font-mono text-[8px] font-bold text-amber-300 uppercase">
                                        Loan
                                      </span>
                                    )}
                                    {p.rosterStatus === 'benched' && (
                                      <span className="shrink-0 rounded bg-white/[0.08] px-1 py-0.5 font-mono text-[8px] font-bold text-zinc-400 uppercase">
                                        Bench
                                      </span>
                                    )}
                                  </div>
                                  <p className="truncate font-mono text-[9px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
                                    {p.role || 'Active Player'}
                                  </p>
                                </div>
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <p className="py-2 text-xs text-[#71717A]">
                            No active players listed in this division yet.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-white/[0.07] bg-[#0E0E13] px-4 py-2.5 sm:px-5 sm:py-3">
                      <span
                        className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider uppercase"
                        style={{ color: theme.accentHex }}
                      >
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: theme.accentHex }}
                        />
                        {game?.shortName || tm.gameSlug}
                      </span>
                      <Link
                        href={teamProfileHref(tm.gameSlug, tm.slug)}
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-zinc-200 uppercase transition hover:text-white"
                      >
                        View Roster
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        {/* 5. CREATORS & TALENT */}
        {org.creators.length > 0 && (
          <section id="creators" className="scroll-mt-24 space-y-3.5 sm:space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.08] pb-3">
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  Roster &amp; Content
                </p>
                <h2 className="mt-1 flex items-center gap-2 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                  <Users className="h-5 w-5 text-[#C4B5FD]" aria-hidden="true" />
                  Creators &amp; Talent
                </h2>
              </div>
              <span className="rounded-md border border-white/[0.09] bg-[#15151A] px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-zinc-300 uppercase">
                {org.creators.length} {org.creators.length === 1 ? 'Member' : 'Members'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {org.creators.map((c) => {
                const creatorTheme = getGameCardTheme(c.gameSlug || c.gameName)
                return (
                  <Link
                    key={c.id}
                    href={`/creators/${c.slug}`}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111115] transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.22]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#171520]">
                      <Media
                        src={c.photoUrl}
                        alt={c.name}
                        fallbackText={c.name}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                        rounded="none"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111115] via-[#111115]/20 to-transparent" />
                      <ArrowUpRight
                        className="absolute top-2.5 right-2.5 h-4 w-4 text-white/60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-3 sm:p-3.5">
                      <div>
                        <p className="truncate font-heading text-sm font-black tracking-tight text-white group-hover:text-[#C4B5FD]">
                          {c.name}
                        </p>
                        {c.realName && (
                          <p className="truncate text-[11px] text-[#9CA3AF]">
                            {c.realName}
                          </p>
                        )}
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-white/[0.06] pt-2">
                        <span className="rounded border border-white/[0.08] bg-[#15151A] px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-zinc-300 uppercase">
                          {c.category}
                        </span>
                        {c.gameName && (
                          <span className={`rounded border border-white/[0.08] bg-[#15151A] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${creatorTheme.textClass}`}>
                            {c.gameName}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        {/* 3. COLLECTIVE ORG ACHIEVEMENTS & HONORS (Minimalist Matte Obsidian) */}
        {org.collectiveAchievements && org.collectiveAchievements.length > 0 && (() => {
          const sortedAch = [...org.collectiveAchievements].sort((a, b) => {
            const yDiff = (Number(b.year) || 0) - (Number(a.year) || 0)
            if (yDiff !== 0) return yDiff
            const pA = a.placement && a.placement > 0 ? a.placement : 999
            const pB = b.placement && b.placement > 0 ? b.placement : 999
            if (pA !== pB) return pA - pB
            return (b.prizeUsd || 0) - (a.prizeUsd || 0)
          })
          const golds = sortedAch.filter((a) => a.category === 'champion' || a.placement === 1).length
          const silvers = sortedAch.filter((a) => a.category === 'runner_up' || a.placement === 2).length
          const bronzes = sortedAch.filter((a) => a.category === 'podium' || a.placement === 3).length
          const totalAch = sortedAch.length
          const earningsLabel =
            org.earnings.estimatedTotalUsd >= 1_000_000
              ? `$${(org.earnings.estimatedTotalUsd / 1_000_000).toFixed(2)}M`
              : org.earnings.estimatedTotalUsd >= 1_000
                ? `$${(org.earnings.estimatedTotalUsd / 1_000).toFixed(1)}K`
                : org.earnings.estimatedTotalUsd > 0
                  ? `$${org.earnings.estimatedTotalUsd.toLocaleString()}`
                  : null

          return (
            <section
              id="achievements"
              className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0B10]"
            >
              {/* Minimalist Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#15151A] px-4 py-3.5 sm:px-6">
                <div className="flex items-center gap-3">
                  <Trophy className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                  <div>
                    <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                      All Rosters Combined
                    </p>
                    <h2 className="font-heading text-base font-black tracking-tight text-white uppercase sm:text-lg">
                      Achievements &amp; Honors
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                  {earningsLabel && (
                    <span className="font-bold text-emerald-400">
                      {earningsLabel} Est.
                    </span>
                  )}
                  <span className="text-white/20">·</span>
                  <span className="text-[#9CA3AF] uppercase">
                    {totalAch} Honors
                  </span>
                </div>
              </div>

              {/* Clean Hairline-Divided Medal Tally (no loud boxes) */}
              <div className="grid grid-cols-2 border-b border-white/[0.08] bg-[#0F0F14] sm:grid-cols-4">
                <div className="border-r border-b border-white/[0.07] px-4 py-3 sm:border-b-0 sm:px-6">
                  <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                    <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle" />
                    Champions (1st)
                  </p>
                  <p className="mt-1 font-mono text-xl font-black text-white tabular-nums">
                    {golds}
                  </p>
                </div>
                <div className="border-b border-white/[0.07] px-4 py-3 sm:border-r sm:border-b-0 sm:px-6">
                  <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                    <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-zinc-300 align-middle" />
                    Runner-Up (2nd)
                  </p>
                  <p className="mt-1 font-mono text-xl font-black text-white tabular-nums">
                    {silvers}
                  </p>
                </div>
                <div className="border-r border-white/[0.07] px-4 py-3 sm:px-6">
                  <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                    <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-orange-400 align-middle" />
                    Podium (3rd)
                  </p>
                  <p className="mt-1 font-mono text-xl font-black text-white tabular-nums">
                    {bronzes}
                  </p>
                </div>
                <div className="px-4 py-3 sm:px-6">
                  <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                    Gold Rate
                  </p>
                  <p className="mt-1 font-mono text-xl font-black text-white tabular-nums">
                    {totalAch > 0 ? `${Math.round((golds / totalAch) * 100)}%` : '0%'}
                  </p>
                </div>
              </div>

              {/* Minimal Matte Cards with Tournament Logo + Position */}
              <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
                {sortedAch.map((ach) => {
                  const isChamp = ach.category === 'champion' || ach.placement === 1
                  const isRunner = ach.category === 'runner_up' || ach.placement === 2
                  const isPodium = ach.category === 'podium' || ach.placement === 3
                  const posColor = isChamp
                    ? 'text-amber-300'
                    : isRunner
                      ? 'text-zinc-200'
                      : isPodium
                        ? 'text-orange-300'
                        : 'text-[#9CA3AF]'
                  const posLabel = isChamp
                    ? '1ST'
                    : isRunner
                      ? '2ND'
                      : isPodium
                        ? '3RD'
                        : ach.placement
                          ? `#${ach.placement}`
                          : 'HONOR'
                  const prizeStr =
                    ach.prizeUsd >= 1_000_000
                      ? `$${(ach.prizeUsd / 1_000_000).toFixed(2)}M`
                      : ach.prizeUsd > 0
                        ? `$${ach.prizeUsd.toLocaleString()}`
                        : ach.prizeInr > 0
                          ? `₹${Math.round(ach.prizeInr / 100_000)}L`
                          : null

                  const cardInner = (
                    <>
                      <div className="flex items-start gap-3">
                        {/* Frameless Tournament Logo */}
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center">
                          {ach.tournamentLogoUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={ach.tournamentLogoUrl}
                              alt={ach.tournamentName}
                              className="h-full w-full object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]"
                            />
                          ) : (
                            <Trophy className="h-5 w-5 text-[#52525B]" aria-hidden="true" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                            <span className={`font-bold tracking-wider uppercase ${posColor}`}>
                              {posLabel}
                            </span>
                            <span className="truncate text-[#9CA3AF] tabular-nums uppercase">
                              {ach.gameName}{ach.year ? ` · ${ach.year}` : ''}
                            </span>
                          </div>
                          <h3 className="mt-1 line-clamp-2 font-heading text-[13px] font-bold leading-snug tracking-tight text-white uppercase group-hover:text-[#C4B5FD]">
                            {ach.tournamentName || ach.title}
                          </h3>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 font-mono text-[10px]">
                        <span className="truncate text-[#9CA3AF]">
                          {ach.holderName}
                        </span>
                        {prizeStr && (
                          <span className="shrink-0 font-bold text-emerald-400 tabular-nums">
                            {prizeStr}
                          </span>
                        )}
                      </div>
                    </>
                  )

                  return ach.tournamentSlug ? (
                    <Link
                      key={ach.id}
                      href={`/${ach.gameSlug}/tournaments/${ach.tournamentSlug}`}
                      className="group flex flex-col justify-between rounded-xl border border-white/[0.07] bg-[#111115] p-3.5 transition hover:border-white/[0.18] hover:bg-[#16161C]"
                    >
                      {cardInner}
                    </Link>
                  ) : (
                    <article
                      key={ach.id}
                      className="group flex flex-col justify-between rounded-xl border border-white/[0.07] bg-[#111115] p-3.5 transition hover:border-white/[0.16] hover:bg-[#16161C]"
                    >
                      {cardInner}
                    </article>
                  )
                })}
              </div>
            </section>
          )
        })()}

        {/* 5. GALLERY */}
        {org.galleryUrls.length > 0 && (
          <section id="gallery" className="scroll-mt-24 space-y-3.5 sm:space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.08] pb-3">
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  Media Archive
                </p>
                <h2 className="mt-1 flex items-center gap-2 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                  <Images className="h-5 w-5 text-[#C4B5FD]" aria-hidden="true" />
                  Gallery
                </h2>
              </div>
              <span className="rounded-md border border-white/[0.09] bg-[#15151A] px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-zinc-300 uppercase">
                {org.galleryUrls.length}{' '}
                {org.galleryUrls.length === 1 ? 'Photo' : 'Photos'}
              </span>
            </div>
            <GalleryLightbox images={org.galleryUrls} title={org.name} />
          </section>
        )}

        {/* 6. CREDITS */}
        <CreditsBar credits={credits} />
      </main>
    </div>
  )
}
