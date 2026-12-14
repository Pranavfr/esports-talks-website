import { NextRequest, NextResponse } from 'next/server'
import {
  getPublicShellData,
  getTeamsList,
  getPlayersList,
  getTournamentsList,
  getPublishedArticles,
  getPublicOrgsList,
  getPublicCreatorsList,
} from '@esportstalks/backend'

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') ?? '').trim().toLowerCase()
  const gameFilter = (request.nextUrl.searchParams.get('game') ?? '').trim().toLowerCase()

  const [shell, teams, players, tournaments, articles, orgs, creators] =
    await Promise.all([
      getPublicShellData(),
      getTeamsList(gameFilter || undefined),
      getPlayersList(gameFilter || undefined),
      getTournamentsList(gameFilter || undefined),
      getPublishedArticles(gameFilter || undefined),
      getPublicOrgsList(),
      getPublicCreatorsList(),
    ])

  const match = (text: string | null | undefined) =>
    !q || (text ?? '').toLowerCase().includes(q)

  const filteredGames = gameFilter
    ? shell.games.filter((g) => g.slug.toLowerCase() === gameFilter)
    : shell.games

  const filteredCreators = gameFilter
    ? creators.filter((c) => (c.gameSlug ?? '').toLowerCase() === gameFilter)
    : creators

  return NextResponse.json({
    games: filteredGames
      .filter((g) => match(g.name) || match(g.shortName) || match(g.slug))
      .slice(0, 6)
      .map((g) => ({
        title: g.name,
        subtitle: `${g.shortName} · ${g.regionFocus}`,
        href: `/${g.slug}`,
      })),
    orgs: orgs
      .filter((o) => match(o.name) || match(o.shortCode))
      .slice(0, 5)
      .map((o) => ({
        title: o.name,
        subtitle: `[${o.shortCode}] · ${o.playersCount} players · ${o.creatorsCount} creators`,
        href: `/orgs/${o.slug}`,
      })),
    creators: filteredCreators
      .filter((c) => match(c.name) || match(c.orgName) || match(c.category))
      .slice(0, 5)
      .map((c) => ({
        title: c.name,
        subtitle: `${c.category}${c.orgShortCode ? ` · [${c.orgShortCode}]` : ' · Independent'}`,
        href: `/creators/${c.slug}`,
      })),
    teams: teams
      .filter((t) => match(t.name) || match(t.tag))
      .slice(0, 6)
      .map((t) => ({
        title: t.name,
        subtitle: `${t.tag} · ${t.gameSlug.toUpperCase()}`,
        href: `/${t.gameSlug}/teams/${t.slug}`,
      })),
    players: players
      .filter((p) => match(p.ign) || match(p.realName))
      .slice(0, 6)
      .map((p) => ({
        title: p.ign,
        subtitle: `${p.role} · ${p.teamTag ?? p.gameSlug.toUpperCase()}`,
        href: `/${p.gameSlug}/players/${p.slug}`,
      })),
    tournaments: tournaments
      .filter((t) => match(t.name) || match(t.shortName))
      .slice(0, 5)
      .map((t) => ({
        title: t.shortName,
        subtitle: `${t.tier} · ${t.status.toUpperCase()}`,
        href: `/${t.gameSlug}/tournaments/${t.slug}`,
      })),
    articles: articles
      .filter((a) => match(a.title) || match(a.category))
      .slice(0, 5)
      .map((a) => ({
        title: a.title,
        subtitle: a.category,
        href: `/news/${a.slug}`,
      })),
  })
}
