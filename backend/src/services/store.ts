import { eq, ne, asc, desc, isNull, isNotNull, and, inArray, or, sql } from 'drizzle-orm'
import { isUuid } from './validators'
import { ciLike, getDb, insertInChunks, isDatabaseConfigured, queryInChunks } from '../db/client'
import { deleteMediaObject } from '../storage/r2'
import {
  siteSettings,
  navigationItems,
  homeSections,
  pages,
  mediaAssets,
} from '../db/schema/cms'
import {
  type VideoEmbedItem,
  type GameTransitionAnimation,
  games,
  orgs,
  orgAliases,
  teams,
  players,
  rosterTenures,
  transfers,
  orgCreators,
  creatorViewershipSnapshots,
  creatorAudienceMetrics,
} from '../db/schema/esports'
import {
  tournaments,
  tournamentStages,
  tournamentStandingsOverrides,
  tournamentParticipants,
  matches,
  matchResultsBr,
  playerMatchStats,
  playerTournamentStats,
  earningsLedger,
} from '../db/schema/tournaments'
import {
  adminUsers,
  articles,
  auditLogs,
  contributorApplications,
  liveStreams,
  rankingEntries,
  rankingsSnapshots,
} from '../db/schema/editorial'
import { gameCodexCategories, gameCodexEntries } from '../db/schema/codex'
import { ROLE_DESCRIPTIONS, type AdminRole } from './rbac'
import {
  type SiteSettingsData,
  type NavItemData,
  type HomeSectionData,
  type PageData,
  type GameData,
  type TeamData,
  type PlayerData,
  type TransferData,
  type TournamentData,
  type ArticleData,
  type RankingRowData,
  type LiveStreamData,
} from './types'
import { computeBrStandings, scoreBrEntry, type BrStandingRow } from './points'
import { normalizeGameEngine, normalizeGamePlatform } from './game-engines'

const EMPTY_SITE_SETTINGS: SiteSettingsData = {
  id: 'default',
  siteName: '',
  tagline: '',
  announcementText: null,
  announcementUrl: null,
  announcementActive: false,
  logoUrl: null,
  heroHeadline: '',
  heroSubheadline: '',
  heroBannerUrl: null,
  defaultRegion: 'IN',
  primaryColor: '#6B2CD9',
  socials: [],
  footerColumns: [],
}

export interface PublicShellData {
  settings: SiteSettingsData
  navItems: NavItemData[]
  games: GameData[]
  storageMode: 'postgres' | 'unconfigured'
}

export async function getPublicShellData(): Promise<PublicShellData> {
  if (!isDatabaseConfigured()) {
    return {
      settings: EMPTY_SITE_SETTINGS,
      navItems: [],
      games: [],
      storageMode: 'unconfigured',
    }
  }

  try {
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
        : EMPTY_SITE_SETTINGS,
      navItems: navRows.map((n) => ({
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
      })),
      games: gameRows.map((g) => ({
        id: g.id,
        slug: g.slug,
        name: g.name,
        shortName: g.shortName,
        description: g.description ?? null,
        engineType: normalizeGameEngine(g.engineType),
        platformType: normalizeGamePlatform(g.platformType),
        regionFocus:
          g.regionFocus === 'GLOBAL' || g.regionFocus === 'BOTH'
            ? g.regionFocus
            : 'IN',
        accentColor: g.accentColor,
        logoUrl: g.logoUrl ?? null,
        bannerUrl: g.bannerUrl ?? null,
        galleryUrls: g.galleryUrls ?? [],
        transitionAnimation: (g.transitionAnimation || 'warp') as GameTransitionAnimation,
        transitionVideoUrl: g.transitionVideoUrl ?? null,
        transitionDurationMs: g.transitionDurationMs ?? 0,
        videoUrls: g.videoUrls ?? [],
        rolesSchema: g.rolesSchema ?? [],
        mapPool: g.mapPool ?? [],
        sortOrder: g.sortOrder,
        isActive: g.isActive,
      })),
      storageMode: 'postgres',
    }
  } catch (err) {
    console.error('[getPublicShellData] database query failed:', err)
    return {
      settings: EMPTY_SITE_SETTINGS,
      navItems: [],
      games: [],
      storageMode: 'unconfigured',
    }
  }
}

export async function getHomeSectionsData(): Promise<HomeSectionData[]> {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const rows = await db
    .select()
    .from(homeSections)
    .orderBy(asc(homeSections.sortOrder))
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
): Promise<ArticleData[]> {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [articleRows, gameRows] = await Promise.all([
    db
      .select()
      .from(articles)
      .where(eq(articles.status, 'published'))
      .orderBy(desc(articles.publishedAt)),
    db.select().from(games),
  ])
  if (articleRows.length === 0) return []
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
    viewCount: a.viewCount ?? 0,
    publishedAt: a.publishedAt.toISOString(),
  }))
  return gameSlug ? mapped.filter((a) => a.gameSlug === gameSlug) : mapped
}

export async function getArticleBySlug(
  slug: string
): Promise<ArticleData | null> {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  const [a] = await db
    .select()
    .from(articles)
    .where(and(eq(articles.slug, slug), eq(articles.status, 'published')))
    .limit(1)
  if (!a) return null
  let gameSlug: string | null = null
  if (a.gameId) {
    const [g] = await db
      .select({ slug: games.slug })
      .from(games)
      .where(eq(games.id, a.gameId))
      .limit(1)
    gameSlug = g?.slug ?? null
  }
  return {
    id: a.id,
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    contentMarkdown: a.contentMarkdown,
    coverImageUrl: a.coverImageUrl,
    category: a.category,
    tags: a.tags,
    gameSlug,
    authorName: a.authorName,
    isEditorsPick: a.isEditorsPick,
    status: a.status,
    viewCount: a.viewCount ?? 0,
    publishedAt: a.publishedAt.toISOString(),
  }
}

export async function incrementArticleView(slug: string): Promise<number | null> {
  if (!isDatabaseConfigured() || !slug.trim()) return null
  const db = getDb()
  const [updated] = await db
    .update(articles)
    .set({
      viewCount: sql`${articles.viewCount} + 1`,
    })
    .where(and(eq(articles.slug, slug.trim()), eq(articles.status, 'published')))
    .returning({ viewCount: articles.viewCount })
  return updated?.viewCount ?? null
}

export async function getTournamentsList(
  gameSlug?: string
): Promise<TournamentData[]> {
  if (!isDatabaseConfigured()) return []

  const db = getDb()
  const [tRows, gRows, teamRows, matchRows, brRows, overrideRows] = await Promise.all([
    db
      .select()
      .from(tournaments)
      .where(and(isNull(tournaments.archivedAt), ne(tournaments.status, 'draft')))
      .orderBy(desc(tournaments.startsAt)),
    db.select({ id: games.id, slug: games.slug }).from(games),
    db
      .select({
        id: teams.id,
        name: teams.name,
        tag: teams.tag,
        logoUrl: teams.logoUrl,
      })
      .from(teams)
      .where(isNull(teams.archivedAt)),
    db
      .select({
        id: matches.id,
        tournamentId: matches.tournamentId,
        matchNumber: matches.matchNumber,
      })
      .from(matches),
    db.select().from(matchResultsBr),
    db
      .select()
      .from(tournamentStandingsOverrides)
      .orderBy(asc(tournamentStandingsOverrides.rank)),
  ])

  if (tRows.length === 0) return []

  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]))
  const teamMap = new Map(teamRows.map((t) => [t.id, t]))
  const matchInfoMap = new Map(
    matchRows.map((m) => [
      m.id,
      { tournamentId: m.tournamentId, matchNumber: m.matchNumber },
    ])
  )

  const brByTournament = new Map<
    string,
    {
      teamId: string
      teamName: string
      teamTag: string
      teamLogoUrl: string | null
      placement: number
      elims: number
      bonusPoints: number
      matchNumber: number
    }[]
  >()
  for (const r of brRows) {
    const info = matchInfoMap.get(r.matchId)
    if (!info) continue
    const team = teamMap.get(r.teamId)
    const entry = {
      teamId: r.teamId,
      teamName: team?.name ?? 'Unknown Team',
      teamTag: team?.tag ?? 'TBD',
      teamLogoUrl: team?.logoUrl ?? null,
      placement: r.placement,
      elims: r.elims,
      bonusPoints: r.bonusPoints ?? 0,
      matchNumber: info.matchNumber,
    }
    const list = brByTournament.get(info.tournamentId)
    if (list) list.push(entry)
    else brByTournament.set(info.tournamentId, [entry])
  }

  const overridesByTournament = new Map<string, (typeof overrideRows)[number][]>()
  for (const o of overrideRows) {
    if (o.stageId !== null) continue
    const list = overridesByTournament.get(o.tournamentId)
    if (list) list.push(o)
    else overridesByTournament.set(o.tournamentId, [o])
  }

  const mapped: TournamentData[] = tRows.map((t) => {
    const entries = brByTournament.get(t.id) ?? []
    const pickedOverrides = overridesByTournament.get(t.id) ?? []

    let standings: BrStandingRow[]
    if (
      (t.standingsMode === 'manual' && pickedOverrides.length > 0) ||
      (entries.length === 0 && pickedOverrides.length > 0)
    ) {
      let maxLm = 0
      for (const o of pickedOverrides) {
        if ((o.lastMatchPoints ?? 0) > maxLm) maxLm = o.lastMatchPoints ?? 0
      }
      standings = pickedOverrides.map((o, idx) => {
        const team = teamMap.get(o.teamId)
        return {
          rank: o.rank || idx + 1,
          teamId: o.teamId,
          teamName: team?.name ?? 'Unknown Team',
          teamTag: team?.tag ?? 'TBD',
          teamLogoUrl: team?.logoUrl ?? null,
          matchesPlayed: o.matchesPlayed,
          wwcd: o.wwcd,
          placementPoints: o.placementPoints,
          elimPoints: o.elims,
          bonusPoints: o.bonusPoints,
          totalPoints: o.totalPoints,
          lastMatchPoints: o.lastMatchPoints ?? null,
          lastMatchLabel: t.pointsTableLastMatchLabel ?? null,
          isTopLastMatch: Boolean(
            o.lastMatchPoints !== null && maxLm > 0 && o.lastMatchPoints === maxLm
          ),
        }
      })
    } else {
      standings = computeBrStandings(entries, t.scoringRules)
    }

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
      peakViewers: t.peakViewers ?? 0,
      avgViewers: t.avgViewers ?? 0,
      hoursWatched: t.hoursWatched ?? 0,
      airtimeMinutes: t.airtimeMinutes ?? 0,
      viewershipSource: t.viewershipSource ?? null,
      viewershipUpdatedAt: t.viewershipUpdatedAt?.toISOString() ?? null,
      logoUrl: t.logoUrl ?? null,
      bannerUrl: t.bannerUrl ?? null,
      formatSummary: t.formatSummary ?? '',
      startsAt: t.startsAt?.toISOString() ?? new Date().toISOString(),
      endsAt: t.endsAt?.toISOString() ?? new Date().toISOString(),
      isFeatured: t.isFeatured,
      standings,
    }
  })

  return gameSlug ? mapped.filter((t) => t.gameSlug === gameSlug) : mapped
}

export async function getTournamentDirectoryList(gameSlug?: string) {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [tRows, gRows] = await Promise.all([
    db
      .select({
        id: tournaments.id,
        slug: tournaments.slug,
        gameId: tournaments.gameId,
        name: tournaments.name,
        shortName: tournaments.shortName,
        tier: tournaments.tier,
        status: tournaments.status,
        bannerUrl: tournaments.bannerUrl,
        logoUrl: tournaments.logoUrl,
        prizePoolInr: tournaments.prizePoolInr,
        prizePoolUsd: tournaments.prizePoolUsd,
        startsAt: tournaments.startsAt,
        endsAt: tournaments.endsAt,
      })
      .from(tournaments)
      .where(and(isNull(tournaments.archivedAt), ne(tournaments.status, 'draft')))
      .orderBy(desc(tournaments.startsAt)),
    db.select({ id: games.id, slug: games.slug }).from(games),
  ])
  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]))
  const mapped = tRows.map((t) => ({
    id: t.id,
    slug: t.slug,
    gameId: t.gameId,
    gameSlug: gameMap.get(t.gameId) ?? 'bgmi',
    name: t.name,
    shortName: t.shortName,
    tier: t.tier,
    status: (t.status === 'live' || t.status === 'completed' ? t.status : 'upcoming') as
      | 'live'
      | 'upcoming'
      | 'completed',
    bannerUrl: t.bannerUrl ?? null,
    logoUrl: t.logoUrl ?? null,
    prizePoolInr: t.prizePoolInr,
    prizePoolUsd: t.prizePoolUsd,
    startsAt: t.startsAt?.toISOString() ?? new Date().toISOString(),
    endsAt: t.endsAt?.toISOString() ?? new Date().toISOString(),
  }))
  return gameSlug ? mapped.filter((t) => t.gameSlug === gameSlug) : mapped
}

export async function getTeamsList(gameSlug?: string): Promise<TeamData[]> {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [tRows, gRows] = await Promise.all([
    db
      .select()
      .from(teams)
      .where(isNull(teams.archivedAt))
      .orderBy(desc(teams.powerRating)),
    db.select().from(games),
  ])
  if (tRows.length === 0) return []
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
    galleryUrls: t.galleryUrls ?? [],
    status: t.status,
    powerRating: t.powerRating,
    totalEarningsInr: t.totalEarningsInr,
    bio: t.bio,
  }))
  return gameSlug ? mapped.filter((t) => t.gameSlug === gameSlug) : mapped
}

