import { eq, asc, desc } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import { deleteMediaObject } from '../storage/r2'
import {
  siteSettings,
  navigationItems,
  homeSections,
  pages,
  mediaAssets,
} from '../db/schema/cms'
import { games, teams, players, transfers } from '../db/schema/esports'
import { tournaments, matches, matchResultsBr } from '../db/schema/tournaments'
import { articles, rankingsSnapshots, rankingEntries, liveStreams } from '../db/schema/editorial'
import {
  DEMO_SITE_SETTINGS,
  DEMO_NAV_ITEMS,
  DEMO_HOME_SECTIONS,
  DEMO_PAGES,
  DEMO_GAMES,
  DEMO_TEAMS,
  DEMO_PLAYERS,
  DEMO_TRANSFERS,
  DEMO_TOURNAMENTS,
  DEMO_ARTICLES,
  DEMO_RANKINGS,
  DEMO_LIVE_STREAMS,
  type DemoSiteSettings,
  type DemoNavItem,
  type DemoHomeSection,
  type DemoPage,
  type DemoGame,
  type DemoTeam,
  type DemoPlayer,
  type DemoTransfer,
  type DemoTournament,
  type DemoArticle,
  type DemoRankingRow,
  type DemoLiveStream,
} from './demo-data'
import { computeBrStandings, scoreBrEntry } from './points'

export interface PublicShellData {
  settings: DemoSiteSettings
  navItems: DemoNavItem[]
  games: DemoGame[]
  storageMode: 'postgres' | 'demo'
}

export async function getPublicShellData(): Promise<PublicShellData> {
  if (!isDatabaseConfigured()) {
    return {
      settings: DEMO_SITE_SETTINGS,
      navItems: DEMO_NAV_ITEMS,
      games: DEMO_GAMES,
      storageMode: 'demo',
    }
  }

  const db = getDb()
  const [settingsRows, navRows, gameRows] = await Promise.all([
    db.select().from(siteSettings).where(eq(siteSettings.id, 'default')).limit(1),
    db
      .select()
      .from(navigationItems)
      .where(eq(navigationItems.isVisible, true))
      .orderBy(asc(navigationItems.sortOrder)),
    db
      .select()
      .from(games)
      .where(eq(games.isActive, true))
      .orderBy(asc(games.sortOrder)),
  ])

  const s = settingsRows[0]
  return {
    settings: s
      ? {
          id: s.id,
          siteName: s.siteName,
          tagline: s.tagline,
          announcementText: s.announcementText,
          announcementUrl: s.announcementUrl,
          announcementActive: s.announcementActive,
          logoUrl: s.logoUrl,
          heroHeadline: s.heroHeadline,
          heroSubheadline: s.heroSubheadline,
          heroBannerUrl: s.heroBannerUrl,
          defaultRegion: s.defaultRegion,
          primaryColor: s.primaryColor,
          socials: s.socials,
          footerColumns: s.footerColumns,
        }
      : DEMO_SITE_SETTINGS,
    navItems:
      navRows.length > 0
        ? navRows.map((n) => ({
            id: n.id,
            label: n.label,
            href: n.href,
            location: (n.location === 'footer' ? 'footer' : 'header') as
              | 'header'
              | 'footer',
            badgeText: n.badgeText,
            sortOrder: n.sortOrder,
            isVisible: n.isVisible,
            openInNewTab: n.openInNewTab,
          }))
        : DEMO_NAV_ITEMS,
    games:
      gameRows.length > 0
        ? gameRows.map((g) => ({
            id: g.id,
            slug: g.slug,
            name: g.name,
            shortName: g.shortName,
            engineType:
              g.engineType === 'series_bracket'
                ? 'series_bracket'
                : 'battle_royale',
            regionFocus:
              g.regionFocus === 'GLOBAL' || g.regionFocus === 'BOTH'
                ? g.regionFocus
                : 'IN',
            accentColor: g.accentColor,
            sortOrder: g.sortOrder,
            isActive: g.isActive,
          }))
        : DEMO_GAMES,
    storageMode: 'postgres',
  }
}

export async function getHomeSectionsData(): Promise<DemoHomeSection[]> {
  if (!isDatabaseConfigured()) return DEMO_HOME_SECTIONS
  const db = getDb()
  const rows = await db
    .select()
    .from(homeSections)
    .orderBy(asc(homeSections.sortOrder))
  if (rows.length === 0) return DEMO_HOME_SECTIONS
  return rows.map((r) => ({
    id: r.id,
    sectionKey: r.sectionKey,
    title: r.title,
    subtitle: r.subtitle,
    sortOrder: r.sortOrder,
    isEnabled: r.isEnabled,
  }))
}

