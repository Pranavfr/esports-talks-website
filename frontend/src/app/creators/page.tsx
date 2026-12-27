import type { Metadata } from 'next'
import {
  cachedCreatorsList,
  cachedOrgsList,
  cachedShellData,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import {
  CreatorsDirectoryClient,
  type CreatorCardItem,
} from '@/components/creators/CreatorsDirectoryClient'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Creators',
  description: 'Streamers, casters, coaches, and analysts in esports.',
}

export default async function CreatorsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const { category } = await searchParams
  const [creators, orgs, shell] = await Promise.all([
    cachedCreatorsList(),
    cachedOrgsList(),
    cachedShellData(),
  ])

  const orgLogoBySlug = new Map(orgs.map((o) => [o.slug, o.logoUrl ?? null]))
  const gameLogoBySlug = new Map(
    shell.games.map((g) => [g.slug, g.logoUrl ?? null])
  )

  const items: CreatorCardItem[] = creators.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    realName: c.realName ?? null,
    category: c.category,
    photoUrl: c.photoUrl ?? null,
    orgName: c.orgName ?? null,
    orgShortCode: c.orgShortCode ?? null,
    orgLogoUrl: c.orgSlug ? orgLogoBySlug.get(c.orgSlug) ?? null : null,
    gameName: c.gameName ?? null,
    gameLogoUrl: c.gameSlug ? gameLogoBySlug.get(c.gameSlug) ?? null : null,
  }))

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 pt-8 pb-10 sm:px-6 sm:pt-12">
      <PageBackdrop src="/Misty Violet Mountain Wave Landscape.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Creators' }]} />
      </div>

      <CreatorsDirectoryClient
        items={items}
        initialCategory={category ?? ''}
      />
    </div>
  )
}