export async function getPlayersList(gameSlug?: string): Promise<PlayerData[]> {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const gRows = await db.select({ id: games.id, slug: games.slug }).from(games)
  const targetGame = gameSlug
    ? gRows.find((g) => g.slug === gameSlug)
    : undefined
  if (gameSlug && !targetGame) return []

  const [pRows, tRows, orgRows, openTenureRows] = await Promise.all([
    db
      .select({
        id: players.id,
        gameId: players.gameId,
        currentTeamId: players.currentTeamId,
        currentOrgId: players.currentOrgId,
        slug: players.slug,
        ign: players.ign,
        realName: players.realName,
        nationality: players.nationality,
        role: players.role,
        status: players.status,
        photoUrl: players.photoUrl,
        totalElims: players.totalElims,
        matchesPlayed: players.matchesPlayed,
        gearConfig: players.gearConfig,
      })
      .from(players)
      .where(
        targetGame
          ? and(isNull(players.archivedAt), eq(players.gameId, targetGame.id))
          : isNull(players.archivedAt)
      )
      .orderBy(desc(players.totalElims)),
    db
      .select({
        id: teams.id,
        orgId: teams.orgId,
        name: teams.name,
        tag: teams.tag,
        logoUrl: teams.logoUrl,
      })
      .from(teams)
      .where(
        targetGame
          ? and(isNull(teams.archivedAt), eq(teams.gameId, targetGame.id))
          : isNull(teams.archivedAt)
      ),
    db
      .select({
        id: orgs.id,
        name: orgs.name,
        shortCode: orgs.shortCode,
        slug: orgs.slug,
        logoUrl: orgs.logoUrl,
      })
      .from(orgs)
      .where(isNull(orgs.archivedAt)),
    db
      .select({
        playerId: rosterTenures.playerId,
        orgId: rosterTenures.orgId,
        orgNameSnapshot: rosterTenures.orgNameSnapshot,
        rosterStatus: rosterTenures.rosterStatus,
      })
      .from(rosterTenures)
      .where(and(eq(rosterTenures.isCurrent, true), isNull(rosterTenures.leftAt))),
  ])
  if (pRows.length === 0) return []
  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]))
  const teamMap = new Map(tRows.map((t) => [t.id, t]))
  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const tenureByPlayer = new Map<string, (typeof openTenureRows)[number]>()
  for (const tn of openTenureRows) {
    const existing = tenureByPlayer.get(tn.playerId)
    if (!existing || tn.rosterStatus === 'active') {
      tenureByPlayer.set(tn.playerId, tn)
    }
  }

  return pRows.map((p) => {
    const team = p.currentTeamId ? teamMap.get(p.currentTeamId) : undefined
    const openTenure = tenureByPlayer.get(p.id)
    const org =
      (p.currentOrgId ? orgMap.get(p.currentOrgId) : undefined) ??
      (team?.orgId ? orgMap.get(team.orgId) : undefined) ??
      (openTenure?.orgId ? orgMap.get(openTenure.orgId) : undefined)

    return {
      id: p.id,
      gameId: p.gameId,
      gameSlug: gameMap.get(p.gameId) ?? 'bgmi',
      currentTeamId: p.currentTeamId,
      teamName: org?.name ?? team?.name ?? openTenure?.orgNameSnapshot ?? null,
      teamTag: org?.shortCode ?? team?.tag ?? null,
      orgName: org?.name ?? openTenure?.orgNameSnapshot ?? null,
      orgSlug: org?.slug ?? null,
      orgLogoUrl: org?.logoUrl ?? team?.logoUrl ?? null,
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
}

export async function getPublicPlayersPage(params: {
  gameSlug?: string
  q?: string
  page?: number
  pageSize?: number
}): Promise<{ items: PlayerData[]; totalCount: number; page: number; totalPages: number }> {
  const pageSize = Math.min(Math.max(1, params.pageSize ?? 24), 48)
  const requestedPage = Math.max(1, Math.floor(params.page ?? 1))
  if (!isDatabaseConfigured()) {
    return { items: [], totalCount: 0, page: 1, totalPages: 1 }
  }
  const db = getDb()
  const gRows = await db.select({ id: games.id, slug: games.slug }).from(games)
  const cleanGame = params.gameSlug?.trim()
  const targetGame = cleanGame ? gRows.find((g) => g.slug === cleanGame) : undefined
  if (cleanGame && !targetGame) {
    return { items: [], totalCount: 0, page: 1, totalPages: 1 }
  }

  const cleanQ = params.q?.trim() ?? ''
  const conds = [isNull(players.archivedAt)]
  if (targetGame) conds.push(eq(players.gameId, targetGame.id))
  if (cleanQ) {
    const pattern = `%${cleanQ}%`
    conds.push(
      or(
        ciLike(players.ign, pattern),
        ciLike(players.realName, pattern),
        ciLike(players.slug, pattern)
      )!
    )
  }
  const whereExpr = and(...conds)

  const [countRow] = await db
    .select({ n: sql<number>`count(*)` })
    .from(players)
    .where(whereExpr)
  const totalCount = Number(countRow?.n ?? 0)
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const page = Math.min(requestedPage, totalPages)
  const offset = (page - 1) * pageSize

  const pRows = await db
    .select({
      id: players.id,
      gameId: players.gameId,
      currentTeamId: players.currentTeamId,
      currentOrgId: players.currentOrgId,
      slug: players.slug,
      ign: players.ign,
      realName: players.realName,
      nationality: players.nationality,
      role: players.role,
      status: players.status,
      photoUrl: players.photoUrl,
      totalElims: players.totalElims,
      matchesPlayed: players.matchesPlayed,
      gearConfig: players.gearConfig,
    })
    .from(players)
    .where(whereExpr)
    .orderBy(desc(players.totalElims))
    .limit(pageSize)
    .offset(offset)

  if (pRows.length === 0) {
    return { items: [], totalCount, page, totalPages }
  }

  const playerIds = pRows.map((p) => p.id)
  const teamIds = Array.from(new Set(pRows.map((p) => p.currentTeamId).filter((v): v is string => Boolean(v))))
  const directOrgIds = Array.from(new Set(pRows.map((p) => p.currentOrgId).filter((v): v is string => Boolean(v))))

  const [tRows, openTenureRows] = await Promise.all([
    queryInChunks(teamIds, (chunk) =>
      db
        .select({
          id: teams.id,
          orgId: teams.orgId,
          name: teams.name,
          tag: teams.tag,
          logoUrl: teams.logoUrl,
        })
        .from(teams)
        .where(inArray(teams.id, chunk))
    ),
    queryInChunks(playerIds, (chunk) =>
      db
        .select({
          playerId: rosterTenures.playerId,
          orgId: rosterTenures.orgId,
          orgNameSnapshot: rosterTenures.orgNameSnapshot,
          rosterStatus: rosterTenures.rosterStatus,
        })
        .from(rosterTenures)
        .where(
          and(
            inArray(rosterTenures.playerId, chunk),
            eq(rosterTenures.isCurrent, true),
            isNull(rosterTenures.leftAt)
          )
        )
    ),
  ])

  const allOrgIds = Array.from(
    new Set([
      ...directOrgIds,
      ...tRows.map((t) => t.orgId).filter((v): v is string => Boolean(v)),
      ...openTenureRows.map((tn) => tn.orgId).filter((v): v is string => Boolean(v)),
    ])
  )
  const orgRows = await queryInChunks(allOrgIds, (chunk) =>
    db
      .select({
        id: orgs.id,
        name: orgs.name,
        shortCode: orgs.shortCode,
        slug: orgs.slug,
        logoUrl: orgs.logoUrl,
      })
      .from(orgs)
      .where(inArray(orgs.id, chunk))
  )

  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]))
  const teamMap = new Map(tRows.map((t) => [t.id, t]))
  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const tenureByPlayer = new Map<string, (typeof openTenureRows)[number]>()
  for (const tn of openTenureRows) {
    const existing = tenureByPlayer.get(tn.playerId)
    if (!existing || tn.rosterStatus === 'active') {
      tenureByPlayer.set(tn.playerId, tn)
    }
  }

  const items: PlayerData[] = pRows.map((p) => {
    const team = p.currentTeamId ? teamMap.get(p.currentTeamId) : undefined
    const openTenure = tenureByPlayer.get(p.id)
    const org =
      (p.currentOrgId ? orgMap.get(p.currentOrgId) : undefined) ??
      (team?.orgId ? orgMap.get(team.orgId) : undefined) ??
      (openTenure?.orgId ? orgMap.get(openTenure.orgId) : undefined)

    return {
      id: p.id,
      gameId: p.gameId,
      gameSlug: gameMap.get(p.gameId) ?? 'bgmi',
      currentTeamId: p.currentTeamId,
      teamName: org?.name ?? team?.name ?? openTenure?.orgNameSnapshot ?? null,
      teamTag: org?.shortCode ?? team?.tag ?? null,
      orgName: org?.name ?? openTenure?.orgNameSnapshot ?? null,
      orgSlug: org?.slug ?? null,
      orgLogoUrl: org?.logoUrl ?? team?.logoUrl ?? null,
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

  return { items, totalCount, page, totalPages }
}

export async function getSitemapData() {
  if (!isDatabaseConfigured()) {
    return {
      games: [] as { slug: string }[],
      articles: [] as { slug: string; publishedAt: string }[],
      tournaments: [] as { slug: string; gameSlug: string; endsAt: string | null }[],
      teams: [] as { slug: string; gameSlug: string }[],
      players: [] as { slug: string; gameSlug: string }[],
      orgs: [] as { slug: string }[],
      creators: [] as { slug: string }[],
    }
  }
  const db = getDb()
  const [gRows, aRows, trRows, tmRows, pRows, oRows, cRows] = await Promise.all([
    db.select({ id: games.id, slug: games.slug }).from(games).where(eq(games.isActive, true)),
    db
      .select({ slug: articles.slug, publishedAt: articles.publishedAt })
      .from(articles)
      .where(eq(articles.status, 'published')),
    db
      .select({ slug: tournaments.slug, gameId: tournaments.gameId, endsAt: tournaments.endsAt })
      .from(tournaments)
      .where(and(isNull(tournaments.archivedAt), ne(tournaments.status, 'draft'))),
    db
      .select({ slug: teams.slug, gameId: teams.gameId })
      .from(teams)
      .where(isNull(teams.archivedAt)),
    db
      .select({ slug: players.slug, gameId: players.gameId })
      .from(players)
      .where(isNull(players.archivedAt)),
    db
      .select({ slug: orgs.slug })
      .from(orgs)
      .where(isNull(orgs.archivedAt)),
    db
      .select({ slug: orgCreators.slug })
      .from(orgCreators)
      .where(isNull(orgCreators.archivedAt)),
  ])
  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]))
  return {
    games: gRows.map((g) => ({ slug: g.slug })),
    articles: aRows.map((a) => ({ slug: a.slug, publishedAt: a.publishedAt.toISOString() })),
    tournaments: trRows.map((t) => ({
      slug: t.slug,
      gameSlug: gameMap.get(t.gameId) ?? 'bgmi',
      endsAt: t.endsAt ? t.endsAt.toISOString() : null,
    })),
    teams: tmRows.map((t) => ({ slug: t.slug, gameSlug: gameMap.get(t.gameId) ?? 'bgmi' })),
    players: pRows.map((p) => ({ slug: p.slug, gameSlug: gameMap.get(p.gameId) ?? 'bgmi' })),
    orgs: oRows,
    creators: cRows,
  }
}

export async function getTransfersList(
  gameSlug?: string
): Promise<TransferData[]> {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [trRows, gRows, pRows, tRows] = await Promise.all([
    db.select().from(transfers).orderBy(desc(transfers.announcedAt)),
    db.select({ id: games.id, slug: games.slug }).from(games),
    db.select({ id: players.id, ign: players.ign, slug: players.slug }).from(players),
    db.select({ id: teams.id, name: teams.name, slug: teams.slug }).from(teams),
  ])
  if (trRows.length === 0) return []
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
      sourceUrl: tr.sourceUrl,
      announcedAt: tr.announcedAt.toISOString(),
    }
  })
  return gameSlug ? mapped.filter((t) => t.gameSlug === gameSlug) : mapped
}

export async function getTeamRankings(
  gameSlug = 'bgmi'
): Promise<RankingRowData[]> {
  if (!isDatabaseConfigured()) return []

  const db = getDb()
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(eq(games.slug, gameSlug))
    .limit(1)
  if (!game) return []

  const [snap] = await db
    .select({ id: rankingsSnapshots.id })
    .from(rankingsSnapshots)
    .where(
      and(
        eq(rankingsSnapshots.gameId, game.id),
        eq(rankingsSnapshots.boardType, 'teams'),
        eq(rankingsSnapshots.isLatest, true)
      )
    )
    .orderBy(desc(rankingsSnapshots.publishedAt))
    .limit(1)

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

  const entryRows = await db
    .select()
    .from(rankingEntries)
    .where(and(eq(rankingEntries.snapshotId, snap.id), isNotNull(rankingEntries.teamId)))
    .orderBy(asc(rankingEntries.rank))
  const teamIds = Array.from(new Set(entryRows.map((e) => e.teamId!).filter(Boolean)))
  if (teamIds.length === 0) return []

  const teamRows = await db
    .select({
      id: teams.id,
      slug: teams.slug,
      name: teams.name,
      tag: teams.tag,
    })
    .from(teams)
    .where(and(inArray(teams.id, teamIds), isNull(teams.archivedAt)))
  const teamMap = new Map(teamRows.map((t) => [t.id, t]))

  return entryRows
    .filter((e) => e.teamId && teamMap.has(e.teamId))
    .map((e) => {
      const t = teamMap.get(e.teamId!)!
      return {
        rank: e.rank,
        previousRank: e.previousRank,
        teamId: e.teamId!,
        teamSlug: t.slug,
        teamName: t.name,
        teamTag: t.tag,
        points: e.points,
        eventsCount: e.eventsCount,
      }
    })
}

