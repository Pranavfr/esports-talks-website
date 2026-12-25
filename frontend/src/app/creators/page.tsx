import type { Metadata } from 'next'
import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import { cachedCreatorsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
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

      {/* HERO & CATEGORY PILLS */}
      <header className="mb-6 rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Talent &amp; Broadcast
            </p>
            <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Creators
            </h1>
            <p className="mt-1 text-sm text-white/75">
              Streamers, casters, coaches, and analysts shaping the competitive scene.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-white/90">
            <Sparkles className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            <span className="tabular-nums">{filtered.length}</span>
            <span>{filtered.length === 1 ? 'Creator' : 'Creators'}</span>
          </div>
        </div>

        <div className="no-scrollbar -mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          {CATEGORIES.map((cat) => {
            const active = (category ?? '').toLowerCase() === cat.value
            return (
              <Link
                key={cat.label}
                href={cat.value ? `/creators?category=${cat.value}` : '/creators'}
                className={`inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-md'
                    : 'border-white/15 bg-white/[0.05] text-white/80 hover:border-white/30 hover:text-white'
                }`}
              >
                {cat.label}
              </Link>
            )
          })}
        </div>
      </header>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 p-10 text-center text-white backdrop-blur-xl">
          <Sparkles className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-white">
            No creators in this category
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Try viewing all creators.
          </p>
          <Link
            href="/creators"
            className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            All creators
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {items.map((creator) => (
              <Link
                key={creator.id}
                href={`/creators/${creator.slug}`}
                className="group flex flex-col items-center rounded-2xl border border-white/12 bg-[#0B0814]/70 p-5 text-center text-white backdrop-blur-xl transition hover:-translate-y-1 hover:border-[#8E5CF6]/70 hover:bg-[#120926]/85"
              >
                <div className="h-20 w-20 overflow-hidden rounded-full border-2 border-white/15 bg-[#120926] transition group-hover:border-[#8E5CF6]">
                  <Media
                    src={creator.photoUrl}
                    alt={creator.name}
                    fallbackText={creator.name}
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover object-top"
                    rounded="none"
                  />
                </div>
                <h2 className="mt-3.5 line-clamp-1 font-heading text-base font-bold text-white group-hover:text-[#C4A8FF]">
                  {creator.name}
                </h2>
                <p className="mt-1 line-clamp-1 text-xs capitalize text-white/65">
                  {creator.category}
                  {creator.orgName ? ` · ${creator.orgName}` : ''}
                </p>
              </Link>
            ))}
          </div>

          <div className="mt-6">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              basePath="/creators"
              searchParams={{ category }}
            />
          </div>
        </>
      )}
    </div>
  )
}
