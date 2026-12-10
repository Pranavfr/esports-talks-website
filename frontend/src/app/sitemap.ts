import type { MetadataRoute } from 'next'
import {
  getDynamicPages,
  getPublicCreatorsList,
  getPublicOrgsList,
  getPublicShellData,
  getPublishedArticles,
  getTournamentsList,
} from '@esportstalks/backend'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://www.esportstalks.in'
  ).replace(/\/$/, '')

  const [shell, articles, orgs, creators, tournaments, pages] =
    await Promise.all([
      getPublicShellData().catch(() => ({ games: [] })),
      getPublishedArticles().catch(() => []),
      getPublicOrgsList().catch(() => []),
      getPublicCreatorsList().catch(() => []),
      getTournamentsList().catch(() => []),
      getDynamicPages().catch(() => []),
    ])

  const staticRoutes = [
    '',
    '/news',
    '/orgs',
    '/players',
    '/creators',
    '/live',
    '/pickem',
    '/contribute',
    '/contributors',
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
  }))

  const gameRoutes = shell.games.flatMap((g) => [
    { url: `${baseUrl}/${g.slug}`, lastModified: new Date() },
    { url: `${baseUrl}/${g.slug}/tournaments`, lastModified: new Date() },
    { url: `${baseUrl}/${g.slug}/rankings`, lastModified: new Date() },
    { url: `${baseUrl}/${g.slug}/teams`, lastModified: new Date() },
    { url: `${baseUrl}/${g.slug}/players`, lastModified: new Date() },
    { url: `${baseUrl}/${g.slug}/transfers`, lastModified: new Date() },
    { url: `${baseUrl}/${g.slug}/codex`, lastModified: new Date() },
    { url: `${baseUrl}/${g.slug}/compare`, lastModified: new Date() },
  ])

  const articleRoutes = articles.slice(0, 100).map((a) => ({
    url: `${baseUrl}/news/${a.slug}`,
    lastModified: new Date(a.publishedAt || Date.now()),
  }))

  const orgRoutes = orgs.slice(0, 100).map((o) => ({
    url: `${baseUrl}/orgs/${o.slug}`,
    lastModified: new Date(),
  }))

  const creatorRoutes = creators.slice(0, 100).map((c) => ({
    url: `${baseUrl}/creators/${c.slug}`,
    lastModified: new Date(),
  }))

  const tournamentRoutes = tournaments.slice(0, 100).map((t) => ({
    url: `${baseUrl}/${t.gameSlug}/tournaments/${t.slug}`,
    lastModified: new Date(),
  }))

  const pageRoutes = pages.map((p) => ({
    url: `${baseUrl}/p/${p.slug}`,
    lastModified: new Date(),
  }))

  return [
    ...staticRoutes,
    ...gameRoutes,
    ...articleRoutes,
    ...orgRoutes,
    ...creatorRoutes,
    ...tournamentRoutes,
    ...pageRoutes,
  ]
}