export async function getDynamicPages(): Promise<PageData[]> {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const rows = await db.select().from(pages).orderBy(asc(pages.slug))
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

export async function getPageBySlug(slug: string): Promise<PageData | null> {
  const all = await getDynamicPages()
  return all.find((p) => p.slug === slug && p.isPublished) ?? null
}

export async function getLiveStreamsList(): Promise<LiveStreamData[]> {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [rows, tRows] = await Promise.all([
    db.select().from(liveStreams).orderBy(desc(liveStreams.currentViewers)),
    db
      .select({
        id: tournaments.id,
        shortName: tournaments.shortName,
        name: tournaments.name,
        status: tournaments.status,
        organizer: tournaments.organizer,
        liveStreamUrl: tournaments.liveStreamUrl,
        peakViewers: tournaments.peakViewers,
      })
      .from(tournaments)
      .where(isNull(tournaments.archivedAt)),
  ])
  const tMap = new Map(tRows.map((t) => [t.id, t.shortName]))
  const results: LiveStreamData[] = rows.map((s) => ({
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

  const existingUrls = new Set(results.map((r) => r.streamUrl.trim().toLowerCase()))
  for (const t of tRows) {
    if (t.status !== 'live' || !t.liveStreamUrl?.trim()) continue
    const cleanUrl = t.liveStreamUrl.trim()
    if (existingUrls.has(cleanUrl.toLowerCase())) continue
    const lower = cleanUrl.toLowerCase()
    const platform = lower.includes('twitch.tv')
      ? 'twitch'
      : lower.includes('kick.com')
        ? 'kick'
        : lower.includes('loco.gg')
          ? 'loco'
          : 'youtube'
    results.push({
      id: `tournament-live-${t.id}`,
      title: `${t.name} — Live Broadcast`,
      tournamentName: t.shortName || t.name,
      platform,
      channelName: t.organizer || t.shortName || 'Official Broadcast',
      streamUrl: cleanUrl,
      isOfficial: true,
      isLive: true,
      currentViewers: 0,
      peakViewers: 0,
    })
    existingUrls.add(cleanUrl.toLowerCase())
  }
  return results
}

export async function listMediaAssets(limitCount = 200) {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const safeLimit = Math.min(Math.max(1, Math.floor(limitCount)), 1000)
  return db
    .select()
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.createdAt))
    .limit(safeLimit)
}

export async function renameMediaAsset(id: string, filename: string) {
  if (!isDatabaseConfigured()) return { ok: false as const, error: 'Database not configured' }
  const cleanName = filename.trim()
  if (!cleanName) return { ok: false as const, error: 'Filename is required' }
  if (cleanName.length > 180) {
    return { ok: false as const, error: 'Filename must be 180 characters or fewer' }
  }
  const db = getDb()
  const [updated] = await db
    .update(mediaAssets)
    .set({ filename: cleanName })
    .where(eq(mediaAssets.id, id))
    .returning()
  if (!updated) return { ok: false as const, error: 'Asset not found' }
  return { ok: true as const, asset: updated }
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
    throw new Error('Connect Cloudflare D1 (CLOUDFLARE_API_TOKEN & D1_DATABASE_ID) to persist match updates.')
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

  await insertInChunks(
    rows,
    (chunk) => db.insert(matchResultsBr).values(chunk),
    9
  )

  return createdMatch
}

export async function getPublicOrgsList() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [orgRows, aliasRows, teamCounts, playerCounts, creatorCounts] =
    await Promise.all([
      db
        .select({
          id: orgs.id,
          slug: orgs.slug,
          name: orgs.name,
          shortCode: orgs.shortCode,
          region: orgs.region,
          country: orgs.country,
          logoUrl: orgs.logoUrl,
          bannerUrl: orgs.bannerUrl,
          status: orgs.status,
          isVerified: orgs.isVerified,
        })
        .from(orgs)
        .where(isNull(orgs.archivedAt))
        .orderBy(asc(orgs.name)),
      db.select({ orgId: orgAliases.orgId, aliasName: orgAliases.aliasName }).from(orgAliases),
      db
        .select({ orgId: teams.orgId, n: sql<number>`count(*)` })
        .from(teams)
        .where(and(isNull(teams.archivedAt), isNotNull(teams.orgId)))
        .groupBy(teams.orgId),
      db
        .select({ orgId: players.currentOrgId, n: sql<number>`count(*)` })
        .from(players)
        .where(and(isNull(players.archivedAt), isNotNull(players.currentOrgId)))
        .groupBy(players.currentOrgId),
      db
        .select({ orgId: orgCreators.orgId, n: sql<number>`count(*)` })
        .from(orgCreators)
        .where(and(isNull(orgCreators.archivedAt), isNotNull(orgCreators.orgId)))
        .groupBy(orgCreators.orgId),
    ])

  const aliasesByOrg = new Map<string, string[]>()
  for (const a of aliasRows) {
    const list = aliasesByOrg.get(a.orgId)
    if (list) list.push(a.aliasName)
    else aliasesByOrg.set(a.orgId, [a.aliasName])
  }
  const teamCountMap = new Map(teamCounts.map((r) => [r.orgId!, Number(r.n ?? 0)]))
  const playerCountMap = new Map(playerCounts.map((r) => [r.orgId!, Number(r.n ?? 0)]))
  const creatorCountMap = new Map(creatorCounts.map((r) => [r.orgId!, Number(r.n ?? 0)]))

  return orgRows.map((o) => ({
    ...o,
    aliases: aliasesByOrg.get(o.id) ?? [],
    teamsCount: teamCountMap.get(o.id) ?? 0,
    playersCount: playerCountMap.get(o.id) ?? 0,
    creatorsCount: creatorCountMap.get(o.id) ?? 0,
  }))
}

export async function getHomeCountsAndLogos() {
  if (!isDatabaseConfigured()) {
    return {
      counts: { orgs: 0, players: 0, creators: 0 },
      orgLogos: [] as { name: string; shortCode: string; logoUrl: string }[],
      teamLogos: [] as { id: string; name: string; tag: string; logoUrl: string }[],
    }
  }
  const db = getDb()
  const [orgCountRow, playerCountRow, creatorCountRow, orgLogoRows, teamLogoRows] =
    await Promise.all([
      db.select({ n: sql<number>`count(*)` }).from(orgs).where(isNull(orgs.archivedAt)),
      db.select({ n: sql<number>`count(*)` }).from(players).where(isNull(players.archivedAt)),
      db.select({ n: sql<number>`count(*)` }).from(orgCreators).where(isNull(orgCreators.archivedAt)),
      db
        .select({
          name: orgs.name,
          shortCode: orgs.shortCode,
          logoUrl: orgs.logoUrl,
        })
        .from(orgs)
        .where(and(isNull(orgs.archivedAt), isNotNull(orgs.logoUrl))),
      db
        .select({
          id: teams.id,
          name: teams.name,
          tag: teams.tag,
          logoUrl: teams.logoUrl,
        })
        .from(teams)
        .where(and(isNull(teams.archivedAt), isNotNull(teams.logoUrl))),
    ])

  return {
    counts: {
      orgs: Number(orgCountRow[0]?.n ?? 0),
      players: Number(playerCountRow[0]?.n ?? 0),
      creators: Number(creatorCountRow[0]?.n ?? 0),
    },
    orgLogos: orgLogoRows.filter((o): o is typeof o & { logoUrl: string } => Boolean(o.logoUrl)),
    teamLogos: teamLogoRows.filter((t): t is typeof t & { logoUrl: string } => Boolean(t.logoUrl)),
  }
}

export async function getPlayersBriefByIds(playerIds: string[]) {
  const uniqueIds = Array.from(new Set(playerIds.filter(Boolean)))
  if (!isDatabaseConfigured() || uniqueIds.length === 0) return []
  const db = getDb()
  const pRows = await db
    .select({
      id: players.id,
      photoUrl: players.photoUrl,
      currentTeamId: players.currentTeamId,
      currentOrgId: players.currentOrgId,
    })
    .from(players)
    .where(and(inArray(players.id, uniqueIds), isNull(players.archivedAt)))

  const teamIds = Array.from(new Set(pRows.map((p) => p.currentTeamId).filter(Boolean) as string[]))
  const orgIds = Array.from(new Set(pRows.map((p) => p.currentOrgId).filter(Boolean) as string[]))
  const [tRows, oRows] = await Promise.all([
    teamIds.length > 0
      ? db.select({ id: teams.id, name: teams.name, orgId: teams.orgId }).from(teams).where(inArray(teams.id, teamIds))
      : Promise.resolve([]),
    orgIds.length > 0
      ? db.select({ id: orgs.id, name: orgs.name }).from(orgs).where(inArray(orgs.id, orgIds))
      : Promise.resolve([]),
  ])
  const teamMap = new Map(tRows.map((t) => [t.id, t]))
  const orgMap = new Map(oRows.map((o) => [o.id, o]))

  return pRows.map((p) => {
    const t = p.currentTeamId ? teamMap.get(p.currentTeamId) : undefined
    const o = p.currentOrgId ? orgMap.get(p.currentOrgId) : undefined
    return {
      id: p.id,
      photoUrl: p.photoUrl,
      teamName: o?.name ?? t?.name ?? null,
    }
  })
}

export async function getPublicOrgBySlug(slugOrId: string) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  const key = slugOrId.trim()
  if (!key) return null

  const [org] = isUuid(key)
    ? await db
      .select()
      .from(orgs)
      .where(and(eq(orgs.id, key), isNull(orgs.archivedAt)))
      .limit(1)
    : await db
      .select()
      .from(orgs)
      .where(
        and(
          isNull(orgs.archivedAt),
          or(eq(orgs.slug, key.toLowerCase()), ciLike(orgs.shortCode, key))
        )
      )
      .limit(1)
  if (!org) return null

  const [aliases, orgTeams, directOrgPlayers, openTenures, allOrgs, creatorRows, gameRows, partRows, ledgerRows, tourneyMetaRows] =
    await Promise.all([
      db.select().from(orgAliases).where(eq(orgAliases.orgId, org.id)),
      db
        .select()
        .from(teams)
        .where(and(eq(teams.orgId, org.id), isNull(teams.archivedAt)))
        .orderBy(asc(teams.name)),
      db
        .select()
        .from(players)
        .where(and(eq(players.currentOrgId, org.id), isNull(players.archivedAt)))
        .orderBy(desc(players.totalElims)),
      db
        .select()
        .from(rosterTenures)
        .where(and(eq(rosterTenures.isCurrent, true), isNull(rosterTenures.leftAt))),
      db
        .select({ id: orgs.id, name: orgs.name, shortCode: orgs.shortCode })
        .from(orgs)
        .where(isNull(orgs.archivedAt)),
      db
        .select()
        .from(orgCreators)
        .where(and(eq(orgCreators.orgId, org.id), isNull(orgCreators.archivedAt)))
        .orderBy(asc(orgCreators.name)),
      db.select().from(games),
      db.select().from(tournamentParticipants),
      db.select().from(earningsLedger).catch(() => []),
      db
        .select({
          id: tournaments.id,
          name: tournaments.name,
          slug: tournaments.slug,
          logoUrl: tournaments.logoUrl,
          gameId: tournaments.gameId,
          tier: tournaments.tier,
          startsAt: tournaments.startsAt,
        })
        .from(tournaments)
        .where(isNull(tournaments.archivedAt)),
    ])

  const orgTeamIds = new Set(orgTeams.map((t) => t.id))
  const openTenuresForThisOrg = openTenures.filter(
    (tn) => tn.orgId === org.id || (tn.teamId && orgTeamIds.has(tn.teamId))
  )
  const extraTenurePlayerIds = Array.from(
    new Set(
      openTenuresForThisOrg
        .map((tn) => tn.playerId)
        .filter((pid) => !directOrgPlayers.some((p) => p.id === pid))
    )
  )
  const extraTenurePlayers = await queryInChunks(extraTenurePlayerIds, (chunk) =>
    db
      .select()
      .from(players)
      .where(and(inArray(players.id, chunk), isNull(players.archivedAt)))
  )

  const combinedPlayers = [...directOrgPlayers, ...extraTenurePlayers].sort(
    (a, b) => b.totalElims - a.totalElims || a.ign.localeCompare(b.ign)
  )
  const extraLinkedCreatorPlayerIds = Array.from(
    new Set(
      creatorRows
        .filter((c) => !c.photoUrl && c.linkedPlayerId)
        .map((c) => c.linkedPlayerId as string)
        .filter((pid) => !combinedPlayers.some((p) => p.id === pid))
    )
  )
  const extraLinkedCreatorPlayers =
    extraLinkedCreatorPlayerIds.length > 0
      ? await db
        .select({ id: players.id, photoUrl: players.photoUrl })
        .from(players)
        .where(and(inArray(players.id, extraLinkedCreatorPlayerIds), isNull(players.archivedAt)))
      : []

  const playerPhotoById = new Map<string, string>()
  const playerPhotoByName = new Map<string, string>()
  for (const p of combinedPlayers) {
    if (p.photoUrl) {
      playerPhotoById.set(p.id, p.photoUrl)
      playerPhotoByName.set(p.ign.trim().toLowerCase(), p.photoUrl)
      if (p.realName) {
        playerPhotoByName.set(p.realName.trim().toLowerCase(), p.photoUrl)
      }
    }
  }
  for (const p of extraLinkedCreatorPlayers) {
    if (p.photoUrl) playerPhotoById.set(p.id, p.photoUrl)
  }

  const allOrgMap = new Map(allOrgs.map((o) => [o.id, o]))
  const gameMap = new Map(gameRows.map((g) => [g.id, g]))
  const tourneyMap = new Map(tourneyMetaRows.map((t) => [t.id, t]))

  // Aggregate real org earnings from tournament_participants + earnings_ledger (fallback to teams.total_earnings_*)
  let totalUsd = 0
  let totalInr = 0
  const earningEventIds = new Set<string>()
  const orgPayoutAchievements: Array<{
    id: string
    title: string
    category: string
    gameSlug: string
    gameName: string
    tournamentName: string
    tournamentSlug: string | null
    tournamentLogoUrl: string | null
    year: string | null
    holderName: string
    source: 'tournament' | 'player'
    placement: number | null
    prizeUsd: number
    prizeInr: number
  }> = []

  const myTeamIds = new Set(orgTeams.map((t) => t.id))
  const teamNameById = new Map(orgTeams.map((t) => [t.id, t.name]))

  for (const p of partRows) {
    if (p.orgId !== org.id && !myTeamIds.has(p.teamId)) continue
    const usd = p.prizeWonUsd ?? 0
    const inr = p.prizeWonInr ?? 0
    if (usd > 0 || inr > 0) {
      totalUsd += usd
      totalInr += inr
      earningEventIds.add(p.tournamentId)
    }
    const tMeta = tourneyMap.get(p.tournamentId)
    const gMeta = tMeta ? gameMap.get(tMeta.gameId) : null
    if (tMeta && p.finalPlacement && p.finalPlacement <= 4) {
      const label =
        p.finalPlacement === 1
          ? 'Champion'
          : p.finalPlacement === 2
            ? 'Runner-up'
            : p.finalPlacement === 3
              ? '3rd Place'
              : 'Top 4'
      orgPayoutAchievements.push({
        id: `tp-${p.id}`,
        title: `${label} · ${tMeta.name}`,
        category: p.finalPlacement === 1 ? 'champion' : p.finalPlacement === 2 ? 'runner_up' : 'podium',
        gameSlug: gMeta?.slug ?? 'esports',
        gameName: gMeta?.shortName ?? gMeta?.name ?? 'Esports',
        tournamentName: tMeta.name,
        tournamentSlug: tMeta.slug,
        tournamentLogoUrl: tMeta.logoUrl ?? null,
        year: tMeta.startsAt ? String(new Date(tMeta.startsAt).getUTCFullYear()) : null,
        holderName: teamNameById.get(p.teamId) ?? org.name,
        source: 'tournament',
        placement: p.finalPlacement,
        prizeUsd: usd,
        prizeInr: inr,
      })
    }
  }

  for (const l of ledgerRows) {
    if (l.orgId !== org.id && (!l.teamId || !myTeamIds.has(l.teamId))) continue
    const usd = l.amountUsd ?? 0
    const inr = l.amountInr ?? 0
    if (usd > 0 || inr > 0) {
      totalUsd += usd
      totalInr += inr
      earningEventIds.add(l.tournamentId)
    }
  }

  if (totalUsd === 0 && totalInr === 0) {
    for (const t of orgTeams) {
      totalUsd += t.totalEarningsUsd ?? 0
      totalInr += t.totalEarningsInr ?? 0
    }
  }

  // Collectively gather achievements from EVERY player currently on this org's rosters
  for (const p of combinedPlayers) {
    const gMeta = gameMap.get(p.gameId)
    const list = Array.isArray(p.achievements) ? p.achievements : []
    for (let i = 0; i < list.length; i++) {
      const a = list[i]
      if (!a || !a.title) continue
      orgPayoutAchievements.push({
        id: `pa-${p.id}-${i}`,
        title: a.title,
        category: a.category ?? 'award',
        gameSlug: a.gameSlug || gMeta?.slug || 'esports',
        gameName: gMeta?.shortName ?? gMeta?.name ?? (a.gameSlug?.toUpperCase() || 'Esports'),
        tournamentName: a.tournamentName ?? a.title,
        tournamentSlug: null,
        tournamentLogoUrl: null,
        year: a.year ?? null,
        holderName: p.ign,
        source: 'player',
        placement: a.category === 'champion' ? 1 : a.category === 'runner_up' ? 2 : null,
        prizeUsd: 0,
        prizeInr: 0,
      })
    }
  }

  orgPayoutAchievements.sort((a, b) => {
    const rank = (c: typeof a) =>
      c.category === 'champion' ? 0 : c.category === 'runner_up' ? 1 : c.category === 'podium' ? 2 : c.category === 'mvp' || c.category === 'fmvp' ? 3 : 4
    const rd = rank(a) - rank(b)
    if (rd !== 0) return rd
    return Number(b.year ?? 0) - Number(a.year ?? 0)
  })

  const estimatedTotalUsd = totalUsd + Math.round(totalInr / 84)

  return {
    ...org,
    aliases: aliases.map((a) => a.aliasName),
    earnings: {
      totalUsd,
      totalInr,
      estimatedTotalUsd,
      eventsCount: earningEventIds.size,
    },
    collectiveAchievements: orgPayoutAchievements.slice(0, 24),
    teams: orgTeams.map((t) => {
      const g = gameMap.get(t.gameId)
      return {
        ...t,
        gameName: g?.shortName ?? 'Game',
        gameFullName: g?.name ?? g?.shortName ?? 'Game',
        gameSlug: g?.slug ?? 'bgmi',
        gameLogoUrl: g?.logoUrl ?? null,
        gameBannerUrl: g?.bannerUrl ?? null,
        gameAccentColor: g?.accentColor ?? '#8B5CF6',
      }
    }),
    players: combinedPlayers.map((p) => {
      const tenureHere = openTenuresForThisOrg.find((tn) => tn.playerId === p.id)
      const activeOtherOrg =
        p.currentOrgId && p.currentOrgId !== org.id
          ? (allOrgMap.get(p.currentOrgId) ?? null)
          : null
      return {
        ...p,
        gameName: gameMap.get(p.gameId)?.shortName ?? 'Game',
        gameSlug: gameMap.get(p.gameId)?.slug ?? 'bgmi',
        tenureType: tenureHere?.tenureType ?? 'permanent',
        rosterStatus:
          tenureHere?.rosterStatus ??
          (p.status === 'benched' ? 'benched' : 'active'),
        playingAtOrgShortCode: activeOtherOrg?.shortCode ?? null,
        playingAtOrgName: activeOtherOrg?.name ?? null,
      }
    }),
    creators: creatorRows.map((c) => {
      const resolvedPhoto =
        c.photoUrl ||
        (c.linkedPlayerId ? playerPhotoById.get(c.linkedPlayerId) : null) ||
        playerPhotoByName.get(c.name.trim().toLowerCase()) ||
        (c.realName ? playerPhotoByName.get(c.realName.trim().toLowerCase()) : null) ||
        null
      return {
        ...c,
        photoUrl: resolvedPhoto,
        gameName: c.primaryGameId
          ? (gameMap.get(c.primaryGameId)?.shortName ?? 'Game')
          : 'All / IRL',
        gameSlug: c.primaryGameId ? (gameMap.get(c.primaryGameId)?.slug ?? null) : null,
      }
    }),
  }
}

