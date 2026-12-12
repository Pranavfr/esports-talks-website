import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ExternalLink } from 'lucide-react'
import { getPublicCreatorBySlug } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Breadcrumbs, Card } from '@/components/ui/primitives'
import { SocialPills } from '@/components/social-pills'
import { formatDate } from '@/lib/format'

export const revalidate = 60
export const dynamicParams = true

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const creator = await getPublicCreatorBySlug(slug)
  if (!creator) return { title: 'Creator Not Found' }
  return {
    title: `${creator.name} · ${creator.category}`,
    description:
      creator.bio ||
      `${creator.name} creator profile, organization, and social channels on EsportsTalks.`,
    openGraph: creator.photoUrl
      ? { images: [{ url: creator.photoUrl }] }
      : undefined,
  }
}

export default async function CreatorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const creator = await getPublicCreatorBySlug(slug)
  if (!creator) notFound()

  const joined = creator.joinedAt ? formatDate(creator.joinedAt) : '—'
  const left = creator.leftAt
    ? formatDate(creator.leftAt)
    : creator.status === 'former'
      ? 'Former'
      : 'Present'

  const subtitleParts = [
    creator.realName,
    creator.category,
    creator.nationality,
  ].filter(Boolean)

  return (
    <div className="space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Creators', href: '/creators' },
          { label: creator.name },
        ]}
      />

      {/* 2-Column Creator Profile Hero matching design */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start">
        <div className="md:col-span-4">
          <Media
            src={creator.photoUrl}
            alt={creator.name}
            slug={creator.slug}
            fallbackText={creator.name}
            variant="photo"
            className="aspect-[4/3] w-full rounded-[14px]"
            sizes="(max-width: 768px) 100vw, 380px"
            priority
          />
        </div>

        <div className="space-y-4 md:col-span-8">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
              {creator.name}
            </h1>
            <p className="mt-1 text-sm text-[#9AA6BF]">
              {subtitleParts.join(' · ')}
            </p>
          </div>

          {creator.bio && (
            <p className="max-w-3xl whitespace-pre-line text-sm leading-relaxed text-[#E8ECF4]/90">
              {creator.bio}
            </p>
          )}

          {/* Key-Value Table: Org, Primary game, Joined, Left */}
          <div className="divide-y divide-[#232B3D] border-y border-[#232B3D] text-sm">
            <div className="grid grid-cols-3 py-3">
              <span className="text-[#9AA6BF]">Org</span>
              <span className="col-span-2 font-medium text-[#E8ECF4]">
                {creator.org ? (
                  <Link
                    href={`/orgs/${creator.org.slug}`}
                    className="text-[#C6F135] hover:underline"
                  >
                    {creator.org.name} [{creator.org.shortCode}]
                  </Link>
                ) : (
                  'Independent'
                )}
              </span>
            </div>

            <div className="grid grid-cols-3 py-3">
              <span className="text-[#9AA6BF]">Primary game</span>
              <span className="col-span-2 font-medium text-[#E8ECF4]">
                {creator.game ? (
                  <Link
                    href={`/${creator.game.slug}`}
                    className="hover:text-[#C6F135] hover:underline"
                  >
                    {creator.game.name}
                  </Link>
                ) : (
                  'All / Variety'
                )}
              </span>
            </div>

            <div className="grid grid-cols-3 py-3">
              <span className="text-[#9AA6BF]">Joined</span>
              <span className="col-span-2 font-mono text-xs text-[#E8ECF4]">
                {joined}
              </span>
            </div>

            <div className="grid grid-cols-3 py-3">
              <span className="text-[#9AA6BF]">Left</span>
              <span className="col-span-2 font-mono text-xs text-[#E8ECF4]">
                {left}
              </span>
            </div>
          </div>

          {/* Social Links & Source */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <SocialPills socials={creator.socials} />
            {creator.sourceUrl && (
              <a
                href={creator.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#232B3D] bg-[#1C2333] px-3.5 text-xs font-medium text-[#E8ECF4] hover:border-[#C6F135]"
              >
                <span>Source</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* More Talent at Org */}
      {creator.org && creator.otherOrgCreators.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
            More Talent at {creator.org.name}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {creator.otherOrgCreators.map((other) => (
              <Link
                key={other.id}
                href={`/creators/${other.slug}`}
                className="group block"
              >
                <Card hover className="flex items-center gap-3 p-4">
                  <Media
                    src={other.photoUrl}
                    alt={other.name}
                    slug={other.slug}
                    fallbackText={other.name}
                    variant="photo"
                    className="h-12 w-12 shrink-0"
                    sizes="48px"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                      {other.name}
                    </p>
                    <p className="truncate text-xs text-[#9AA6BF]">
                      {other.category} · {other.nationality}
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
