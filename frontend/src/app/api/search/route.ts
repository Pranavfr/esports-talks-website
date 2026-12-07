import { NextRequest, NextResponse } from 'next/server'
import {
  getTeamsList,
  getPlayersList,
  getTournamentsList,
  getPublishedArticles,
} from '@esportstalks/backend'

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') ?? '').trim().toLowerCase()

  const [teams, players, tournaments, articles] = await Promise.all([
    getTeamsList(),
    getPlayersList(),
    getTournamentsList(),
    getPublishedArticles(),
  ])

  const match = (text: string | null | undefined) =>
    !q || (text ?? '').toLowerCase().includes(q)

  return NextResponse.json({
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