export async function getPublicCreatorsList(orgSlug?: string) {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [creatorRows, orgRows, gameRows, snapshotRows] = await Promise.all([
    db
      .select()
      .from(orgCreators)
      .where(isNull(orgCreators.archivedAt))
      .orderBy(asc(orgCreators.name)),
    db
      .select({
        id: orgs.id,
        slug: orgs.slug,
        name: orgs.name,
        shortCode: orgs.shortCode,
        logoUrl: orgs.logoUrl,
        region: orgs.region,
        country: orgs.country,
        isVerified: orgs.isVerified,
      })
      .from(orgs)
      .where(isNull(orgs.archivedAt)),
    db.select().from(games),
    db
      .select({
        creatorId: creatorViewershipSnapshots.creatorId,
        platform: creatorViewershipSnapshots.platform,
        periodType: creatorViewershipSnapshots.periodType,
        peakViewers: creatorViewershipSnapshots.peakViewers,
      })
      .from(creatorViewershipSnapshots),
  ])
  let audienceRows: (typeof creatorAudienceMetrics.$inferSelect)[] = []
  try {
    audienceRows = await db.select().from(creatorAudienceMetrics)
  } catch (error) {
    const causeMessage =
      typeof error === 'object' && error !== null && 'cause' in error
        ? String((error as { cause?: { message?: string } }).cause?.message ?? '')
        : ''
    const message = `${error instanceof Error ? error.message : ''} ${causeMessage}`
    if (!message.includes('no such table: creator_audience_metrics')) throw error
    console.error(
      'Creator audience counts are unavailable until backend/drizzle-d1/0003_creator_audience.sql is applied.'
    )
  }

  const missingPhotoPlayerIds = Array.from(
    new Set(
      creatorRows
        .filter((c) => !c.photoUrl && c.linkedPlayerId)
        .map((c) => c.linkedPlayerId as string)
    )
  )
  const fallbackPlayerRows = await queryInChunks(missingPhotoPlayerIds, (chunk) =>
    db
      .select({ id: players.id, photoUrl: players.photoUrl })
      .from(players)
      .where(and(inArray(players.id, chunk), isNull(players.archivedAt)))
  )
  const fallbackPhotoByPlayerId = new Map<string, string>()
  for (const p of fallbackPlayerRows) {
    if (p.photoUrl) fallbackPhotoByPlayerId.set(p.id, p.photoUrl)
  }

  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const gameMap = new Map(gameRows.map((g) => [g.id, g]))
  const audienceByCreator = new Map<
    string,
    Partial<
      Record<
        'youtube' | 'twitch' | 'kick',
        Pick<(typeof audienceRows)[number], 'count' | 'metricType'>
      >
    >
  >()
  for (const row of audienceRows) {
    const metrics = audienceByCreator.get(row.creatorId) ?? {}
    metrics[row.platform] = { count: row.count, metricType: row.metricType }
    audienceByCreator.set(row.creatorId, metrics)
  }

  const peaksByCreator = new Map<
    string,
    Partial<Record<'youtube' | 'twitch' | 'kick', { week: number; month: number }>>
  >()
  for (const snap of snapshotRows) {
    if (snap.platform !== 'youtube' && snap.platform !== 'twitch' && snap.platform !== 'kick') {
      continue
    }
    const entry = peaksByCreator.get(snap.creatorId) ?? {}
    const current = entry[snap.platform] ?? { week: 0, month: 0 }
    if (snap.periodType === 'weekly') {
      current.week = Math.max(current.week, snap.peakViewers ?? 0)
    } else if (snap.periodType === 'monthly') {
      current.month = Math.max(current.month, snap.peakViewers ?? 0)
    }
    entry[snap.platform] = current
    peaksByCreator.set(snap.creatorId, entry)
  }

  const mapped = creatorRows.map((c) => {
    const org = c.orgId ? orgMap.get(c.orgId) : null
    const game = c.primaryGameId ? gameMap.get(c.primaryGameId) : null
    const platformPeaks = peaksByCreator.get(c.id) ?? {}
    if (
      c.primaryPlatform === 'youtube' ||
      c.primaryPlatform === 'twitch' ||
      c.primaryPlatform === 'kick'
    ) {
      const existing = platformPeaks[c.primaryPlatform] ?? { week: 0, month: 0 }
      platformPeaks[c.primaryPlatform] = {
        week: Math.max(existing.week, c.peakViewersWeek ?? 0),
        month: Math.max(existing.month, c.peakViewersMonth ?? 0),
      }
    }
    return {
      ...c,
      photoUrl:
        c.photoUrl ||
        (c.linkedPlayerId ? (fallbackPhotoByPlayerId.get(c.linkedPlayerId) ?? null) : null),
      orgName: org?.name ?? null,
      orgSlug: org?.slug ?? null,
      orgShortCode: org?.shortCode ?? null,
      gameName: game?.shortName ?? 'All / Variety',
      gameSlug: game?.slug ?? null,
      audienceMetrics: audienceByCreator.get(c.id) ?? {},
      platformPeaks,
    }
  })

  return orgSlug ? mapped.filter((c) => c.orgSlug === orgSlug) : mapped
}

function findLeadershipRolesForNames(
  orgRows: {
    id: string
    name: string
    slug: string
    shortCode: string
    founders: string[]
    ceo: string | null
  }[],
  candidateNames: (string | null | undefined)[]
): {
  orgId: string
  orgName: string
  orgSlug: string
  orgShortCode: string
  role: 'Founder' | 'Co-Founder' | 'CEO'
}[] {
  const cleanNames = candidateNames
    .map((n) => (n ?? '').trim().toLowerCase())
    .filter(Boolean)
  if (cleanNames.length === 0) return []

  const results: {
    orgId: string
    orgName: string
    orgSlug: string
    orgShortCode: string
    role: 'Founder' | 'Co-Founder' | 'CEO'
  }[] = []

  for (const o of orgRows) {
    const founders = Array.isArray(o.founders) ? o.founders : []
    const isFounder = founders.some((f) =>
      cleanNames.includes(f.trim().toLowerCase())
    )
    if (isFounder) {
      results.push({
        orgId: o.id,
        orgName: o.name,
        orgSlug: o.slug,
        orgShortCode: o.shortCode,
        role: founders.length > 1 ? 'Co-Founder' : 'Founder',
      })
    }

    const ceos = (o.ceo ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
    if (ceos.some((c) => cleanNames.includes(c))) {
      results.push({
        orgId: o.id,
        orgName: o.name,
        orgSlug: o.slug,
        orgShortCode: o.shortCode,
        role: 'CEO',
      })
    }
  }

  return results
}

export async function getPublicCreatorBySlug(slug: string) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()

  let [creator] = await db
    .select()
    .from(orgCreators)
    .where(and(eq(orgCreators.slug, slug), isNull(orgCreators.archivedAt)))
    .limit(1)

  if (!creator && /^[0-9a-f-]{36}$/i.test(slug)) {
    ;[creator] = await db
      .select()
      .from(orgCreators)
      .where(and(eq(orgCreators.id, slug), isNull(orgCreators.archivedAt)))
      .limit(1)
  }

  if (!creator) return null

  const [orgRows, gameRows, siblingRows, linkedPlayerRows] = await Promise.all([
    creator.orgId
      ? db
        .select()
        .from(orgs)
        .where(and(eq(orgs.id, creator.orgId), isNull(orgs.archivedAt)))
        .limit(1)
      : Promise.resolve([]),
    creator.primaryGameId
      ? db
        .select()
        .from(games)
        .where(eq(games.id, creator.primaryGameId))
        .limit(1)
      : Promise.resolve([]),
    creator.orgId
      ? db
        .select()
        .from(orgCreators)
        .where(
          and(
            eq(orgCreators.orgId, creator.orgId),
            isNull(orgCreators.archivedAt)
          )
        )
        .orderBy(asc(orgCreators.name))
      : Promise.resolve([]),
    creator.linkedPlayerId
      ? db
        .select()
        .from(players)
        .where(and(eq(players.id, creator.linkedPlayerId), isNull(players.archivedAt)))
        .limit(1)
      : creator.orgId
        ? db
          .select()
          .from(players)
          .where(
            and(
              eq(players.currentOrgId, creator.orgId),
              ciLike(players.ign, creator.name),
              isNull(players.archivedAt)
            )
          )
          .limit(1)
        : Promise.resolve([]),
  ])

  const org = orgRows[0] ?? null
  const game = gameRows[0] ?? null
  const rawLinkedPlayer = linkedPlayerRows[0] ?? null
  const linkedPlayerGame = rawLinkedPlayer
    ? (
      await db
        .select()
        .from(games)
        .where(eq(games.id, rawLinkedPlayer.gameId))
        .limit(1)
    )[0] ?? null
    : null
  const linkedPlayerTeam = rawLinkedPlayer?.currentTeamId
    ? (
      await db
        .select()
        .from(teams)
        .where(eq(teams.id, rawLinkedPlayer.currentTeamId))
        .limit(1)
    )[0] ?? null
    : null

  const otherOrgCreators = siblingRows
    .filter((c) => c.id !== creator.id)
    .slice(0, 6)

  const allActiveOrgs = await db
    .select({
      id: orgs.id,
      name: orgs.name,
      slug: orgs.slug,
      shortCode: orgs.shortCode,
      founders: orgs.founders,
      ceo: orgs.ceo,
    })
    .from(orgs)
    .where(isNull(orgs.archivedAt))

  const leadershipRoles = findLeadershipRolesForNames(allActiveOrgs, [
    creator.name,
    creator.realName,
    rawLinkedPlayer?.ign,
    rawLinkedPlayer?.realName,
  ])

  return {
    ...creator,
    realName: creator.realName ?? rawLinkedPlayer?.realName ?? null,
    photoUrl: creator.photoUrl ?? rawLinkedPlayer?.photoUrl ?? null,
    bio: creator.bio ?? rawLinkedPlayer?.bio ?? null,
    socials:
      creator.socials && Object.values(creator.socials).some(Boolean)
        ? creator.socials
        : (rawLinkedPlayer?.socials ?? {}),
    org: org
      ? {
        id: org.id,
        name: org.name,
        slug: org.slug,
        shortCode: org.shortCode,
        logoUrl: org.logoUrl,
        country: org.country,
        region: org.region,
        status: org.status,
      }
      : null,
    game: game
      ? {
        id: game.id,
        name: game.name,
        shortName: game.shortName,
        slug: game.slug,
        logoUrl: game.logoUrl,
        accentColor: game.accentColor,
      }
      : null,
    linkedPlayer: rawLinkedPlayer
      ? {
        id: rawLinkedPlayer.id,
        slug: rawLinkedPlayer.slug,
        ign: rawLinkedPlayer.ign,
        role: rawLinkedPlayer.role,
        gameSlug: linkedPlayerGame?.slug ?? 'bgmi',
        gameName: linkedPlayerGame?.shortName ?? 'BGMI',
        teamName: linkedPlayerTeam?.name ?? null,
      }
      : null,
    leadershipRoles,
    otherOrgCreators,
  }
}

