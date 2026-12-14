import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cachedOrgBySlug, cachedEntityCredits } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { WikiLayout } from '@/components/wiki/WikiLayout'
import { InShort } from '@/components/wiki/InShort'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { GalleryLightbox } from '@/components/ui/GalleryLightbox'
import { EmptyState } from '@/components/ui/EmptyState'
import { teamProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 60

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
  const org = await cachedOrgBySlug(slug)
  if (!org) notFound()

  const credits = await cachedEntityCredits('org', org.id)

  const toc = [
    { id: 'about', label: 'About' },
    { id: 'divisions', label: 'Divisions & lineups' },
    ...(org.creators.length > 0 ? [{ id: 'creators', label: 'Creators' }] : []),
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

  const infobox = (
    <div className="et-card overflow-hidden">
      <div className="border-b border-[#E4DCF4] bg-[#F6F3FC] px-5 py-3">
        <h2 className="text-sm font-bold text-[#2A1556]">Quick facts</h2>
      </div>
      <div className="p-5">
        <Media
          src={org.logoUrl}
          alt={org.name}
          fallbackText={org.shortCode || org.name}
          className="aspect-square w-full border border-[#E4DCF4]"
          imgClassName="h-full w-full object-contain p-4"
          rounded="2xl"
        />
        <dl className="mt-5 divide-y divide-[#E4DCF4] text-sm">
          {org.foundedYear && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Founded</dt>
              <dd className="font-semibold text-[#1E1633]">{org.foundedYear}</dd>
            </div>
          )}
          {org.founders && org.founders.length > 0 && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Founders</dt>
              <dd className="text-right font-medium text-[#1E1633]">{org.founders.join(', ')}</dd>
            </div>
          )}
          {org.ceo && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">CEO</dt>
              <dd className="text-right font-medium text-[#1E1633]">{org.ceo}</dd>
            </div>
          )}
          {org.headquarters && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Headquarters</dt>
              <dd className="text-right font-medium text-[#1E1633]">{org.headquarters}</dd>
            </div>
          )}
          {org.sponsors && org.sponsors.length > 0 && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Sponsors</dt>
              <dd className="text-right font-medium text-[#1E1633]">
                {org.sponsors.join(', ')}
              </dd>
            </div>
          )}
          {org.disbandedYear && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Disbanded</dt>
              <dd className="font-medium text-[#1E1633]">{org.disbandedYear}</dd>
            </div>
          )}
          {org.aliases.length > 0 && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Also known as</dt>
              <dd className="text-right font-medium text-[#1E1633]">
                {org.aliases.join(', ')}
              </dd>
            </div>
          )}
        </dl>

        {org.socials && Object.values(org.socials).some(Boolean) && (
          <div className="mt-4 border-t border-[#E4DCF4] pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#5F5875]">
              Socials
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {Object.entries(org.socials).map(([platform, url]) =>
                url ? (
                  <a
                    key={platform}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center rounded-lg border border-[#E4DCF4] bg-[#F6F3FC] px-3 py-1 text-xs font-semibold capitalize text-[#5B2FA3] hover:border-[#5B2FA3]"
                  >
                    {platform}
                  </a>
                ) : null
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {org.bannerUrl && (
        <div className="h-[180px] w-full overflow-hidden border-b border-[#E4DCF4] bg-[#3B1D6E]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={org.bannerUrl}
            alt={`${org.name} banner`}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
        <Breadcrumbs
          items={[
            { label: 'Organisations', href: '/orgs' },
            { label: org.name },
          ]}
        />

        <header className="mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold text-[#2A1556] sm:text-4xl">
              {org.name}
            </h1>
            <StatusPill status={org.status} />
          </div>
          <p className="mt-1.5 text-sm text-[#5F5875]">
            {org.shortCode} · {org.country} · {org.region}
          </p>
        </header>

        <WikiLayout
          toc={toc}
          infobox={infobox}
          inShort={
            <InShort
              clauses={[
                `${org.name} (${org.shortCode}) is an esports organisation based in ${org.country}.`,
                org.foundedYear ? `Founded in ${org.foundedYear}.` : null,
                org.teams.length > 0
                  ? `Fields ${org.teams.length} active division${org.teams.length > 1 ? 's' : ''}.`
                  : null,
              ]}
            />
          }
        >
          <section id="about" className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-bold text-[#2A1556]">About</h2>
            <div className="et-card p-5">
              <p className="leading-relaxed text-[#1E1633]">
                {org.bio || `${org.name} competes across multiple esports titles.`}
              </p>
            </div>
          </section>

          <section id="divisions" className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-bold text-[#2A1556]">
              Divisions &amp; lineups
            </h2>
            {org.teams.length === 0 ? (
              <EmptyState
                title="No divisions listed yet"
                description="Active rosters will appear here."
                actionLabel="Browse all teams"
                actionHref="/players"
              />
            ) : (
              <div className="et-card overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
                    <tr>
                      <th className="px-4 py-3">Game</th>
                      <th className="px-4 py-3">Team</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Roster</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DCF4]">
                    {org.teams.map((tm) => (
                      <tr key={tm.id}>
                        <td className="px-4 py-3 font-semibold text-[#5F5875]">
                          {tm.gameName}
                        </td>
                        <td className="px-4 py-3 font-bold text-[#2A1556]">
                          {tm.name}
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill status={tm.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={teamProfileHref(tm.gameSlug, tm.slug)}
                            className="font-semibold text-[#5B2FA3] hover:underline"
                          >
                            View lineup →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {org.creators.length > 0 && (
            <section id="creators" className="scroll-mt-24 space-y-3">
              <h2 className="text-xl font-bold text-[#2A1556]">Creators</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {org.creators.map((c) => (
                  <Link
                    key={c.id}
                    href={`/creators/${c.slug}`}
                    className="et-card flex items-center gap-3 p-4 transition hover:border-[#5B2FA3]"
                  >
                    <Media
                      src={c.photoUrl}
                      alt={c.name}
                      fallbackText={c.name}
                      className="h-12 w-12 shrink-0"
                      rounded="full"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#2A1556]">{c.name}</p>
                      <p className="truncate text-xs text-[#5F5875] capitalize">
                        {c.category}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {org.galleryUrls.length > 0 && (
            <section id="gallery" className="scroll-mt-24 space-y-3">
              <h2 className="text-xl font-bold text-[#2A1556]">Gallery</h2>
              <GalleryLightbox images={org.galleryUrls} title={org.name} />
            </section>
          )}

          <CreditsBar credits={credits} />
        </WikiLayout>
      </div>
    </div>
  )
}
