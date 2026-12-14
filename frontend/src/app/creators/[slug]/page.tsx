import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cachedCreatorBySlug } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { WikiLayout } from '@/components/wiki/WikiLayout'
import { InShort } from '@/components/wiki/InShort'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { formatDateShort } from '@/lib/format'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const creator = await cachedCreatorBySlug(slug)
  if (!creator) return { title: 'Creator not found' }

  return {
    title: `${creator.name} — ${creator.category}`,
    description:
      creator.bio ||
      `${creator.name} is a ${creator.category}${creator.org ? ` with ${creator.org.name}` : ''}.`,
    openGraph: {
      title: creator.name,
      description: creator.bio || creator.name,
      images: creator.photoUrl ? [creator.photoUrl] : ['/logo.png'],
    },
  }
}

export default async function CreatorDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const creator = await cachedCreatorBySlug(slug)
  if (!creator) notFound()

  const toc = [
    { id: 'about', label: 'About' },
    { id: 'channels', label: 'Channels' },
    { id: 'career', label: 'Career' },
  ]

  const infobox = (
    <div className="et-card overflow-hidden">
      <div className="border-b border-[#E4DCF4] bg-[#F6F3FC] px-5 py-3">
        <h2 className="text-sm font-bold text-[#2A1556]">Quick facts</h2>
      </div>
      <div className="p-5">
        <Media
          src={creator.photoUrl}
          alt={creator.name}
          fallbackText={creator.name}
          priority
          className="mx-auto aspect-square w-36 border border-[#E4DCF4]"
          rounded="2xl"
        />
        <dl className="mt-5 divide-y divide-[#E4DCF4] text-sm">
          {creator.realName && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Real name</dt>
              <dd className="text-right font-medium text-[#1E1633]">
                {creator.realName}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-3 py-2.5">
            <dt className="text-[#5F5875]">Category</dt>
            <dd className="text-right font-semibold capitalize text-[#2A1556]">
              {creator.category}
            </dd>
          </div>
          <div className="flex justify-between gap-3 py-2.5">
            <dt className="text-[#5F5875]">Nationality</dt>
            <dd className="text-right font-medium text-[#1E1633]">
              {creator.nationality}
            </dd>
          </div>
          {creator.org && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Organisation</dt>
              <dd className="text-right font-semibold">
                <Link
                  href={`/orgs/${creator.org.slug}`}
                  className="text-[#5B2FA3] hover:underline"
                >
                  {creator.org.name}
                </Link>
              </dd>
            </div>
          )}
          {creator.game && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Primary game</dt>
              <dd className="text-right font-semibold">
                <Link
                  href={`/${creator.game.slug}`}
                  className="text-[#5B2FA3] hover:underline"
                >
                  {creator.game.shortName}
                </Link>
              </dd>
            </div>
          )}
          {creator.joinedAt && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Joined</dt>
              <dd className="text-right font-medium text-[#1E1633]">
                {formatDateShort(creator.joinedAt)}
              </dd>
            </div>
          )}
          {creator.leftAt && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Left</dt>
              <dd className="text-right font-medium text-[#1E1633]">
                {formatDateShort(creator.leftAt)}
              </dd>
            </div>
          )}
          {creator.sourceUrl && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Source</dt>
              <dd className="text-right">
                <a
                  href={creator.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#5B2FA3] hover:underline"
                >
                  Reference →
                </a>
              </dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[
          { label: 'Creators', href: '/creators' },
          { label: creator.name },
        ]}
      />

      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold text-[#2A1556] sm:text-4xl">
            {creator.name}
          </h1>
          <StatusPill status={creator.status} />
        </div>
        <p className="mt-1.5 text-sm capitalize text-[#5F5875]">
          {[creator.category, creator.org?.name, creator.nationality]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </header>

      <WikiLayout
        toc={toc}
        infobox={infobox}
        inShort={
          <InShort
            clauses={[
              `${creator.name} is a ${creator.nationality} ${creator.category}.`,
              creator.org ? `Associated with ${creator.org.name}.` : null,
              creator.game ? `Primary game: ${creator.game.name}.` : null,
            ]}
          />
        }
      >
        <section id="about" className="scroll-mt-24 space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">About</h2>
          <div className="et-card p-5">
            <p className="leading-relaxed text-[#1E1633]">
              {creator.bio || `${creator.name} is an esports ${creator.category}.`}
            </p>
          </div>
        </section>

        <section id="channels" className="scroll-mt-24 space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">Channels</h2>
          <div className="et-card flex flex-wrap gap-2 p-5">
            {creator.socials && Object.values(creator.socials).some(Boolean) ? (
              Object.entries(creator.socials).map(([platform, url]) =>
                url ? (
                  <a
                    key={platform}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-[#E4DCF4] bg-[#F6F3FC] px-4 py-2 text-sm font-semibold capitalize text-[#5B2FA3] hover:border-[#5B2FA3]"
                  >
                    {platform}
                  </a>
                ) : null
              )
            ) : (
              <p className="text-sm text-[#5F5875]">No channels linked yet.</p>
            )}
          </div>
        </section>

        <section id="career" className="scroll-mt-24 space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">Career</h2>
          <div className="et-card p-5 text-sm">
            {creator.org ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Link
                    href={`/orgs/${creator.org.slug}`}
                    className="font-bold text-[#2A1556] hover:text-[#5B2FA3] hover:underline"
                  >
                    {creator.org.name}
                  </Link>
                  <p className="text-xs capitalize text-[#5F5875]">
                    {creator.category}
                  </p>
                </div>
                <span className="text-xs text-[#5F5875]">
                  {creator.joinedAt ? formatDateShort(creator.joinedAt) : '—'} –{' '}
                  {creator.leftAt ? formatDateShort(creator.leftAt) : 'Present'}
                </span>
              </div>
            ) : (
              <p className="text-[#5F5875]">Independent creator.</p>
            )}
          </div>
        </section>
      </WikiLayout>
    </div>
  )
}
