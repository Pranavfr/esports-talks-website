import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedCreatorsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import { paginate } from '@/lib/format'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Creators',
  description: 'Streamers, casters, coaches, and analysts in esports.',
}

const CATEGORIES = [
  { label: 'All', value: '' },
  { label: 'Streamers', value: 'streamer' },
  { label: 'Casters', value: 'caster' },
  { label: 'Coaches', value: 'coach' },
  { label: 'Analysts', value: 'analyst' },
]

export default async function CreatorsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; page?: string }>
}) {
  const { category, page } = await searchParams
  const creators = await cachedCreatorsList()

  const filtered = category
    ? creators.filter((c) => c.category.toLowerCase() === category.toLowerCase())
    : creators

  const { items, currentPage, totalPages } = paginate(filtered, page)

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Misty Violet Mountain Wave Landscape.png" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Creators' }]} />
      </div>

      <header className="mb-6">
        <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
          Creators
        </h1>
        <p className="mt-1.5 text-sm text-white/80">
          Streamers, casters, coaches, and analysts shaping the scene.
        </p>
      </header>

      <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        {CATEGORIES.map((cat) => {
          const active = (category ?? '').toLowerCase() === cat.value
          return (
            <Link
              key={cat.label}
              href={cat.value ? `/creators?category=${cat.value}` : '/creators'}
              className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                active
                  ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
                  : 'border-[#E4DCF4] bg-white text-[#2A1556] hover:border-[#5B2FA3]'
              }`}
            >
              {cat.label}
            </Link>
          )
        })}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No creators in this category"
          description="Try viewing all creators."
          actionLabel="All creators"
          actionHref="/creators"
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {items.map((creator) => (
              <Link
                key={creator.id}
                href={`/creators/${creator.slug}`}
                className="et-card flex flex-col items-center p-5 text-center transition hover:border-[#5B2FA3]"
              >
                <Media
                  src={creator.photoUrl}
                  alt={creator.name}
                  fallbackText={creator.name}
                  className="h-20 w-20 border border-[#E4DCF4]"
                  rounded="full"
                />
                <h2 className="mt-3 font-heading text-base font-bold text-[#2A1556]">
                  {creator.name}
                </h2>
                <p className="mt-1 text-xs capitalize text-[#5F5875]">
                  {creator.category}
                  {creator.orgName ? ` · ${creator.orgName}` : ''}
                </p>
              </Link>
            ))}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/creators"
            searchParams={{ category }}
          />
        </>
      )}
    </div>
  )
}