export async function getPublicPlayerProfile(gameSlug: string, playerSlug: string) {
  if (!isDatabaseConfigured()) {
    return null
  }

  const db = getDb()
  const [game] = await db
    .select()
    .from(games)
    .where(eq(games.slug, gameSlug))
    .limit(1)
  if (!game) return null

  const [player] = await db
    .select()
    .from(players)
    .where(
      and(
        eq(players.gameId, game.id),
        eq(players.slug, playerSlug),
        isNull(players.archivedAt)
      )
    )
    .limit(1)
  if (!player) return null

  const [orgRows, teamRows, tenureRows, statRows, tourneyRows] =
    await Promise.all([
      db
        .select({
          id: orgs.id,
          slug: orgs.slug,
          name: orgs.name,
          shortCode: orgs.shortCode,
          logoUrl: orgs.logoUrl,
          region: orgs.region,
          country: orgs.country,
          isVerified: orgs.isVerified,
          founders: orgs.founders,
          ceo: orgs.ceo,
        })
        .from(orgs),
      db.select().from(teams).where(eq(teams.gameId, game.id)),
      db
        .select()
        .from(rosterTenures)
        .where(eq(rosterTenures.playerId, player.id))
        .orderBy(desc(rosterTenures.joinedAt)),
      db
        .select()
        .from(playerTournamentStats)
        .where(eq(playerTournamentStats.playerId, player.id))
        .orderBy(desc(playerTournamentStats.createdAt)),
      db
        .select()
        .from(tournaments)
        .where(
          and(
            eq(tournaments.gameId, game.id),
            isNull(tournaments.archivedAt),
            ne(tournaments.status, 'draft')
          )
        ),
    ])

  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const teamMap = new Map(teamRows.map((t) => [t.id, t]))
  const tourneyMap = new Map(tourneyRows.map((tr) => [tr.id, tr]))

  const currentOrg = player.currentOrgId
    ? (orgMap.get(player.currentOrgId) ?? null)
    : null
  const currentTeam = player.currentTeamId
    ? (teamMap.get(player.currentTeamId) ?? null)
    : null

  const mappedTenures = tenureRows.map((t) => {
    const o = t.orgId ? orgMap.get(t.orgId) : null
    return {
      id: t.id,
      orgName: o?.name ?? t.orgNameSnapshot,
      orgShortCode: o?.shortCode ?? null,
      orgSlug: o?.slug ?? null,
      orgLogoUrl: o?.logoUrl ?? null,
      role: t.role,
      tenureType: t.tenureType,
      rosterStatus: t.rosterStatus,
      joinedAt: t.joinedAt.toISOString(),
      leftAt: t.leftAt ? t.leftAt.toISOString() : null,
      isCurrent: t.isCurrent,
      sourceUrl: t.sourceUrl,
    }
  })

  const activeTenures = mappedTenures
    .filter((tn) => tn.isCurrent && !tn.leftAt)
    .sort((a, b) => (a.rosterStatus === 'active' ? -1 : b.rosterStatus === 'active' ? 1 : 0))

  const [linkedCreatorById] = await db
    .select()
    .from(orgCreators)
    .where(and(eq(orgCreators.linkedPlayerId, player.id), isNull(orgCreators.archivedAt)))
    .limit(1)

  const linkedCreator =
    linkedCreatorById ??
    (player.currentOrgId
      ? (
        await db
          .select()
          .from(orgCreators)
          .where(
            and(
              eq(orgCreators.orgId, player.currentOrgId),
              ciLike(orgCreators.name, player.ign),
              isNull(orgCreators.archivedAt)
            )
          )
          .limit(1)
      )[0] ?? null
      : null)

  const leadershipRoles = findLeadershipRolesForNames(orgRows, [
    player.ign,
    player.realName,
    linkedCreator?.name,
    linkedCreator?.realName,
  ])

  return {
    id: player.id,
    gameId: player.gameId,
    gameSlug: game.slug,
    currentTeamId: player.currentTeamId,
    teamName: currentTeam?.name ?? null,
    teamTag: currentTeam?.tag ?? null,
    slug: player.slug,
    ign: player.ign,
    realName: player.realName,
    nationality: player.nationality,
    dateOfBirth: player.dateOfBirth,
    role: player.role,
    status: player.status,
    photoUrl: player.photoUrl,
    galleryUrls: player.galleryUrls ?? [],
    videoUrls: player.videoUrls ?? [],
    bio: player.bio,
    socials: player.socials,
    statsMode: player.statsMode,
    baselineElims: player.baselineElims,
    baselineMatches: player.baselineMatches,
    baselineCutoffDate: player.baselineCutoffDate,
    statsSourceNote: player.statsSourceNote,
    statsSourceUrls: player.statsSourceUrls,
    achievements: await (async () => {
      const achList = player.achievements ?? []
      if (achList.length === 0) return []

      // If any achievement references another game (e.g. PUBGM awards on a BGMI player),
      // load tournaments for those extra games too so logos always resolve.
      const extraGameSlugs = Array.from(
        new Set(
          achList
            .map((a) => (a.gameSlug ?? '').trim().toLowerCase())
            .filter((s) => s && s !== game.slug.toLowerCase())
        )
      )
      let allTourneyRows = tourneyRows
      if (extraGameSlugs.length > 0) {
        const extraGames = await db
          .select({ id: games.id })
          .from(games)
          .where(inArray(games.slug, extraGameSlugs))
        if (extraGames.length > 0) {
          const extraTourneys = await db
            .select()
            .from(tournaments)
            .where(
              and(
                inArray(
                  tournaments.gameId,
                  extraGames.map((g) => g.id)
                ),
                isNull(tournaments.archivedAt),
                ne(tournaments.status, 'draft')
              )
            )
          allTourneyRows = [...tourneyRows, ...extraTourneys]
        }
      }

      const normalize = (value: string) =>
        value
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, ' ')
          .trim()

      const tourneyIndex = allTourneyRows.map((tr) => ({
        slug: tr.slug,
        logoUrl: tr.logoUrl ?? null,
        nameNorm: normalize(tr.name),
        shortNorm: tr.shortName ? normalize(tr.shortName) : '',
      }))

      const matchTourney = (rawName?: string | null, fallbackTitle?: string | null) => {
        const candidates = [rawName, fallbackTitle].filter(
          (v): v is string => typeof v === 'string' && v.trim().length > 0
        )
        for (const cand of candidates) {
          const norm = normalize(cand)
          if (!norm) continue
          const exact = tourneyIndex.find(
            (t) =>
              (t.logoUrl && (t.nameNorm === norm || (t.shortNorm && t.shortNorm === norm)))
          ) ?? tourneyIndex.find(
            (t) => t.nameNorm === norm || (t.shortNorm && t.shortNorm === norm)
          )
          if (exact) return exact

          const subMatches = tourneyIndex
            .filter(
              (t) =>
                (t.nameNorm.length >= 4 && (norm.includes(t.nameNorm) || t.nameNorm.includes(norm))) ||
                (t.shortNorm.length >= 4 && (norm.includes(t.shortNorm) || t.shortNorm.includes(norm)))
            )
            .sort((a, b) => Number(Boolean(b.logoUrl)) - Number(Boolean(a.logoUrl)) || b.nameNorm.length - a.nameNorm.length)
          if (subMatches.length > 0) return subMatches[0]

          const candTokens = norm.split(' ').filter((w) => w.length >= 2)
          const candYear = candTokens.find((w) => /^20\d{2}$/.test(w))
          let best: { item: (typeof tourneyIndex)[number]; score: number } | null = null
          for (const t of tourneyIndex) {
            if (!t.logoUrl) continue
            const tTokens = `${t.nameNorm} ${t.shortNorm}`.split(' ').filter((w) => w.length >= 2)
            const tYear = tTokens.find((w) => /^20\d{2}$/.test(w))
            if (candYear && tYear && candYear !== tYear) continue
            const tSet = new Set(tTokens)
            const overlap = candTokens.filter((w) => tSet.has(w)).length
            const minReq = candYear ? 2 : 3
            if (overlap >= minReq && (!best || overlap > best.score)) {
              best = { item: t, score: overlap }
            }
          }
          if (best) return best.item
        }
        return null
      }

      return achList.map((ach) => {
        const matched = matchTourney(ach.tournamentName, ach.title)
        return {
          ...ach,
          tournamentSlug: matched?.slug ?? null,
          tournamentLogoUrl: matched?.logoUrl ?? null,
        }
      })
    })(),
    totalElims: player.totalElims,
    matchesPlayed: player.matchesPlayed,
    gearConfig: player.gearConfig,
    currentOrg: currentOrg
      ? {
        id: currentOrg.id,
        name: currentOrg.name,
        slug: currentOrg.slug,
        shortCode: currentOrg.shortCode,
        logoUrl: currentOrg.logoUrl,
      }
      : null,
    activeTenures,
    tenures: mappedTenures,
    leadershipRoles,
    linkedCreator: linkedCreator
      ? {
        id: linkedCreator.id,
        slug: linkedCreator.slug,
        name: linkedCreator.name,
        category: linkedCreator.category,
      }
      : null,
    tournamentStats: statRows
      .map((s) => {
        const tr = tourneyMap.get(s.tournamentId)
        return {
          id: s.id,
          tournamentName: tr?.name ?? 'Tournament',
          tournamentShortName: tr?.shortName ?? 'Event',
          tournamentSlug: tr?.slug ?? null,
          tournamentLogoUrl: tr?.logoUrl ?? null,
          tournamentTier: tr?.tier ?? 'A-Tier',
          tournamentStartsAt: tr?.startsAt ? tr.startsAt.toISOString() : null,
          matchesPlayed: s.matchesPlayed,
          elims: s.elims,
          assists: s.assists,
          damage: s.damage,
          mvps: s.mvps,
          teamPlacement: s.teamPlacement,
          prizeShareInr: s.prizeShareInr,
          sourceUrl: s.sourceUrl,
          notes: s.notes,
          _sortTime: tr?.startsAt ? tr.startsAt.getTime() : s.createdAt.getTime(),
        }
      })
      .sort((a, b) => b._sortTime - a._sortTime)
      .map(({ _sortTime: _, ...rest }) => rest),
  }
}

export async function getPublicTournamentDetail(
  gameSlug: string,
  tournamentSlug: string
) {
  if (!isDatabaseConfigured()) {
    return null
  }

  const db = getDb()
  const [game] = await db
    .select()
    .from(games)
    .where(eq(games.slug, gameSlug))
    .limit(1)
  if (!game) return null

  const [t] = await db
    .select()
    .from(tournaments)
    .where(
      and(
        eq(tournaments.gameId, game.id),
        eq(tournaments.slug, tournamentSlug),
        isNull(tournaments.archivedAt),
        ne(tournaments.status, 'draft')
      )
    )
    .limit(1)
  if (!t) return null

  const [
    stageRows,
    matchRows,
    participantRows,
    statRows,
    teamRows,
    orgRows,
    playerRows,
  ] = await Promise.all([
    db
      .select()
      .from(tournamentStages)
      .where(eq(tournamentStages.tournamentId, t.id))
      .orderBy(asc(tournamentStages.sortOrder)),
    db
      .select()
      .from(matches)
      .where(eq(matches.tournamentId, t.id))
      .orderBy(asc(matches.matchNumber)),
    db
      .select()
      .from(tournamentParticipants)
      .where(eq(tournamentParticipants.tournamentId, t.id))
      .orderBy(asc(tournamentParticipants.finalPlacement)),
    db
      .select()
      .from(playerTournamentStats)
      .where(eq(playerTournamentStats.tournamentId, t.id))
      .orderBy(desc(playerTournamentStats.elims)),
    db.select().from(teams).where(eq(teams.gameId, game.id)),
    db
      .select({
        id: orgs.id,
        slug: orgs.slug,
        name: orgs.name,
        shortCode: orgs.shortCode,
        logoUrl: orgs.logoUrl,
        region: orgs.region,
        country: orgs.country,
        isVerified: orgs.isVerified,
      })
      .from(orgs),
    db.select().from(players).where(eq(players.gameId, game.id)),
  ])

  const matchIds = matchRows.map((m) => m.id)
  const [brRows, overrideRows] = await Promise.all([
    queryInChunks(matchIds, (chunk) =>
      db
        .select()
        .from(matchResultsBr)
        .where(inArray(matchResultsBr.matchId, chunk))
    ),
    db
      .select()
      .from(tournamentStandingsOverrides)
      .where(eq(tournamentStandingsOverrides.tournamentId, t.id))
      .orderBy(asc(tournamentStandingsOverrides.rank)),
  ])

  const stageMap = new Map(stageRows.map((s) => [s.id, s.name]))
  const stageTypeMap = new Map(stageRows.map((s) => [s.id, s.stageType]))
  const teamMap = new Map(teamRows.map((tm) => [tm.id, tm]))
  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const playerMap = new Map(playerRows.map((p) => [p.id, p]))
  const matchMap = new Map(matchRows.map((m) => [m.id, m]))

  const buildStandings = (targetStageId: string | null): BrStandingRow[] => {
    const filteredBr = brRows.filter((r) => {
      if (!targetStageId) return true
      return matchMap.get(r.matchId)?.stageId === targetStageId
    })
    const stageOverrideRows = targetStageId
      ? overrideRows.filter((o) => o.stageId === targetStageId)
      : overrideRows.filter((o) => o.stageId === null)
    const fallbackOverallOverrides = stageOverrideRows

    if (
      (t.standingsMode === 'manual' && fallbackOverallOverrides.length > 0) ||
      (filteredBr.length === 0 && fallbackOverallOverrides.length > 0)
    ) {
      let maxLm = 0
      for (const o of fallbackOverallOverrides) {
        if ((o.lastMatchPoints ?? 0) > maxLm) maxLm = o.lastMatchPoints ?? 0
      }
      return fallbackOverallOverrides.map((o, idx) => {
        const tm = teamMap.get(o.teamId)
        return {
          rank: o.rank || idx + 1,
          teamId: o.teamId,
          teamName: tm?.name ?? 'Unknown Team',
          teamTag: tm?.tag ?? 'TBD',
          teamLogoUrl: tm?.logoUrl ?? null,
          matchesPlayed: o.matchesPlayed,
          wwcd: o.wwcd,
          placementPoints: o.placementPoints,
          elimPoints: o.elims,
          bonusPoints: o.bonusPoints,
          totalPoints: o.totalPoints,
          lastMatchPoints: o.lastMatchPoints ?? null,
          lastMatchLabel: t.pointsTableLastMatchLabel ?? null,
          isTopLastMatch: Boolean(
            o.lastMatchPoints !== null && maxLm > 0 && o.lastMatchPoints === maxLm
          ),
        }
      })
    }

    return computeBrStandings(
      filteredBr.map((r) => {
        const tm = teamMap.get(r.teamId)
        const m = matchMap.get(r.matchId)
        return {
          teamId: r.teamId,
          teamName: tm?.name ?? 'Unknown Team',
          teamTag: tm?.tag ?? 'TBD',
          teamLogoUrl: tm?.logoUrl ?? null,
          placement: r.placement,
          elims: r.elims,
          bonusPoints: r.bonusPoints ?? 0,
          matchNumber: m?.matchNumber ?? 0,
        }
      }),
      t.scoringRules
    )
  }

  const stageStandings: Record<string, BrStandingRow[]> = {}
  for (const st of stageRows) {
    stageStandings[st.name] = buildStandings(st.id)
  }

  return {
    id: t.id,
    gameId: t.gameId,
    gameSlug: game.slug,
    slug: t.slug,
    name: t.name,
    shortName: t.shortName,
    tier: t.tier,
    status:
      t.status === 'live' || t.status === 'completed'
        ? (t.status as 'live' | 'completed')
        : ('upcoming' as const),
    region: t.region,
    organizer: t.organizer ?? 'EsportsTalks',
    venue: t.venue ?? 'Online',
    prizePoolInr: t.prizePoolInr,
    prizePoolUsd: t.prizePoolUsd,
    peakViewers: t.peakViewers ?? 0,
    avgViewers: t.avgViewers ?? 0,
    hoursWatched: t.hoursWatched ?? 0,
    airtimeMinutes: t.airtimeMinutes ?? 0,
    viewershipSource: t.viewershipSource ?? null,
    viewershipUpdatedAt: t.viewershipUpdatedAt?.toISOString() ?? null,
    formatSummary: t.formatSummary ?? '',
    startsAt: t.startsAt?.toISOString() ?? new Date().toISOString(),
    endsAt: t.endsAt?.toISOString() ?? new Date().toISOString(),
    isFeatured: t.isFeatured,
    standingsMode: t.standingsMode === 'manual' ? ('manual' as const) : ('auto' as const),
    pointsTableLayout:
      t.pointsTableLayout === 'compact' ? ('compact' as const) : ('broadcast' as const),
    pointsTableStageLabel: t.pointsTableStageLabel ?? null,
    pointsTableLastMatchLabel: t.pointsTableLastMatchLabel ?? null,
    standings: buildStandings(null),
    stageStandings,
    logoUrl: t.logoUrl ?? null,
    bannerUrl: t.bannerUrl,
    galleryUrls: t.galleryUrls ?? [],
    sourceUrl: t.sourceUrl,
    verifiedLocked: t.verifiedLocked,
    scoringRules: t.scoringRules,
    isLan: t.isLan,
    isOfficialCircuit: t.isOfficialCircuit,
    editionYear: t.editionYear,
    engineType: normalizeGameEngine(game.engineType),
    stages: stageRows.map((s) => ({
      id: s.id,
      name: s.name,
      stageType: s.stageType,
      qualifyCount: s.qualifyCount ?? null,
      advancementZones: s.advancementZones ?? null,
    })),
    matches: [...matchRows]
      .sort((a, b) => {
        const ra = a.seriesDetails?.roundOrder ?? 999
        const rb = b.seriesDetails?.roundOrder ?? 999
        if (ra !== rb) return ra - rb
        const sa = a.seriesDetails?.slotOrder ?? 999
        const sb = b.seriesDetails?.slotOrder ?? 999
        if (sa !== sb) return sa - sb
        return a.matchNumber - b.matchNumber
      })
      .map((m) => {
        const tA = m.teamAId ? teamMap.get(m.teamAId) : null
        const tB = m.teamBId ? teamMap.get(m.teamBId) : null
        const oA = tA?.orgId ? orgMap.get(tA.orgId) : null
        const oB = tB?.orgId ? orgMap.get(tB.orgId) : null
        const sd = m.seriesDetails ?? {}
        return {
          id: m.id,
          stageName: m.stageId ? (stageMap.get(m.stageId) ?? null) : null,
          stageType: m.stageId ? (stageTypeMap.get(m.stageId) ?? null) : null,
          groupName: m.groupName ?? sd.group ?? null,
          matchNumber: m.matchNumber,
          title: m.title,
          mapName: m.mapName,
          status: m.status,
          scheduledAt: m.scheduledAt?.toISOString() ?? null,
          streamUrl: m.streamUrl ?? null,
          teamAId: m.teamAId ?? null,
          teamAName: tA?.name ?? sd.teamATbdLabel ?? null,
          teamATag: tA?.tag ?? null,
          teamASlug: tA?.slug ?? null,
          teamALogoUrl: tA?.logoUrl ?? oA?.logoUrl ?? null,
          teamBId: m.teamBId ?? null,
          teamBName: tB?.name ?? sd.teamBTbdLabel ?? null,
          teamBTag: tB?.tag ?? null,
          teamBSlug: tB?.slug ?? null,
          teamBLogoUrl: tB?.logoUrl ?? oB?.logoUrl ?? null,
          teamAScore: m.teamAScore,
          teamBScore: m.teamBScore,
          seriesMaps: sd.maps ?? [],
          bestOf: typeof sd.bestOf === 'number' ? sd.bestOf : null,
          casters: Array.isArray(sd.casters) ? sd.casters : [],
          fixture: {
            round: sd.round ?? null,
            roundOrder: typeof sd.roundOrder === 'number' ? sd.roundOrder : null,
            bracketSide: sd.bracketSide ?? null,
            slotOrder: typeof sd.slotOrder === 'number' ? sd.slotOrder : null,
            group: sd.group ?? null,
            teamATbdLabel: sd.teamATbdLabel ?? null,
            teamBTbdLabel: sd.teamBTbdLabel ?? null,
            nextMatchLabel: sd.nextMatchLabel ?? null,
            loserNextLabel: sd.loserNextLabel ?? null,
            matchUrl: sd.matchUrl ?? null,
          },
          brResults: brRows
            .filter((b) => b.matchId === m.id)
            .sort((a, b) => a.placement - b.placement)
            .map((b) => {
              const tm = teamMap.get(b.teamId)
              return {
                teamId: b.teamId,
                teamName: tm?.name ?? 'Team',
                teamTag: tm?.tag ?? 'TM',
                placement: b.placement,
                placementPoints: b.placementPoints,
                elims: b.elims,
                totalPoints: b.totalPoints,
                isWwcd: b.isWwcd,
              }
            }),
        }
      }),
    participants: participantRows.map((p) => {
      const tm = teamMap.get(p.teamId)
      const o = p.orgId ? orgMap.get(p.orgId) : null
      return {
        id: p.id,
        stageId: p.stageId ?? null,
        stageName: p.stageId ? (stageMap.get(p.stageId) ?? null) : null,
        teamName: tm?.name ?? 'Team',
        teamTag: tm?.tag ?? 'TM',
        teamSlug: tm?.slug ?? '',
        teamLogoUrl: tm?.logoUrl ?? o?.logoUrl ?? null,
        orgSlug: o?.slug ?? null,
        seedType: p.seedType,
        finalPlacement: p.finalPlacement,
        prizeWonInr: p.prizeWonInr,
        prizeWonUsd: p.prizeWonUsd,
        circuitPointsEarned: p.circuitPointsEarned,
      }
    }),
    playerStats: statRows.map((s) => {
      const pl = playerMap.get(s.playerId)
      const tm = s.teamId ? teamMap.get(s.teamId) : null
      return {
        playerId: s.playerId,
        playerIgn: pl?.ign ?? 'Player',
        playerSlug: pl?.slug ?? '',
        playerPhotoUrl: pl?.photoUrl ?? null,
        teamTag: tm?.tag ?? null,
        matchesPlayed: s.matchesPlayed,
        elims: s.elims,
        assists: s.assists,
        damage: s.damage,
        mvps: s.mvps,
        teamPlacement: s.teamPlacement,
      }
    }),
  }
}