export async function getPublishedArticles(
  gameSlug?: string
): Promise<DemoArticle[]> {
  if (!isDatabaseConfigured()) {
    return gameSlug
      ? DEMO_ARTICLES.filter((a) => a.gameSlug === gameSlug)
      : DEMO_ARTICLES
  }
  const db = getDb()
  const [articleRows, gameRows] = await Promise.all([
    db
      .select()
      .from(articles)
      .where(eq(articles.status, 'published'))
      .orderBy(desc(articles.publishedAt)),
    db.select().from(games),
  ])
  if (articleRows.length === 0) {
    return gameSlug
      ? DEMO_ARTICLES.filter((a) => a.gameSlug === gameSlug)
      : DEMO_ARTICLES
  }
  const gameMap = new Map(gameRows.map((g) => [g.id, g.slug]))
  const mapped = articleRows.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    contentMarkdown: a.contentMarkdown,
    coverImageUrl: a.coverImageUrl,
    category: a.category,
    tags: a.tags,
    gameSlug: a.gameId ? (gameMap.get(a.gameId) ?? null) : null,
    authorName: a.authorName,
    isEditorsPick: a.isEditorsPick,
    status: a.status,
    publishedAt: a.publishedAt.toISOString(),
  }))
  return gameSlug ? mapped.filter((a) => a.gameSlug === gameSlug) : mapped
}

export async function getArticleBySlug(
  slug: string
): Promise<DemoArticle | null> {
  const all = await getPublishedArticles()
  return all.find((a) => a.slug === slug) ?? null
}

export async function getTournamentsList(
  gameSlug?: string
): Promise<DemoTournament[]> {
  if (!isDatabaseConfigured()) {
    return gameSlug
      ? DEMO_TOURNAMENTS.filter((t) => t.gameSlug === gameSlug)
      : DEMO_TOURNAMENTS
  }

  const db = getDb()
  const [tRows, gRows, teamRows, matchRows, brRows] = await Promise.all([
    db.select().from(tournaments).orderBy(desc(tournaments.startsAt)),
    db.select().from(games),
    db.select().from(teams),
    db.select().from(matches),
    db.select().from(matchResultsBr),
  ])

  if (tRows.length === 0) {
    return gameSlug
      ? DEMO_TOURNAMENTS.filter((t) => t.gameSlug === gameSlug)
      : DEMO_TOURNAMENTS
  }

  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]))
  const teamMap = new Map(teamRows.map((t) => [t.id, t]))
  const matchToTournament = new Map(
    matchRows.map((m) => [m.id, m.tournamentId])
  )

  const mapped: DemoTournament[] = tRows.map((t) => {
    const entries = brRows
      .filter((r) => matchToTournament.get(r.matchId) === t.id)
      .map((r) => {
        const team = teamMap.get(r.teamId)
        return {
          teamId: r.teamId,
          teamName: team?.name ?? 'Unknown Team',
          teamTag: team?.tag ?? 'TBD',
          teamLogoUrl: team?.logoUrl ?? null,
          placement: r.placement,
          elims: r.elims,
        }
      })

    return {
      id: t.id,
      gameId: t.gameId,
      gameSlug: gameMap.get(t.gameId) ?? 'bgmi',
      slug: t.slug,
      name: t.name,
      shortName: t.shortName,
      tier: t.tier,
      status:
        t.status === 'live' || t.status === 'completed'
          ? t.status
          : 'upcoming',
      region: t.region,
      organizer: t.organizer ?? 'EsportsTalks',
      venue: t.venue ?? 'Online',
      prizePoolInr: t.prizePoolInr,
      prizePoolUsd: t.prizePoolUsd,
      formatSummary: t.formatSummary ?? '',
      startsAt: t.startsAt?.toISOString() ?? new Date().toISOString(),
      endsAt: t.endsAt?.toISOString() ?? new Date().toISOString(),
      isFeatured: t.isFeatured,
      standings: computeBrStandings(entries, t.scoringRules),
    }
  })

  return gameSlug ? mapped.filter((t) => t.gameSlug === gameSlug) : mapped
}

export async function getTeamsList(gameSlug?: string): Promise<DemoTeam[]> {
  if (!isDatabaseConfigured()) {
    return gameSlug
      ? DEMO_TEAMS.filter((t) => t.gameSlug === gameSlug)
      : DEMO_TEAMS
  }
  const db = getDb()
  const [tRows, gRows] = await Promise.all([
    db.select().from(teams).orderBy(desc(teams.powerRating)),
    db.select().from(games),
  ])
  if (tRows.length === 0) {
    return gameSlug
      ? DEMO_TEAMS.filter((t) => t.gameSlug === gameSlug)
      : DEMO_TEAMS
  }
  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]))
  const mapped = tRows.map((t) => ({
    id: t.id,
    gameId: t.gameId,
    gameSlug: gameMap.get(t.gameId) ?? 'bgmi',
    slug: t.slug,
    name: t.name,
    tag: t.tag,
    region: t.region,
    logoUrl: t.logoUrl,
    status: t.status,
    powerRating: t.powerRating,
    totalEarningsInr: t.totalEarningsInr,
    bio: t.bio,
  }))
  return gameSlug ? mapped.filter((t) => t.gameSlug === gameSlug) : mapped
}

