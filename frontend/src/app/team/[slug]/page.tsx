import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { resolveOgImage } from '@/lib/seo'
import { cachedTeamBySlug } from '@/lib/cache'
import { teamProfileHref } from '@/lib/profile-hrefs'
import TeamProfileContent from '@/components/team/TeamProfileContent'

export const revalidate = 300

async function findTeam(slug: string, gameSlug?: string) {
  return cachedTeamBySlug(slug, gameSlug)
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ game?: string }>
}): Promise<Metadata> {
  const [{ slug }, { game }] = await Promise.all([params, searchParams])
  const team = await findTeam(slug, game)
  if (!team) return { title: 'Team not found' }

  const logoUrl = team.logoUrl

  const title = `${team.name} (${team.tag}) — ${team.gameSlug.toUpperCase()} Team`
  const description =
    team.bio ||
    `${team.name} ${team.gameSlug.toUpperCase()} roster and results.`
  const img = resolveOgImage(logoUrl)

  return {
    title,
    description,
    alternates: {
      canonical: teamProfileHref(team.gameSlug, team.slug),
    },
    openGraph: {
      title,
      description,
      siteName: 'EsportsTalks',
      url: teamProfileHref(team.gameSlug, team.slug),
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

export default async function DirectTeamProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ game?: string }>
}) {
  const [{ slug }, { game }] = await Promise.all([params, searchParams])
  const team = await findTeam(slug, game)

  if (!team) notFound()

  return <TeamProfileContent gameSlug={team.gameSlug} slug={team.slug} />
}
