import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, ExternalLink, Globe, Shield, Users } from 'lucide-react'
import { cachedOrgBySlug, cachedEntityCredits, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { SuggestDataButton } from '@/components/contribute/SuggestDataModal'
import { InShort } from '@/components/wiki/InShort'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { GalleryLightbox } from '@/components/ui/GalleryLightbox'
import { EmptyState } from '@/components/ui/EmptyState'
import { teamProfileHref, resolveOrgCountry } from '@/lib/profile-hrefs'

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

  return {
    title: `${org.name} (${org.shortCode})`,
    description:
      org.bio ||
      `${org.name} is an esports organisation based in ${org.country}.`,
    openGraph: {
      title: org.name,
      description: org.bio || `${org.name} — EsportsTalks`,
      images: org.bannerUrl
        ? [org.bannerUrl]
        : org.logoUrl
          ? [org.logoUrl]
          : ['/logo.png'],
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

  const sections = [
    { id: 'overview', label: 'Overview' },
    { id: 'divisions', label: 'Divisions & Lineups' },
    ...(org.creators.length > 0 ? [{ id: 'creators', label: 'Creators' }] : []),
    { id: 'dossier', label: 'Club Dossier' },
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
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Teams and Organizations Banner.jpg" />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: 'Organisations', href: '/orgs' },
            { label: org.name },
          ]}
        />
      </div>

      {/* 1. CLUB HQ HERO BANNER */}
      <section
        aria-label="Organization overview"
        className="overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/65 text-white shadow-2xl backdrop-blur-xl"
      >
        {org.bannerUrl && (
          <div className="h-[150px] w-full overflow-hidden border-b border-white/10 sm:h-[200px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={org.bannerUrl}
              alt={`${org.name} banner`}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            {/* Left: Framed Org Logo + Identity */}
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="mx-auto flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/25 bg-white/95 p-3 shadow-xl sm:mx-0 sm:h-36 sm:w-36">
                {org.logoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={org.logoUrl}
                    alt={org.name}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span className="font-heading text-2xl font-extrabold text-[#190D33]">
                    {org.shortCode || org.name.slice(0, 3).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="min-w-0 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span className="rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
                    {org.shortCode}
                  </span>
                  <StatusPill status={org.status} />
                  <span className="rounded-md border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                    {regionBadge}
                  </span>
                </div>

                <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                  {org.name}
                </h1>

                <p className="mt-1.5 text-sm text-white/75">
                  {[
                    org.foundedYear ? `Est. ${org.foundedYear}` : null,
                    org.headquarters,
                    org.ceo ? `CEO: ${org.ceo}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || `${displayCountry} Esports Organization`}
                </p>

                {/* Socials + Website + Suggest Edit */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  {org.websiteUrl && (
                    <a
                      href={org.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-bold text-white transition hover:border-[#A855F7] hover:bg-white/20"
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
                    variant="compact"
                  />
                </div>
              </div>
            </div>

            {/* Right: 4 Compact Club Telemetry Tiles */}
            <div className="grid grid-cols-2 gap-3 lg:w-[300px] lg:shrink-0">
              <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                  <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                  Divisions
                </div>
                <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-white">
                  {org.teams.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  Creators
                </div>
                <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-white">
                  {org.creators.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
                <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                  Founded
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-white">
                  {org.foundedYear ?? '—'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
                <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                  Region
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-amber-300 uppercase">
                  {org.region}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Section Jump Pill Bar */}
      <nav
        aria-label="Organization sections"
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

      {/* 3. Balanced Row 1: Overview (Left) + Club Dossier (Right) */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <section id="overview" className="scroll-mt-24 space-y-4">
          <InShort
            variant="dark"
            clauses={[
              `${org.name} (${org.shortCode}) is an esports organisation based in ${displayCountry}.`,
              org.foundedYear ? `Founded in ${org.foundedYear}.` : null,
              org.teams.length > 0
                ? `Fields ${org.teams.length} active division${org.teams.length > 1 ? 's' : ''}.`
                : null,
            ]}
          />

          {org.bio && (
            <div className="rounded-2xl border border-white/15 bg-[#0B0814]/55 p-6 backdrop-blur-xl">
              <p className="font-mono text-[10px] font-bold tracking-widest text-[#C4A8FF] uppercase">
                About {org.shortCode}
              </p>
              <p className="mt-2 leading-relaxed text-[#E8E2F5]">{org.bio}</p>
            </div>
          )}
        </section>

        <section
          id="dossier"
          className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/55 p-6 text-white backdrop-blur-xl"
        >
          <p className="font-mono text-[10px] font-bold tracking-widest text-[#C4A8FF] uppercase">
            Club Dossier
          </p>
          <dl className="mt-4 divide-y divide-white/10 text-sm">
            {org.founders && org.founders.length > 0 && (
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-white/65">Founders</dt>
                <dd className="text-right font-semibold text-white">
                  {org.founders.join(', ')}
                </dd>
              </div>
            )}
            {org.ceo && (
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-white/65">CEO</dt>
                <dd className="text-right font-semibold text-white">{org.ceo}</dd>
              </div>
            )}
            {org.headquarters && (
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-white/65">Headquarters</dt>
                <dd className="text-right font-medium text-white">
                  {org.headquarters}
                </dd>
              </div>
            )}
            {org.sponsors && org.sponsors.length > 0 && (
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-white/65">Sponsors</dt>
                <dd className="text-right font-medium text-white">
                  {org.sponsors.join(', ')}
                </dd>
              </div>
            )}
            {org.disbandedYear && (
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-white/65">Disbanded</dt>
                <dd className="font-mono font-medium text-white">
                  {org.disbandedYear}
                </dd>
              </div>
            )}
            {org.aliases.length > 0 && (
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-white/65">Also known as</dt>
                <dd className="text-right font-medium text-white">
                  {org.aliases.join(', ')}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-white/65">Region</dt>
              <dd className="font-mono font-semibold text-[#C4A8FF] uppercase">
                {org.region} · {org.country}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* 4. Full-Width Divisions & Lineups (Game Logo + Game Name, no repeated org name) */}
      <section id="divisions" className="mt-8 scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="font-mono text-[10px] font-bold tracking-widest text-[#C4A8FF] uppercase">
              Active Esports Titles
            </span>
            <h2 className="mt-0.5 font-heading text-2xl font-extrabold text-white">
              Divisions &amp; Lineups
            </h2>
          </div>
          <span className="font-mono text-xs text-white/65">
            {org.teams.length} {org.teams.length === 1 ? 'division' : 'divisions'}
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {org.teams.map((tm) => {
              const game = gameBySlug.get(tm.gameSlug)
              return (
                <Link
                  key={tm.id}
                  href={teamProfileHref(tm.gameSlug, tm.slug)}
                  className="group flex flex-col justify-between rounded-2xl border border-white/15 bg-[#0B0814]/55 p-5 text-white backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-[#A855F7] hover:bg-[#0B0814]/75"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white/95 p-1.5 shadow-sm">
                        {game?.logoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={game.logoUrl}
                            alt={tm.gameName}
                            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
                          />
                        ) : (
                          <span className="font-mono text-xs font-extrabold text-[#190D33]">
                            {game?.shortName || tm.gameSlug.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-heading text-base font-extrabold text-white group-hover:text-[#C4A8FF]">
                          {tm.gameName}
                        </h3>
                        <p className="truncate font-mono text-[11px] text-white/65">
                          {game?.shortName || tm.gameSlug.toUpperCase()} Division
                        </p>
                      </div>
                    </div>
                    <StatusPill status={tm.status} />
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-xs font-bold text-[#C4A8FF]">
                    <span>View lineup</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* 5. Full-Width Content Creators & Talent */}
      {org.creators.length > 0 && (
        <section id="creators" className="mt-8 scroll-mt-24 space-y-4">
          <h2 className="font-heading text-2xl font-extrabold text-white">
            Content Creators &amp; Talent
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {org.creators.map((c) => (
              <Link
                key={c.id}
                href={`/creators/${c.slug}`}
                className="group flex items-center gap-3.5 rounded-2xl border border-white/15 bg-[#0B0814]/55 p-4 text-white backdrop-blur-xl transition hover:border-[#A855F7] hover:bg-[#0B0814]/75"
              >
                <Media
                  src={c.photoUrl}
                  alt={c.name}
                  fallbackText={c.name}
                  className="h-12 w-12 shrink-0 border border-white/20"
                  rounded="full"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-heading font-bold text-white group-hover:text-[#C4A8FF]">
                    {c.name}
                  </p>
                  <p className="truncate font-mono text-[11px] text-[#C4A8FF] capitalize">
                    {c.category}
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 6. Gallery & Credits */}
      {org.galleryUrls.length > 0 && (
        <section id="gallery" className="mt-8 scroll-mt-24 space-y-3">
          <h2 className="font-heading text-2xl font-extrabold text-white">
            Gallery
          </h2>
          <GalleryLightbox images={org.galleryUrls} title={org.name} />
        </section>
      )}

      <div className="mt-8">
        <CreditsBar credits={credits} />
      </div>
    </div>
  )
}
