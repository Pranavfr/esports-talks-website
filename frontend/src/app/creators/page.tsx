import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import {
  cachedCreatorsList,
  cachedOrgsList,
  cachedShellData,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import {
  CreatorsDirectoryClient,
  type CreatorCardItem,
} from '@/components/creators/CreatorsDirectoryClient'

export const revalidate = 300

export const metadata: Metadata = buildPageMetadata({
  title: 'Creators',
  description: 'Streamers, casters, coaches, and analysts in esports.',
  path: '/creators',
})

export default async function CreatorsPage() {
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
    <div className="min-h-screen w-full bg-[#07060B] pb-16 text-white">
      <div className="mx-auto w-full max-w-[1600px] space-y-5 px-3.5 pt-4 sm:px-6 sm:pt-5 lg:px-8">
        <div className="[&_a]:text-[#C4B5FD] [&_a:hover]:text-white [&_span]:text-[#9CA3AF]">
          <Breadcrumbs items={[{ label: 'Creators' }]} />
        </div>

        <CreatorsDirectoryClient items={items} />
      </div>
    </div>
  )
}