export async function getPlayersList(gameSlug?: string): Promise<DemoPlayer[]> {
  if (!isDatabaseConfigured()) {
    return gameSlug
      ? DEMO_PLAYERS.filter((p) => p.gameSlug === gameSlug)
      : DEMO_PLAYERS
  }
  const db = getDb()
  const [pRows, gRows, tRows] = await Promise.all([
    db.select().from(players).orderBy(desc(players.totalElims)),
    db.select().from(games),
    db.select().from(teams),
  ])
  if (pRows.length === 0) {
    return gameSlug
      ? DEMO_PLAYERS.filter((p) => p.gameSlug === gameSlug)
      : DEMO_PLAYERS
  }
  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]))
  const teamMap = new Map(tRows.map((t) => [t.id, t]))
  const mapped = pRows.map((p) => {
    const team = p.currentTeamId ? teamMap.get(p.currentTeamId) : undefined
    return {
      id: p.id,
      gameId: p.gameId,
      gameSlug: gameMap.get(p.gameId) ?? 'bgmi',
      currentTeamId: p.currentTeamId,
      teamName: team?.name ?? null,
      teamTag: team?.tag ?? null,
      slug: p.slug,
      ign: p.ign,
      realName: p.realName,
      nationality: p.nationality,
      role: p.role,
      status: p.status,
      photoUrl: p.photoUrl,
      totalElims: p.totalElims,
      matchesPlayed: p.matchesPlayed,
      gearConfig: p.gearConfig,
    }
  })
  return gameSlug ? mapped.filter((p) => p.gameSlug === gameSlug) : mapped
}

export async function getTransfersList(
  gameSlug?: string
): Promise<DemoTransfer[]> {
  if (!isDatabaseConfigured()) {
    return gameSlug
      ? DEMO_TRANSFERS.filter((t) => t.gameSlug === gameSlug)
      : DEMO_TRANSFERS
  }
  const db = getDb()
  const [trRows, gRows, pRows, tRows] = await Promise.all([
    db.select().from(transfers).orderBy(desc(transfers.announcedAt)),
    db.select().from(games),
    db.select().from(players),
    db.select().from(teams),
  ])
  if (trRows.length === 0) {
    return gameSlug
      ? DEMO_TRANSFERS.filter((t) => t.gameSlug === gameSlug)
      : DEMO_TRANSFERS
  }
  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]))
  const playerMap = new Map(pRows.map((p) => [p.id, p]))
  const teamMap = new Map(tRows.map((t) => [t.id, t.name]))
  const mapped = trRows.map((tr) => {
    const pl = playerMap.get(tr.playerId)
    return {
      id: tr.id,
      gameSlug: gameMap.get(tr.gameId) ?? 'bgmi',
      playerIgn: pl?.ign ?? 'Player',
      playerSlug: pl?.slug ?? 'player',
      fromTeamName: tr.fromTeamId ? (teamMap.get(tr.fromTeamId) ?? null) : null,
      toTeamName: tr.toTeamId ? (teamMap.get(tr.toTeamId) ?? null) : null,
      transferType: tr.transferType,
      credibility: tr.credibility,
      summary: tr.summary,
      announcedAt: tr.announcedAt.toISOString(),
    }
  })
  return gameSlug ? mapped.filter((t) => t.gameSlug === gameSlug) : mapped
}

