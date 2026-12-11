import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Building2, MapPin, Sparkles, Trophy, Users } from 'lucide-react'
import { getPublicOrgBySlug } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import {
  Breadcrumbs,
  Card,
  Chip,
  EmptyState,
  StatCard,
} from '@/components/ui/primitives'
import { CreditsBar } from '@/components/credits-bar'
import { PhotoGallerySection } from '@/components/photo-gallery-section'
import { SocialPills } from '@/components/social-pills'

export const revalidate = 60
export const dynamicParams = true

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const org = await getPublicOrgBySlug(slug)
  if (!org) return { title: 'Organization Not Found' }
  return {
    title: `${org.name} [${org.shortCode}]`,
    description:
      org.bio ||
      `${org.name} esports divisions, active rosters, creators, and club profile.`,
    openGraph: org.bannerUrl
      ? { images: [{ url: org.bannerUrl }] }
      : org.logoUrl
        ? { images: [{ url: org.logoUrl }] }
        : undefined,
  }
}

export default async function OrgProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const org = await getPublicOrgBySlug(slug)
  if (!org) notFound()

  const orgMeta = org as typeof org & {
    founders?: string | null
    ceo?: string | null
    headquarters?: string | null
    sponsors?: string[] | null
    disbandedYear?: number | null
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Organizations', href: '/orgs' },
            { label: org.name },
          ]}
        />
        <Link
          href="/orgs"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#C6F135] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>All organizations</span>
        </Link>
      </div>

      {/* Hero Card */}
      <Card className="overflow-hidden">
        {org.bannerUrl && (
          <div className="relative h-40 w-full sm:h-52">
            <Media
              src={org.bannerUrl}
              alt={`${org.name} banner`}
              slug={`${org.slug}-banner`}
              variant="banner"
              className="h-full w-full rounded-none"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141925] via-[#141925]/60 to-transparent" />
          </div>
        )}

        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <Media
            src={org.logoUrl}
            alt={org.name}
            slug={org.slug}
            fallbackText={org.shortCode}
            variant="logo"
            className="h-24 w-24 shrink-0"
            sizes="96px"
            priority
          />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="accent">{org.shortCode}</Chip>
              <Chip tone={org.status === 'active' ? 'success' : 'default'}>
                {org.status}
              </Chip>
              <span className="inline-flex items-center gap-1 text-xs text-[#9AA6BF]">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {org.country} · {org.region}
              </span>
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
              {org.name}
            </h1>

            {org.bio && (
              <p className="max-w-3xl text-sm leading-relaxed text-[#9AA6BF]">
                {org.bio}
              </p>
            )}

            {org.aliases.length > 0 && (
              <p className="text-xs text-[#9AA6BF]">
                Also known as: {org.aliases.join(', ')}
              </p>
            )}

            <SocialPills socials={org.socials} />
          </div>
        </div>
      </Card>

      {/* Dossier Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Divisions" value={org.teams.length} highlight />
        <StatCard label="Active Players" value={org.players.length} />
        <StatCard label="Creators & Staff" value={org.creators.length} />
        <StatCard
          label="Headquarters"
          value={orgMeta.headquarters || org.country}
        />
      </div>

      {/* Club Facts */}
      {(orgMeta.founders ||
        orgMeta.ceo ||
        orgMeta.disbandedYear ||
        (orgMeta.sponsors && orgMeta.sponsors.length > 0)) && (
        <Card className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {orgMeta.founders && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
                Founders
              </p>
              <p className="mt-1 text-sm font-semibold text-[#E8ECF4]">
                {orgMeta.founders}
              </p>
            </div>
          )}
          {orgMeta.ceo && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
                CEO / Leadership
              </p>
              <p className="mt-1 text-sm font-semibold text-[#E8ECF4]">
                {orgMeta.ceo}
              </p>
            </div>
          )}
          {orgMeta.disbandedYear && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
                Disbanded
              </p>
              <p className="mt-1 text-sm font-semibold text-[#E8ECF4]">
                {orgMeta.disbandedYear}
              </p>
            </div>
          )}
          {orgMeta.sponsors && orgMeta.sponsors.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
                Sponsors
              </p>
              <p className="mt-1 text-sm font-semibold text-[#E8ECF4]">
                {orgMeta.sponsors.join(', ')}
              </p>
            </div>
          )}
        </Card>
      )}

      {/* Divisions by Game */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-[#C6F135]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
            Active Divisions &amp; Lineups ({org.teams.length})
          </h2>
        </div>

        {org.teams.length === 0 ? (
          <EmptyState title="No game divisions registered yet" />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {org.teams.map((t) => (
              <Link
                key={t.id}
                href={`/${t.gameSlug}/teams/${t.slug}`}
                className="group block"
              >
                <Card hover className="flex h-full flex-col justify-between gap-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Media
                        src={t.gameLogoUrl}
                        alt={t.gameName}
                        slug={t.gameSlug}
                        fallbackText={t.gameName}
                        variant="logo"
                        className="h-7 w-7"
                        sizes="28px"
                      />
                      <span className="font-display text-sm font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                        {t.gameFullName}
                      </span>
                    </div>
                    <Chip>{t.region}</Chip>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#232B3D] pt-3 text-xs text-[#9AA6BF]">
                    <span>{t.name}</span>
                    <span className="font-mono text-[#E8ECF4]">
                      PR {t.powerRating}
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Signed Players */}
      {org.players.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#C6F135]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
              Signed Players ({org.players.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {org.players.map((p) => (
              <Link
                key={p.id}
                href={`/${p.gameSlug}/players/${p.slug}`}
                className="group block"
              >
                <Card hover className="flex items-center gap-3 p-4">
                  <Media
                    src={p.photoUrl}
                    alt={p.ign}
                    slug={p.slug}
                    fallbackText={p.ign}
                    variant="photo"
                    className="h-12 w-12 shrink-0"
                    sizes="48px"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate font-display text-sm font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                        {p.ign}
                      </p>
                      {p.rosterStatus === 'loaned_out' ? (
                        <Chip tone="warning">
                          Loaned Out{p.playingAtOrgShortCode ? ` → ${p.playingAtOrgShortCode}` : ''}
                        </Chip>
                      ) : p.rosterStatus === 'benched' || p.status === 'benched' ? (
                        <Chip>Benched</Chip>
                      ) : p.tenureType === 'loan' || p.status === 'loaned' ? (
                        <Chip tone="accent">On Loan</Chip>
                      ) : null}
                    </div>
                    <p className="truncate text-xs text-[#9AA6BF]">
                      {p.gameName} · {p.role}
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Signed Creators */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#C6F135]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
            Creators, Streamers &amp; Talent ({org.creators.length})
          </h2>
        </div>

        {org.creators.length === 0 ? (
          <EmptyState title="No creators signed to this organization yet" />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {org.creators.map((c) => (
              <Link
                key={c.id}
                href={`/creators/${c.slug}`}
                className="group block"
              >
                <Card hover className="flex h-full items-center gap-3.5 p-4">
                  <Media
                    src={c.photoUrl}
                    alt={c.name}
                    slug={c.slug}
                    fallbackText={c.name}
                    variant="photo"
                    className="h-12 w-12 shrink-0"
                    sizes="48px"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Chip tone="accent">{c.category}</Chip>
                      <Chip>{c.gameName}</Chip>
                    </div>
                    <p className="mt-1.5 truncate font-display text-sm font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                      {c.name}
                    </p>
                    <p className="truncate text-xs text-[#9AA6BF]">
                      {c.realName ? `${c.realName} · ` : ''}
                      {c.nationality}
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {org.galleryUrls && org.galleryUrls.length > 0 && (
        <PhotoGallerySection title="Organization Gallery" images={org.galleryUrls} />
      )}

      <CreditsBar entityType="org" entityId={org.id} entityLabel="organization" />
    </div>
  )
}
