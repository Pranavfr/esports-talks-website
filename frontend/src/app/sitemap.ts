import type { MetadataRoute } from 'next'
import { cachedSitemapData } from '@/lib/cache'
import { playerProfileHref } from '@/lib/player-profile'
import { teamProfileHref, tournamentProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://www.esportstalks.com'
  ).replace(/\/$/, '')

  const staticRoutes = [
    '',
    '/games',
    '/tournaments',
    '/rankings',
    '/codex',
    '/transfers',
    '/news',
    '/orgs',
    '/players',
    '/creators',
    '/live',
    '/predictions',
    '/predictions/leaderboard',
    '/predictions/rewards',
    '/predictions/rules',
    '/contributors',
    '/glossary',
    '/about',
    '/contact',
    '/privacy',
    '/our-platform',
    '/data-methodology',
    '/data-requests',
    '/community-guidelines',
    '/terms',
    '/third-party-disclaimer',
  ].map((path) => ({
    url: `${baseUrl}${path}`,
  }))

  try {
    const data = await cachedSitemapData()

    const gameRoutes = data.games.flatMap((g) => [
      { url: `${baseUrl}/${g.slug}` },
      { url: `${baseUrl}/${g.slug}/tournaments` },
      { url: `${baseUrl}/${g.slug}/rankings` },
      { url: `${baseUrl}/${g.slug}/teams` },
      { url: `${baseUrl}/${g.slug}/players` },
      { url: `${baseUrl}/${g.slug}/transfers` },
      { url: `${baseUrl}/${g.slug}/codex` },
      { url: `${baseUrl}/${g.slug}/compare` },
    ])

    const articleRoutes = data.articles.map((a) => ({
      url: `${baseUrl}/news/${a.slug}`,
      lastModified: new Date(a.publishedAt),
    }))

    const tournamentRoutes = data.tournaments.map((t) => ({
      url: `${baseUrl}${tournamentProfileHref(t.gameSlug, t.slug)}`,
      ...(t.endsAt ? { lastModified: new Date(t.endsAt) } : {}),
    }))

    const teamRoutes = data.teams.map((t) => ({
      url: `${baseUrl}${teamProfileHref(t.gameSlug, t.slug)}`,
    }))

    const playerRoutes = data.players.map((p) => ({
      url: `${baseUrl}${playerProfileHref(p.gameSlug, p.slug)}`,
    }))

    const orgRoutes = data.orgs.map((o) => ({
      url: `${baseUrl}/orgs/${o.slug}`,
    }))

    const creatorRoutes = data.creators.map((c) => ({
      url: `${baseUrl}/creators/${c.slug}`,
    }))

    return [
      ...staticRoutes,
      ...gameRoutes,
      ...articleRoutes,
      ...tournamentRoutes,
      ...teamRoutes,
      ...playerRoutes,
      ...orgRoutes,
      ...creatorRoutes,
    ]
  } catch {
    return staticRoutes
  }
}