export interface PublicContributorSummary {
  id: string
  handle: string
  displayName: string
  role: string
  roleLabel: string
  avatarUrl: string | null
  bannerUrl: string | null
  bio: string | null
  pronouns: string | null
  customStatus: string | null
  joinedAt: string | null
  socials: Record<string, string>
  country: string
  socialOrPortfolioUrl: string | null
  allGamesAccess: boolean
  games: { id: string; slug: string; name: string; shortName: string }[]
  totalEdits: number
  breakdown: {
    orgs: number
    players: number
    tournaments: number
    transfers: number
    codex: number
    articles: number
  }
  lastActiveAt: string | null
}

export interface PublicEntityCredit {
  handle: string
  displayName: string
  roleLabel: string
  editsCount: number
  lastEditedAt: string
}

function toContributorHandle(displayName: string, id: string): string {
  const base = displayName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return base || `contributor-${id.slice(0, 6)}`
}

function classifyAuditBucket(entityType: string): keyof PublicContributorSummary['breakdown'] | null {
  if (entityType === 'org' || entityType === 'team' || entityType === 'org_creator') return 'orgs'
  if (entityType === 'player' || entityType === 'player_tenure' || entityType === 'player_stats') return 'players'
  if (entityType === 'tournament' || entityType === 'match' || entityType === 'tournament_stage') return 'tournaments'
  if (entityType === 'transfer') return 'transfers'
  if (entityType === 'codex_entry' || entityType === 'codex_category') return 'codex'
  if (entityType === 'article' || entityType === 'page') return 'articles'
  return null
}

export async function getPublicContributorsList(): Promise<PublicContributorSummary[]> {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [adminRows, logAggRows, gameRows, appRows] = await Promise.all([
    db
      .select({
        id: adminUsers.id,
        email: adminUsers.email,
        displayName: adminUsers.displayName,
        role: adminUsers.role,
        avatarUrl: adminUsers.avatarUrl,
        bannerUrl: adminUsers.bannerUrl,
        bio: adminUsers.bio,
        pronouns: adminUsers.pronouns,
        customStatus: adminUsers.customStatus,
        socials: adminUsers.socials,
        assignedGameIds: adminUsers.assignedGameIds,
        allGamesAccess: adminUsers.allGamesAccess,
        isActive: adminUsers.isActive,
        createdAt: adminUsers.createdAt,
      })
      .from(adminUsers)
      .where(eq(adminUsers.isActive, true))
      .orderBy(asc(adminUsers.createdAt)),
    db
      .select({
        email: sql<string>`lower(${auditLogs.actorEmail})`,
        entityType: auditLogs.entityType,
        count: sql<number>`count(*)`,
        lastAt: sql<string>`max(${auditLogs.createdAt})`,
      })
      .from(auditLogs)
      .groupBy(sql`lower(${auditLogs.actorEmail})`, auditLogs.entityType),
    db
      .select({
        id: games.id,
        slug: games.slug,
        name: games.name,
        shortName: games.shortName,
      })
      .from(games)
      .where(eq(games.isActive, true)),
    db
      .select({
        provisionedAdminId: contributorApplications.provisionedAdminId,
        socialOrPortfolioUrl: contributorApplications.socialOrPortfolioUrl,
        country: contributorApplications.country,
      })
      .from(contributorApplications),
  ])

  const gameMap = new Map(gameRows.map((g) => [g.id, g]))
  const appByAdminId = new Map(
    appRows
      .filter((a) => Boolean(a.provisionedAdminId))
      .map((a) => [a.provisionedAdminId!, a])
  )

  const handleCounts = new Map<string, number>()
  const statsByEmail = new Map<
    string,
    {
      total: number
      lastActiveAt: string | null
      breakdown: PublicContributorSummary['breakdown']
    }
  >()

  for (const row of logAggRows) {
    const email = (row.email || '').toLowerCase()
    if (!email) continue
    const n = Number(row.count ?? 0)
    const current = statsByEmail.get(email) ?? {
      total: 0,
      lastActiveAt: null,
      breakdown: { orgs: 0, players: 0, tournaments: 0, transfers: 0, codex: 0, articles: 0 },
    }
    current.total += n
    if (row.lastAt && (!current.lastActiveAt || row.lastAt > current.lastActiveAt)) {
      current.lastActiveAt = row.lastAt
    }
    const bucket = classifyAuditBucket(row.entityType)
    if (bucket) current.breakdown[bucket] += n
    statsByEmail.set(email, current)
  }

  const summaries: PublicContributorSummary[] = adminRows.map((u) => {
    const rawHandle = toContributorHandle(u.displayName, u.id)
    const seen = handleCounts.get(rawHandle) ?? 0
    handleCounts.set(rawHandle, seen + 1)
    const handle = seen > 0 ? `${rawHandle}-${u.id.slice(0, 4)}` : rawHandle

    const stat = statsByEmail.get(u.email.toLowerCase())
    const appMeta = appByAdminId.get(u.id)
    const assignedGames = (u.assignedGameIds ?? [])
      .map((gid) => gameMap.get(gid))
      .filter((g): g is NonNullable<typeof g> => Boolean(g))

    return {
      id: u.id,
      handle,
      displayName: u.displayName,
      role: u.role,
      roleLabel: ROLE_DESCRIPTIONS[u.role as AdminRole]?.label ?? u.role,
      avatarUrl: u.avatarUrl ?? null,
      bannerUrl: u.bannerUrl ?? null,
      bio: u.bio ?? null,
      pronouns: u.pronouns ?? null,
      customStatus: u.customStatus ?? null,
      joinedAt: u.createdAt ? new Date(u.createdAt).toISOString() : null,
      socials: u.socials ?? {},
      country: appMeta?.country ?? 'India',
      socialOrPortfolioUrl: appMeta?.socialOrPortfolioUrl ?? null,
      allGamesAccess: Boolean(u.allGamesAccess || u.role === 'super_admin' || u.role === 'managing_editor' || u.role === 'stats_lead'),
      games: assignedGames,
      totalEdits: stat?.total ?? 0,
      breakdown: stat?.breakdown ?? {
        orgs: 0,
        players: 0,
        tournaments: 0,
        transfers: 0,
        codex: 0,
        articles: 0,
      },
      lastActiveAt: stat?.lastActiveAt ?? null,
    }
  })

  return summaries.sort((a, b) => b.totalEdits - a.totalEdits)
}

const PUBLIC_ACTIVITY_ENTITY_TYPES = new Set([
  'org',
  'team',
  'player',
  'org_creator',
  'creator',
  'tournament',
  'tournament_stage',
  'tournament_participants',
  'match',
  'transfer',
  'article',
  'codex_entry',
  'codex_category',
  'ranking_snapshot',
  'game',
  'tier',
  'live_stream',
  'earnings_ledger',
])

const SENSITIVE_ACTION_REGEX =
  /password|totp|2fa|login|logout|invite|api_key|ai_key|alert|permission|admin_user|review_queue|site_setting|audit|role|oauth|secret|token|session|security|ban|lock|suspend/i

const CONTRIBUTOR_PAGES_CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours
const contributorPagesCountCache = new Map<string, { count: number; expiresAt: number }>()

export async function getPublicContributorByHandle(handle: string) {
  if (!isDatabaseConfigured()) return null
  const all = await getPublicContributorsList()
  const match = all.find((c) => c.handle === handle.toLowerCase())
  if (!match) return null

  const db = getDb()
  const [adminRow] = await db
    .select({ email: adminUsers.email })
    .from(adminUsers)
    .where(eq(adminUsers.id, match.id))
    .limit(1)

  if (!adminRow) return null

  const rawLogs = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(eq(auditLogs.actorEmail, adminRow.email))
    .orderBy(desc(auditLogs.createdAt))
    .limit(80)

  const recentLogs = rawLogs.filter(
    (l) =>
      PUBLIC_ACTIVITY_ENTITY_TYPES.has((l.entityType || '').toLowerCase()) &&
      !SENSITIVE_ACTION_REGEX.test(l.action || '')
  )

  const orgIds = recentLogs
    .filter((l) => l.entityType === 'org' && l.entityId && isUuid(l.entityId))
    .map((l) => l.entityId!)
  const playerIds = recentLogs
    .filter((l) => l.entityType === 'player' && l.entityId && isUuid(l.entityId))
    .map((l) => l.entityId!)
  const tourneyIds = recentLogs
    .filter((l) => l.entityType === 'tournament' && l.entityId && isUuid(l.entityId))
    .map((l) => l.entityId!)

  const cachedPages = contributorPagesCountCache.get(adminRow.email.toLowerCase())
  const needsPagesQuery = !cachedPages || cachedPages.expiresAt <= Date.now()

  const [orgRows, playerRows, tourneyRows, gameRows, uniqueCountRows] = await Promise.all([
    orgIds.length > 0
      ? db.select({ id: orgs.id, name: orgs.name, slug: orgs.slug }).from(orgs).where(inArray(orgs.id, orgIds))
      : Promise.resolve([]),
    playerIds.length > 0
      ? db
        .select({ id: players.id, ign: players.ign, slug: players.slug, gameId: players.gameId })
        .from(players)
        .where(inArray(players.id, playerIds))
      : Promise.resolve([]),
    tourneyIds.length > 0
      ? db
        .select({ id: tournaments.id, name: tournaments.name, slug: tournaments.slug, gameId: tournaments.gameId })
        .from(tournaments)
        .where(inArray(tournaments.id, tourneyIds))
      : Promise.resolve([]),
    db.select({ id: games.id, slug: games.slug, shortName: games.shortName }).from(games),
    needsPagesQuery
      ? db
          .select({ n: sql<number>`count(distinct (${auditLogs.entityType} || ':' || coalesce(${auditLogs.entityId}, '')))` })
          .from(auditLogs)
          .where(
            and(
              eq(auditLogs.actorEmail, adminRow.email),
              inArray(auditLogs.entityType, Array.from(PUBLIC_ACTIVITY_ENTITY_TYPES))
            )
          )
      : Promise.resolve(null),
  ])

  let totalPagesCount = cachedPages?.count ?? 0
  if (uniqueCountRows) {
    totalPagesCount = Number(uniqueCountRows[0]?.n ?? 0)
    if (contributorPagesCountCache.size >= 200) {
      const oldest = contributorPagesCountCache.keys().next().value
      if (oldest) contributorPagesCountCache.delete(oldest)
    }
    contributorPagesCountCache.set(adminRow.email.toLowerCase(), {
      count: totalPagesCount,
      expiresAt: Date.now() + CONTRIBUTOR_PAGES_CACHE_TTL_MS,
    })
  }

  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const playerMap = new Map(playerRows.map((p) => [p.id, p]))
  const tourneyMap = new Map(tourneyRows.map((t) => [t.id, t]))
  const gameMap = new Map(gameRows.map((g) => [g.id, g]))

  const recentActivity = recentLogs.slice(0, 20).map((log) => {
    let label = log.entityType.replace(/_/g, ' ')
    let href: string | null = null
    if (log.entityType === 'org' && log.entityId) {
      const o = orgMap.get(log.entityId)
      if (o) {
        label = o.name
        href = `/orgs/${o.slug}`
      }
    } else if (log.entityType === 'player' && log.entityId) {
      const p = playerMap.get(log.entityId)
      const g = p ? gameMap.get(p.gameId) : null
      if (p && g) {
        label = `${p.ign} (${g.shortName})`
        href = `/${g.slug}/players/${p.slug}`
      }
    } else if (log.entityType === 'tournament' && log.entityId) {
      const t = tourneyMap.get(log.entityId)
      const g = t ? gameMap.get(t.gameId) : null
      if (t && g) {
        label = t.name
        href = `/${g.slug}/tournaments/${t.slug}`
      }
    }

    return {
      id: log.id,
      action: log.action.replace(/_/g, ' '),
      entityType: log.entityType,
      label,
      href,
      createdAt: new Date(log.createdAt).toISOString(),
    }
  })

  return {
    ...match,
    totalPagesCount,
    recentActivity,
  }
}