export async function getTeamRankings(
  gameSlug = 'bgmi'
): Promise<DemoRankingRow[]> {
  if (!isDatabaseConfigured()) {
    const filteredTeams = await getTeamsList(gameSlug)
    if (gameSlug === 'bgmi') return DEMO_RANKINGS
    return filteredTeams.map((t, idx) => ({
      rank: idx + 1,
      previousRank: idx + 1,
      teamId: t.id,
      teamSlug: t.slug,
      teamName: t.name,
      teamTag: t.tag,
      points: t.powerRating,
      eventsCount: 3,
    }))
  }

  const db = getDb()
  const [gameRows, snapRows, entryRows, teamRows] = await Promise.all([
    db.select().from(games).where(eq(games.slug, gameSlug)).limit(1),
    db.select().from(rankingsSnapshots).where(eq(rankingsSnapshots.isLatest, true)),
    db.select().from(rankingEntries).orderBy(asc(rankingEntries.rank)),
    db.select().from(teams),
  ])

  const game = gameRows[0]
  if (!game) return DEMO_RANKINGS
  const snap = snapRows.find((s) => s.gameId === game.id && s.boardType === 'teams')
  if (!snap) {
    const gTeams = await getTeamsList(gameSlug)
    return gTeams.map((t, idx) => ({
      rank: idx + 1,
      previousRank: idx + 1,
      teamId: t.id,
      teamSlug: t.slug,
      teamName: t.name,
      teamTag: t.tag,
      points: t.powerRating,
      eventsCount: 4,
    }))
  }
  const teamMap = new Map(teamRows.map((t) => [t.id, t]))
  return entryRows
    .filter((e) => e.snapshotId === snap.id && e.teamId)
    .map((e) => {
      const t = teamMap.get(e.teamId!)
      return {
        rank: e.rank,
        previousRank: e.previousRank,
        teamId: e.teamId!,
        teamSlug: t?.slug ?? '',
        teamName: t?.name ?? 'Team',
        teamTag: t?.tag ?? 'TBD',
        points: e.points,
        eventsCount: e.eventsCount,
      }
    })
}

export async function getDynamicPages(): Promise<DemoPage[]> {
  if (!isDatabaseConfigured()) return DEMO_PAGES
  const db = getDb()
  const rows = await db.select().from(pages).orderBy(asc(pages.slug))
  if (rows.length === 0) return DEMO_PAGES
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    metaDescription: p.metaDescription,
    coverImageUrl: p.coverImageUrl,
    bodyMarkdown: p.bodyMarkdown,
    isPublished: p.isPublished,
  }))
}

export async function getPageBySlug(slug: string): Promise<DemoPage | null> {
  const all = await getDynamicPages()
  return all.find((p) => p.slug === slug && p.isPublished) ?? null
}

export async function getLiveStreamsList(): Promise<DemoLiveStream[]> {
  if (!isDatabaseConfigured()) return DEMO_LIVE_STREAMS
  const db = getDb()
  const [rows, tRows] = await Promise.all([
    db.select().from(liveStreams).orderBy(desc(liveStreams.currentViewers)),
    db.select().from(tournaments),
  ])
  if (rows.length === 0) return DEMO_LIVE_STREAMS
  const tMap = new Map(tRows.map((t) => [t.id, t.shortName]))
  return rows.map((s) => ({
    id: s.id,
    title: s.title,
    tournamentName: s.tournamentId ? (tMap.get(s.tournamentId) ?? 'Event') : 'Event',
    platform: s.platform,
    channelName: s.channelName,
    streamUrl: s.streamUrl,
    isOfficial: s.isOfficial,
    isLive: s.isLive,
    currentViewers: s.currentViewers,
    peakViewers: s.peakViewers,
  }))
}

export async function listMediaAssets() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  return db.select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt))
}

export async function deleteMediaAsset(id: string) {
  if (!isDatabaseConfigured()) return { ok: false, error: 'Database not configured' }
  const db = getDb()
  const [asset] = await db
    .select()
    .from(mediaAssets)
    .where(eq(mediaAssets.id, id))
    .limit(1)
  if (!asset) return { ok: false, error: 'Asset not found' }

  await deleteMediaObject(asset.key)
  await db.delete(mediaAssets).where(eq(mediaAssets.id, id))
  return { ok: true, id: asset.id, key: asset.key }
}

export async function recordBrMatchResult(params: {
  tournamentId: string
  title: string
  mapName: string
  entries: { teamId: string; placement: number; elims: number }[]
}) {
  if (!isDatabaseConfigured()) {
    throw new Error('Connect DATABASE_URL in .env to persist match updates.')
  }
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, params.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')

  const existingMatches = await db
    .select()
    .from(matches)
    .where(eq(matches.tournamentId, t.id))

  const [createdMatch] = await db
    .insert(matches)
    .values({
      tournamentId: t.id,
      matchNumber: existingMatches.length + 1,
      title: params.title,
      mapName: params.mapName,
      status: 'completed',
      scheduledAt: new Date(),
    })
    .returning()

  const rows = params.entries.map((e) => {
    const scored = scoreBrEntry(e.placement, e.elims, t.scoringRules)
    return {
      matchId: createdMatch.id,
      teamId: e.teamId,
      placement: e.placement,
      placementPoints: scored.placementPoints,
      elims: e.elims,
      totalPoints: scored.totalPoints,
      isWwcd: scored.isWwcd,
    }
  })

  if (rows.length > 0) {
    await db.insert(matchResultsBr).values(rows)
  }

  return createdMatch
}
