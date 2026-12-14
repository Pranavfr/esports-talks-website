import type { Metadata } from 'next'
import {
  getPlayersList,
  getPublicCodexHighlights,
  getPublicShellData,
  getTeamsList,
  getTournamentsList,
} from '@esportstalks/backend'
import {
  HomeGamesExplorer,
  type HomeGameHighlight,
  type HomeGameTile,
} from '@/components/home-interactive'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicShellData()
  return {
    title: `${settings.siteName} — Esports Portal, Live Points Tables & Game Codex`,
    description:
      settings.heroSubheadline ||
      settings.tagline ||
      'Pick any esports title to explore organizations, pro teams, players, creators, tournaments, and Game Codex.',
    openGraph: settings.heroBannerUrl
      ? { images: [{ url: settings.heroBannerUrl }] }
      : undefined,
  }
}

export default async function HomePage() {
  const [shell, tournaments, teams, players, codexHighlights] = await Promise.all([
    getPublicShellData(),
    getTournamentsList(),
    getTeamsList(),
    getPlayersList(),
    getPublicCodexHighlights(),
  ])

  const codexByGameId = new Map(codexHighlights.games.map((c) => [c.id, c]))

  const tournamentsByGame = new Map<string, typeof tournaments>()
  for (const t of tournaments) {
    const arr = tournamentsByGame.get(t.gameSlug) ?? []
    arr.push(t)
    tournamentsByGame.set(t.gameSlug, arr)
  }

  const teamsByGame = new Map<string, typeof teams>()
  for (const tm of teams) {
    const arr = teamsByGame.get(tm.gameSlug) ?? []
    arr.push(tm)
    teamsByGame.set(tm.gameSlug, arr)
  }

  const playersCountByGame = new Map<string, number>()
  for (const p of players) {
    playersCountByGame.set(p.gameSlug, (playersCountByGame.get(p.gameSlug) ?? 0) + 1)
  }

  const liveTournament = tournaments.find((t) => t.status === 'live') ?? null

  const homeGamesTiles: HomeGameTile[] = shell.games.map((g) => {
    const cx = codexByGameId.get(g.id)
    const gTournaments = tournamentsByGame.get(g.slug) ?? []
    const gTeams = teamsByGame.get(g.slug) ?? []
    const playersCount = playersCountByGame.get(g.slug) ?? 0

    const highlights: HomeGameHighlight[] = []
    for (const tr of gTournaments.slice(0, 2)) {
      highlights.push({
        label: tr.name,
        href: `/${g.slug}/tournaments/${tr.slug}`,
        isLive: tr.status === 'live',
      })
    }
    if (highlights.length < 3 && gTeams.length > 0) {
      for (const tm of gTeams.slice(0, 3 - highlights.length)) {
        highlights.push({
          label: `${tm.name} (${tm.tag})`,
          href: `/${g.slug}/teams/${tm.slug}`,
        })
      }
    }

    return {
      id: g.id,
      slug: g.slug,
      name: g.name,
      shortName: g.shortName,
      logoUrl: g.logoUrl ?? null,
      bannerUrl: g.bannerUrl ?? null,
      accentColor: g.accentColor,
      platformType: cx?.platformType ?? g.platformType ?? 'pc',
      regionFocus: g.regionFocus,
      transitionAnimation: g.transitionAnimation ?? 'warp',
      transitionVideoUrl: g.transitionVideoUrl ?? null,
      transitionDurationMs: g.transitionDurationMs ?? 0,
      tournamentsCount: gTournaments.length,
      teamsCount: gTeams.length,
      playersCount,
      entryCount: cx?.entryCount ?? 0,
      highlights,
    }
  })

  return (
    <HomeGamesExplorer
      siteName={shell.settings.siteName || 'EsportsTalks'}
      siteLogoUrl={shell.settings.logoUrl ?? null}
      tagline={
        shell.settings.tagline ||
        'Your interactive esports portal — pick any game to launch its full competitive universe.'
      }
      liveBanner={
        liveTournament
          ? {
              label: `${liveTournament.shortName || liveTournament.name} (${liveTournament.gameSlug.toUpperCase()})`,
              href: `/${liveTournament.gameSlug}/tournaments/${liveTournament.slug}`,
            }
          : null
      }
      games={homeGamesTiles}
    />
  )
}