export async function getPublicEntityCredits(
  entityType: 'org' | 'player' | 'tournament' | 'codex_entry' | 'team' | 'org_creator' | 'creator',
  entityId: string
): Promise<PublicEntityCredit[]> {
  if (!isDatabaseConfigured() || !entityId) return []
  const db = getDb()
  const resolvedType = entityType === 'creator' ? 'org_creator' : entityType
  const [logs, contributors] = await Promise.all([
    db
      .select({
        actorEmail: auditLogs.actorEmail,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .where(and(eq(auditLogs.entityType, resolvedType), eq(auditLogs.entityId, entityId)))
      .orderBy(desc(auditLogs.createdAt))
      .limit(50),
    db
      .select({
        id: adminUsers.id,
        email: adminUsers.email,
        displayName: adminUsers.displayName,
        role: adminUsers.role,
      })
      .from(adminUsers)
      .where(eq(adminUsers.isActive, true)),
  ])

  const adminByEmail = new Map(contributors.map((c) => [c.email.toLowerCase(), c]))
  const grouped = new Map<string, PublicEntityCredit>()

  for (const l of logs) {
    const admin = adminByEmail.get(l.actorEmail.toLowerCase())
    if (!admin) continue
    const handle = toContributorHandle(admin.displayName, admin.id)
    const existing = grouped.get(admin.id)
    const iso = new Date(l.createdAt).toISOString()
    if (existing) {
      existing.editsCount += 1
    } else {
      grouped.set(admin.id, {
        handle,
        displayName: admin.displayName,
        roleLabel: ROLE_DESCRIPTIONS[admin.role as AdminRole]?.label ?? admin.role,
        editsCount: 1,
        lastEditedAt: iso,
      })
    }
  }

  // Fallback to created_by_email / updated_by_email when audit_logs has no rows for this org/player
  if (grouped.size === 0 && (resolvedType === 'org' || resolvedType === 'player')) {
    const fallbackEmails: string[] = []
    if (resolvedType === 'org') {
      const [oRow] = await db
        .select({
          createdByEmail: orgs.createdByEmail,
          updatedByEmail: orgs.updatedByEmail,
          createdAt: orgs.createdAt,
        })
        .from(orgs)
        .where(eq(orgs.id, entityId))
        .limit(1)
      if (oRow?.createdByEmail) fallbackEmails.push(oRow.createdByEmail)
      if (oRow?.updatedByEmail && oRow.updatedByEmail !== oRow.createdByEmail) {
        fallbackEmails.push(oRow.updatedByEmail)
      }
      for (const email of fallbackEmails) {
        const admin = adminByEmail.get(email.toLowerCase())
        if (!admin || grouped.has(admin.id)) continue
        grouped.set(admin.id, {
          handle: toContributorHandle(admin.displayName, admin.id),
          displayName: admin.displayName,
          roleLabel: ROLE_DESCRIPTIONS[admin.role as AdminRole]?.label ?? admin.role,
          editsCount: 1,
          lastEditedAt: oRow?.createdAt ? new Date(oRow.createdAt).toISOString() : new Date().toISOString(),
        })
      }
    } else if (resolvedType === 'player') {
      const [pRow] = await db
        .select({
          createdByEmail: players.createdByEmail,
          updatedByEmail: players.updatedByEmail,
          createdAt: players.createdAt,
        })
        .from(players)
        .where(eq(players.id, entityId))
        .limit(1)
      if (pRow?.createdByEmail) fallbackEmails.push(pRow.createdByEmail)
      if (pRow?.updatedByEmail && pRow.updatedByEmail !== pRow.createdByEmail) {
        fallbackEmails.push(pRow.updatedByEmail)
      }
      for (const email of fallbackEmails) {
        const admin = adminByEmail.get(email.toLowerCase())
        if (!admin || grouped.has(admin.id)) continue
        grouped.set(admin.id, {
          handle: toContributorHandle(admin.displayName, admin.id),
          displayName: admin.displayName,
          roleLabel: ROLE_DESCRIPTIONS[admin.role as AdminRole]?.label ?? admin.role,
          editsCount: 1,
          lastEditedAt: pRow?.createdAt ? new Date(pRow.createdAt).toISOString() : new Date().toISOString(),
        })
      }
    }
  }

  return Array.from(grouped.values()).slice(0, 5)
}

export async function getPlayerRankings(gameSlug = 'bgmi') {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(eq(games.slug, gameSlug))
    .limit(1)
  if (!game) return []

  const [snap] = await db
    .select({ id: rankingsSnapshots.id })
    .from(rankingsSnapshots)
    .where(
      and(
        eq(rankingsSnapshots.gameId, game.id),
        eq(rankingsSnapshots.boardType, 'players'),
        eq(rankingsSnapshots.isLatest, true)
      )
    )
    .orderBy(desc(rankingsSnapshots.publishedAt))
    .limit(1)
  if (!snap) return []

  const entryRows = await db
    .select()
    .from(rankingEntries)
    .where(and(eq(rankingEntries.snapshotId, snap.id), isNotNull(rankingEntries.playerId)))
    .orderBy(asc(rankingEntries.rank))
  const playerIds = Array.from(new Set(entryRows.map((e) => e.playerId!).filter(Boolean)))
  if (playerIds.length === 0) return []

  const playerRows = await queryInChunks(playerIds, (chunk) =>
    db
      .select({
        id: players.id,
        slug: players.slug,
        ign: players.ign,
      })
      .from(players)
      .where(and(inArray(players.id, chunk), isNull(players.archivedAt)))
  )
  const playerMap = new Map(playerRows.map((p) => [p.id, p]))
  return entryRows
    .filter((e) => e.playerId && playerMap.has(e.playerId))
    .map((e) => {
      const pl = playerMap.get(e.playerId!)!
      return {
        rank: e.rank,
        previousRank: e.previousRank,
        playerId: e.playerId!,
        playerSlug: pl.slug,
        playerIgn: pl.ign,
        points: e.points,
        eventsCount: e.eventsCount,
      }
    })
}

export async function getPublicCodexHighlights() {
  if (!isDatabaseConfigured()) {
    return {
      totalEntries: 0,
      totalCategories: 0,
      games: [] as Array<{
        id: string
        slug: string
        name: string
        shortName: string
        logoUrl: string | null
        accentColor: string
        platformType: 'mobile' | 'pc' | 'cross_platform'
        transitionAnimation: GameTransitionAnimation
        transitionVideoUrl: string | null
        transitionDurationMs: number
        entryCount: number
        categoryCount: number
        previewItems: Array<{ name: string; slug: string; imageUrl: string }>
      }>,
    }
  }
  const db = getDb()
  const [gameRows, catRows, entryRows] = await Promise.all([
    db
      .select()
      .from(games)
      .where(eq(games.isActive, true))
      .orderBy(asc(games.sortOrder), asc(games.name)),
    db
      .select({ id: gameCodexCategories.id, gameId: gameCodexCategories.gameId })
      .from(gameCodexCategories)
      .where(eq(gameCodexCategories.isActive, true)),
    db
      .select({
        id: gameCodexEntries.id,
        gameId: gameCodexEntries.gameId,
        name: gameCodexEntries.name,
        slug: gameCodexEntries.slug,
        imageUrl: gameCodexEntries.imageUrl,
      })
      .from(gameCodexEntries)
      .where(and(isNull(gameCodexEntries.archivedAt), eq(gameCodexEntries.isActive, true)))
      .orderBy(asc(gameCodexEntries.sortOrder), asc(gameCodexEntries.name)),
  ])

  const catCountMap = new Map<string, number>()
  for (const c of catRows) {
    catCountMap.set(c.gameId, (catCountMap.get(c.gameId) ?? 0) + 1)
  }
  const entryCountMap = new Map<string, number>()
  const previewMap = new Map<
    string,
    Array<{ name: string; slug: string; imageUrl: string }>
  >()
  for (const e of entryRows) {
    entryCountMap.set(e.gameId, (entryCountMap.get(e.gameId) ?? 0) + 1)
    if (e.imageUrl && e.imageUrl.trim()) {
      const list = previewMap.get(e.gameId) ?? []
      if (list.length < 4) {
        list.push({ name: e.name, slug: e.slug, imageUrl: e.imageUrl })
        previewMap.set(e.gameId, list)
      }
    }
  }

  return {
    totalEntries: entryRows.length,
    totalCategories: catRows.length,
    games: gameRows
      .map((g) => ({
        id: g.id,
        slug: g.slug,
        name: g.name,
        shortName: g.shortName,
        logoUrl: g.logoUrl,
        accentColor: g.accentColor,
        platformType: normalizeGamePlatform(g.platformType),
        transitionAnimation: (g.transitionAnimation || 'warp') as GameTransitionAnimation,
        transitionVideoUrl: g.transitionVideoUrl ?? null,
        transitionDurationMs: g.transitionDurationMs ?? 0,
        entryCount: entryCountMap.get(g.id) ?? 0,
        categoryCount: catCountMap.get(g.id) ?? 0,
        previewItems: previewMap.get(g.id) ?? [],
      }))
      .sort((a, b) => b.entryCount - a.entryCount || a.name.localeCompare(b.name)),
  }
}

export async function getPublicGameHubExtras(gameSlug: string) {
  if (!isDatabaseConfigured()) {
    return {
      game: null,
      orgs: [] as Array<{
        id: string
        slug: string
        name: string
        shortCode: string
        region: string
        logoUrl: string | null
        bannerUrl: string | null
        teamCount: number
        playerCount: number
        creatorCount: number
      }>,
      creators: [] as Array<{
        id: string
        slug: string
        name: string
        category: string
        nationality: string
        photoUrl: string | null
        orgName: string | null
        orgSlug: string | null
        orgShortCode: string | null
        primaryChannelUrl: string | null
      }>,
    }
  }

  const db = getDb()
  const [game] = await db
    .select()
    .from(games)
    .where(and(eq(games.slug, gameSlug), eq(games.isActive, true)))
    .limit(1)

  if (!game) {
    return { game: null, orgs: [], creators: [] }
  }

  const [gameTeams, gamePlayers, gameCreators, activeOrgs] = await Promise.all([
    db
      .select({ id: teams.id, orgId: teams.orgId })
      .from(teams)
      .where(and(eq(teams.gameId, game.id), isNull(teams.archivedAt))),
    db
      .select({ id: players.id, currentOrgId: players.currentOrgId })
      .from(players)
      .where(and(eq(players.gameId, game.id), isNull(players.archivedAt))),
    db
      .select()
      .from(orgCreators)
      .where(and(eq(orgCreators.primaryGameId, game.id), isNull(orgCreators.archivedAt)))
      .orderBy(asc(orgCreators.name)),
    db
      .select({
        id: orgs.id,
        slug: orgs.slug,
        name: orgs.name,
        shortCode: orgs.shortCode,
        region: orgs.region,
        country: orgs.country,
        logoUrl: orgs.logoUrl,
        bannerUrl: orgs.bannerUrl,
        isVerified: orgs.isVerified,
        status: orgs.status,
      })
      .from(orgs)
      .where(isNull(orgs.archivedAt))
      .orderBy(asc(orgs.name)),
  ])

  const orgMap = new Map(activeOrgs.map((o) => [o.id, o]))
  const orgCounts = new Map<string, { teams: number; players: number; creators: number }>()

  const bump = (orgId: string | null | undefined, key: 'teams' | 'players' | 'creators') => {
    if (!orgId || !orgMap.has(orgId)) return
    const cur = orgCounts.get(orgId) ?? { teams: 0, players: 0, creators: 0 }
    cur[key] += 1
    orgCounts.set(orgId, cur)
  }

  for (const t of gameTeams) bump(t.orgId, 'teams')
  for (const p of gamePlayers) bump(p.currentOrgId, 'players')
  for (const c of gameCreators) bump(c.orgId, 'creators')

  const matchedOrgs = Array.from(orgCounts.entries())
    .map(([orgId, counts]) => {
      const o = orgMap.get(orgId)!
      return {
        id: o.id,
        slug: o.slug,
        name: o.name,
        shortCode: o.shortCode,
        region: o.region,
        logoUrl: o.logoUrl ?? null,
        bannerUrl: o.bannerUrl ?? null,
        teamCount: counts.teams,
        playerCount: counts.players,
        creatorCount: counts.creators,
      }
    })
    .sort(
      (a, b) =>
        b.teamCount + b.playerCount + b.creatorCount - (a.teamCount + a.playerCount + a.creatorCount) ||
        a.name.localeCompare(b.name)
    )

  const mappedCreators = gameCreators.map((c) => {
    const o = c.orgId ? orgMap.get(c.orgId) : null
    const socialVals = Object.values(c.socials ?? {}).filter(
      (v): v is string => typeof v === 'string' && v.trim().length > 0
    )
    return {
      id: c.id,
      slug: c.slug,
      name: c.name,
      category: c.category,
      nationality: c.nationality,
      photoUrl: c.photoUrl ?? null,
      orgName: o?.name ?? null,
      orgSlug: o?.slug ?? null,
      orgShortCode: o?.shortCode ?? null,
      primaryChannelUrl: socialVals[0] ?? null,
    }
  })

  return {
    game: {
      id: game.id,
      slug: game.slug,
      name: game.name,
      shortName: game.shortName,
      description: game.description ?? null,
      engineType: normalizeGameEngine(game.engineType),
      platformType: normalizeGamePlatform(game.platformType),
      regionFocus: game.regionFocus as 'IN' | 'GLOBAL' | 'BOTH',
      accentColor: game.accentColor,
      logoUrl: game.logoUrl ?? null,
      bannerUrl: game.bannerUrl ?? null,
      galleryUrls: game.galleryUrls ?? [],
      transitionAnimation: (game.transitionAnimation || 'warp') as GameTransitionAnimation,
      transitionVideoUrl: game.transitionVideoUrl ?? null,
      transitionDurationMs: game.transitionDurationMs ?? 0,
      videoUrls: game.videoUrls ?? [],
      rolesSchema: game.rolesSchema ?? [],
      mapPool: game.mapPool ?? [],
      sortOrder: game.sortOrder,
      isActive: game.isActive,
    },
    orgs: matchedOrgs,
    creators: mappedCreators,
  }
}

export interface OrgEarningsRow {
  orgId: string
  slug: string
  name: string
  shortCode: string
  logoUrl: string | null
  totalUsd: number
  totalInr: number
  estimatedTotalUsd: number
  eventsCount: number
  source: 'ledger' | 'participants' | 'teams'
}

/**
 * Computes top organizations by estimated total tournament earnings.
 * Combines real prize payouts from `tournament_participants` + `earnings_ledger`,
 * falling back to `teams.total_earnings_*` for orgs without per-event payouts yet.
 */
export async function getTopOrgsByEarnings(limit = 6): Promise<OrgEarningsRow[]> {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const INR_PER_USD = 84

  const [allOrgs, allTeams, participantRows, ledgerRows] = await Promise.all([
    db
      .select({
        id: orgs.id,
        slug: orgs.slug,
        name: orgs.name,
        shortCode: orgs.shortCode,
        logoUrl: orgs.logoUrl,
      })
      .from(orgs)
      .where(isNull(orgs.archivedAt)),
    db
      .select({
        id: teams.id,
        orgId: teams.orgId,
        totalEarningsUsd: teams.totalEarningsUsd,
        totalEarningsInr: teams.totalEarningsInr,
      })
      .from(teams)
      .where(isNull(teams.archivedAt)),
    db
      .select({
        orgId: tournamentParticipants.orgId,
        teamId: tournamentParticipants.teamId,
        tournamentId: tournamentParticipants.tournamentId,
        prizeWonUsd: tournamentParticipants.prizeWonUsd,
        prizeWonInr: tournamentParticipants.prizeWonInr,
      })
      .from(tournamentParticipants),
    db
      .select({
        orgId: earningsLedger.orgId,
        teamId: earningsLedger.teamId,
        tournamentId: earningsLedger.tournamentId,
        amountUsd: earningsLedger.amountUsd,
        amountInr: earningsLedger.amountInr,
      })
      .from(earningsLedger)
      .catch(() => []),
  ])

  const teamToOrg = new Map<string, string>()
  const teamFallback = new Map<string, { usd: number; inr: number }>()
  for (const t of allTeams) {
    if (t.orgId) {
      teamToOrg.set(t.id, t.orgId)
      const prev = teamFallback.get(t.orgId) ?? { usd: 0, inr: 0 }
      teamFallback.set(t.orgId, {
        usd: prev.usd + (t.totalEarningsUsd ?? 0),
        inr: prev.inr + (t.totalEarningsInr ?? 0),
      })
    }
  }

  const orgMeta = new Map(allOrgs.map((o) => [o.id, o]))
  const agg = new Map<
    string,
    { usd: number; inr: number; events: Set<string>; source: 'ledger' | 'participants' | 'teams' }
  >()

  for (const p of participantRows) {
    const resolvedOrgId = p.orgId || teamToOrg.get(p.teamId)
    if (!resolvedOrgId || !orgMeta.has(resolvedOrgId)) continue
    const usd = p.prizeWonUsd ?? 0
    const inr = p.prizeWonInr ?? 0
    if (usd <= 0 && inr <= 0) continue
    const cur = agg.get(resolvedOrgId) ?? {
      usd: 0,
      inr: 0,
      events: new Set<string>(),
      source: 'participants' as const,
    }
    cur.usd += usd
    cur.inr += inr
    cur.events.add(p.tournamentId)
    agg.set(resolvedOrgId, cur)
  }

  for (const l of ledgerRows) {
    const resolvedOrgId = l.orgId || (l.teamId ? teamToOrg.get(l.teamId) : undefined)
    if (!resolvedOrgId || !orgMeta.has(resolvedOrgId)) continue
    const usd = l.amountUsd ?? 0
    const inr = l.amountInr ?? 0
    if (usd <= 0 && inr <= 0) continue
    const cur = agg.get(resolvedOrgId) ?? {
      usd: 0,
      inr: 0,
      events: new Set<string>(),
      source: 'ledger' as const,
    }
    cur.usd += usd
    cur.inr += inr
    cur.events.add(l.tournamentId)
    cur.source = 'ledger'
    agg.set(resolvedOrgId, cur)
  }

  // Fallback to cached team totals for orgs without per-tournament payout rows yet
  for (const [orgId, totals] of teamFallback.entries()) {
    if (agg.has(orgId) || !orgMeta.has(orgId)) continue
    if (totals.usd <= 0 && totals.inr <= 0) continue
    agg.set(orgId, {
      usd: totals.usd,
      inr: totals.inr,
      events: new Set<string>(),
      source: 'teams',
    })
  }

  const rows: OrgEarningsRow[] = []
  for (const [orgId, data] of agg.entries()) {
    const o = orgMeta.get(orgId)!
    const estimatedTotalUsd = data.usd + Math.round(data.inr / INR_PER_USD)
    if (estimatedTotalUsd <= 0) continue
    rows.push({
      orgId,
      slug: o.slug,
      name: o.name,
      shortCode: o.shortCode,
      logoUrl: o.logoUrl ?? null,
      totalUsd: data.usd,
      totalInr: data.inr,
      estimatedTotalUsd,
      eventsCount: data.events.size,
      source: data.source,
    })
  }

  return rows
    .sort((a, b) => b.estimatedTotalUsd - a.estimatedTotalUsd)
    .slice(0, limit)
}

export async function getLiveMatchesGlobal(limit = 6) {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const rows = await db
    .select({
      id: matches.id,
      tournamentId: matches.tournamentId,
      title: matches.title,
      status: matches.status,
      teamAScore: matches.teamAScore,
      teamBScore: matches.teamBScore,
      teamAId: matches.teamAId,
      teamBId: matches.teamBId,
      scheduledAt: matches.scheduledAt,
      seriesDetails: matches.seriesDetails,
      tournamentName: tournaments.name,
      tournamentSlug: tournaments.slug,
      gameId: tournaments.gameId,
    })
    .from(matches)
    .innerJoin(tournaments, eq(matches.tournamentId, tournaments.id))
    .where(and(eq(matches.status, 'live'), isNull(tournaments.archivedAt)))
    .orderBy(desc(matches.scheduledAt))
    .limit(limit)

  if (rows.length === 0) return []

  const allTeamIds = Array.from(
    new Set(rows.flatMap((r) => [r.teamAId, r.teamBId]).filter((id): id is string => Boolean(id)))
  )
  const allGameIds = Array.from(new Set(rows.map((r) => r.gameId)))

  const [teamRows, gameRows] = await Promise.all([
    allTeamIds.length
      ? db
        .select({ id: teams.id, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl })
        .from(teams)
        .where(inArray(teams.id, allTeamIds))
      : Promise.resolve([]),
    allGameIds.length
      ? db
        .select({ id: games.id, slug: games.slug, name: games.name, logoUrl: games.logoUrl })
        .from(games)
        .where(inArray(games.id, allGameIds))
      : Promise.resolve([]),
  ])

  const teamMap = new Map(teamRows.map((t) => [t.id, t]))
  const gameMap = new Map(gameRows.map((g) => [g.id, g]))

  return rows.map((r) => {
    const a = r.teamAId ? teamMap.get(r.teamAId) : undefined
    const b = r.teamBId ? teamMap.get(r.teamBId) : undefined
    const g = gameMap.get(r.gameId)
    return {
      id: r.id,
      title: r.title,
      status: r.status,
      gameSlug: g?.slug ?? '',
      gameLogoUrl: g?.logoUrl ?? null,
      eventName: r.tournamentName,
      tournamentSlug: r.tournamentSlug,
      teamAName: a?.name ?? null,
      teamATag: a?.tag ?? null,
      teamALogoUrl: a?.logoUrl ?? null,
      teamBName: b?.name ?? null,
      teamBTag: b?.tag ?? null,
      teamBLogoUrl: b?.logoUrl ?? null,
      teamAScore: r.teamAScore ?? 0,
      teamBScore: r.teamBScore ?? 0,
      bestOf: r.seriesDetails?.bestOf ?? null,
    }
  })
}

export interface TeamTournamentHistoryItem {
  id: string
  tournamentId: string
  tournamentName: string
  tournamentShortName: string
  tournamentSlug: string
  tournamentLogoUrl: string | null
  tournamentTier: string
  tournamentStatus: string
  startsAt: string | null
  endsAt: string | null
  finalPlacement: number | null
  prizeUsd: number
  prizeInr: number
  seedType: string | null
}

export interface TeamAchievementItem {
  id: string
  title: string
  category: string
  year: string | null
  holderName: string
  source: 'tournament' | 'player'
  tournamentName: string | null
  tournamentSlug: string | null
  tournamentLogoUrl: string | null
  placement: number | null
  prizeUsd: number
  prizeInr: number
}

export async function getPublicTeamHistoryAndAchievements(teamId: string): Promise<{
  tournamentHistory: TeamTournamentHistoryItem[]
  achievements: TeamAchievementItem[]
  earnings: {
    totalUsd: number
    totalInr: number
    estimatedTotalUsd: number
    eventsCount: number
  }
}> {
  const empty = {
    tournamentHistory: [],
    achievements: [],
    earnings: { totalUsd: 0, totalInr: 0, estimatedTotalUsd: 0, eventsCount: 0 },
  }
  if (!isDatabaseConfigured() || !teamId) return empty

  const db = getDb()
  const [teamRow] = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1)
  if (!teamRow) return empty

  const [participantRows, ledgerRows, rosterPlayers] = await Promise.all([
    db
      .select()
      .from(tournamentParticipants)
      .where(eq(tournamentParticipants.teamId, teamId)),
    db
      .select()
      .from(earningsLedger)
      .where(eq(earningsLedger.teamId, teamId)),
    db
      .select({
        id: players.id,
        ign: players.ign,
        achievements: players.achievements,
      })
      .from(players)
      .where(and(eq(players.currentTeamId, teamId), isNull(players.archivedAt))),
  ])

  const tourneyIds = Array.from(
    new Set(participantRows.map((p) => p.tournamentId).filter(Boolean))
  )
  const tourneyRows = await queryInChunks(tourneyIds, (chunk) =>
    db.select().from(tournaments).where(inArray(tournaments.id, chunk))
  )
  const tourneyMap = new Map(tourneyRows.map((t) => [t.id, t]))

  let totalUsd = 0
  let totalInr = 0
  const earningEventIds = new Set<string>()
  const tournamentHistory: TeamTournamentHistoryItem[] = []
  const achievements: TeamAchievementItem[] = []

  for (const p of participantRows) {
    const tMeta = tourneyMap.get(p.tournamentId)
    if (!tMeta) continue
    const usd = p.prizeWonUsd ?? 0
    const inr = p.prizeWonInr ?? 0
    if (usd > 0 || inr > 0) {
      totalUsd += usd
      totalInr += inr
      earningEventIds.add(p.tournamentId)
    }

    tournamentHistory.push({
      id: p.id,
      tournamentId: tMeta.id,
      tournamentName: tMeta.name,
      tournamentShortName: tMeta.shortName || tMeta.name,
      tournamentSlug: tMeta.slug,
      tournamentLogoUrl: tMeta.logoUrl ?? null,
      tournamentTier: tMeta.tier || 'A-Tier',
      tournamentStatus: tMeta.status,
      startsAt: tMeta.startsAt ? tMeta.startsAt.toISOString() : null,
      endsAt: tMeta.endsAt ? tMeta.endsAt.toISOString() : null,
      finalPlacement: p.finalPlacement ?? null,
      prizeUsd: usd,
      prizeInr: inr,
      seedType: p.seedType ?? null,
    })

    if (p.finalPlacement && p.finalPlacement <= 4) {
      const label =
        p.finalPlacement === 1
          ? 'Champion'
          : p.finalPlacement === 2
            ? 'Runner-up'
            : p.finalPlacement === 3
              ? '3rd Place'
              : 'Top 4'
      achievements.push({
        id: `tp-${p.id}`,
        title: `${label} · ${tMeta.name}`,
        category:
          p.finalPlacement === 1
            ? 'champion'
            : p.finalPlacement === 2
              ? 'runner_up'
              : 'podium',
        year: tMeta.startsAt ? String(new Date(tMeta.startsAt).getUTCFullYear()) : null,
        holderName: teamRow.name,
        source: 'tournament',
        tournamentName: tMeta.name,
        tournamentSlug: tMeta.slug,
        tournamentLogoUrl: tMeta.logoUrl ?? null,
        placement: p.finalPlacement,
        prizeUsd: usd,
        prizeInr: inr,
      })
    }
  }

  for (const l of ledgerRows) {
    const usd = l.amountUsd ?? 0
    const inr = l.amountInr ?? 0
    if (usd > 0 || inr > 0) {
      totalUsd += usd
      totalInr += inr
      earningEventIds.add(l.tournamentId)
    }
  }

  if (totalUsd === 0 && totalInr === 0) {
    totalUsd = teamRow.totalEarningsUsd ?? 0
    totalInr = teamRow.totalEarningsInr ?? 0
  }

  for (const pl of rosterPlayers) {
    const list = Array.isArray(pl.achievements) ? pl.achievements : []
    for (let i = 0; i < list.length; i++) {
      const a = list[i]
      if (!a || !a.title) continue
      achievements.push({
        id: `pa-${pl.id}-${i}`,
        title: a.title,
        category: a.category ?? 'award',
        year: a.year ?? null,
        holderName: pl.ign,
        source: 'player',
        tournamentName: a.tournamentName ?? a.title,
        tournamentSlug: null,
        tournamentLogoUrl: null,
        placement:
          a.category === 'champion' ? 1 : a.category === 'runner_up' ? 2 : null,
        prizeUsd: 0,
        prizeInr: 0,
      })
    }
  }

  tournamentHistory.sort((a, b) => {
    const tA = a.startsAt ? Date.parse(a.startsAt) : 0
    const tB = b.startsAt ? Date.parse(b.startsAt) : 0
    if (tB !== tA) return tB - tA
    const pA = a.finalPlacement && a.finalPlacement > 0 ? a.finalPlacement : 999
    const pB = b.finalPlacement && b.finalPlacement > 0 ? b.finalPlacement : 999
    return pA - pB
  })

  achievements.sort((a, b) => {
    const yDiff = (Number(b.year) || 0) - (Number(a.year) || 0)
    if (yDiff !== 0) return yDiff
    const pA = a.placement && a.placement > 0 ? a.placement : 999
    const pB = b.placement && b.placement > 0 ? b.placement : 999
    if (pA !== pB) return pA - pB
    return (b.prizeUsd || 0) - (a.prizeUsd || 0)
  })

  return {
    tournamentHistory,
    achievements: achievements.slice(0, 24),
    earnings: {
      totalUsd,
      totalInr,
      estimatedTotalUsd: totalUsd + Math.round(totalInr / 84),
      eventsCount: earningEventIds.size,
    },
  }
}
