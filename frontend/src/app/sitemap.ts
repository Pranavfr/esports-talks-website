import type { MetadataRoute } from 'next'
import {
  cachedShellData,
  cachedPublishedArticles,
  cachedTournamentsList,
  cachedTeamsList,
  cachedPlayersList,
  cachedOrgsList,
  cachedCreatorsList,
} from '@/lib/cache'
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
  ].map((path) => ({
    url: `${baseUrl}${path}`,
  }))

  try {
    const [shell, articles, tournaments, teams, players, orgs, creators] =
      await Promise.all([
        cachedShellData(),
        cachedPublishedArticles(),
        cachedTournamentsList(),
        cachedTeamsList(),
        cachedPlayersList(),
        cachedOrgsList(),
        cachedCreatorsList(),
      ])

    const gameRoutes = shell.games.flatMap((g) => [
      { url: `${baseUrl}/${g.slug}` },
      { url: `${baseUrl}/${g.slug}/tournaments` },
      { url: `${baseUrl}/${g.slug}/rankings` },
      { url: `${baseUrl}/${g.slug}/teams` },
      { url: `${baseUrl}/${g.slug}/players` },
      { url: `${baseUrl}/${g.slug}/transfers` },
      { url: `${baseUrl}/${g.slug}/codex` },
      { url: `${baseUrl}/${g.slug}/compare` },
    ])

    const articleRoutes = articles.map((a) => ({
      url: `${baseUrl}/news/${a.slug}`,
      lastModified: new Date(a.publishedAt),
    }))

    const tournamentRoutes = tournaments.map((t) => ({
      url: `${baseUrl}${tournamentProfileHref(t.gameSlug, t.slug)}`,
      lastModified: new Date(t.endsAt),
    }))

    const teamRoutes = teams.map((t) => ({
      url: `${baseUrl}${teamProfileHref(t.gameSlug, t.slug)}`,
    }))

    const playerRoutes = players.map((p) => ({
      url: `${baseUrl}${playerProfileHref(p.gameSlug, p.slug)}`,
    }))

    const orgRoutes = orgs.map((o) => ({
      url: `${baseUrl}/orgs/${o.slug}`,
    }))

    const creatorRoutes = creators.map((c) => ({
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
