import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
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

  return {
    title: `${team.name} (${team.tag}) — ${team.gameSlug.toUpperCase()} Team`,
    description:
      team.bio ||
      `${team.name} ${team.gameSlug.toUpperCase()} roster and results.`,
    alternates: {
      canonical: teamProfileHref(team.gameSlug, team.slug),
    },
    openGraph: {
      title: team.name,
      images: logoUrl ? [logoUrl] : ['/logo.png'],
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
