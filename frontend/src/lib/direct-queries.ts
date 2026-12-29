import { and, asc, desc, eq, inArray, isNull, or } from 'drizzle-orm'
import {
  ciLike,
  getDb,
  isDatabaseConfigured,
  games,
  players,
  teams,
  orgs,
  tournaments,
  articles,
} from '@esportstalks/backend'

export async function getPublicPlayerSummaryBySlug(
  slug: string,
  gameSlug?: string
) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  let gameIdFilter: string | undefined
  if (gameSlug) {
    const [g] = await db
      .select({ id: games.id })
      .from(games)
      .where(eq(games.slug, gameSlug))
      .limit(1)
    if (!g) return null
    gameIdFilter = g.id
  }

  const [player] = await db
    .select({
      id: players.id,
      slug: players.slug,
      gameId: players.gameId,
    })
    .from(players)
    .where(
      gameIdFilter
        ? and(
            eq(players.slug, slug),
            eq(players.gameId, gameIdFilter),
            isNull(players.archivedAt)
          )
        : and(eq(players.slug, slug), isNull(players.archivedAt))
    )
    .limit(1)
  if (!player) return null

  const [game] = await db
    .select({ slug: games.slug })
    .from(games)
    .where(eq(games.id, player.gameId))
    .limit(1)
  return {
    id: player.id,
    slug: player.slug,
    gameSlug: game?.slug ?? 'bgmi',
  }
}

export async function getPublicTeamBySlug(slug: string, gameSlug?: string) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  let gameIdFilter: string | undefined
  if (gameSlug) {
    const [g] = await db
      .select({ id: games.id })
      .from(games)
      .where(eq(games.slug, gameSlug))
      .limit(1)
    if (!g) return null
    gameIdFilter = g.id
  }

  const [t] = await db
    .select({
      id: teams.id,
      gameId: teams.gameId,
      orgId: teams.orgId,
      slug: teams.slug,
      name: teams.name,
      tag: teams.tag,
      region: teams.region,
      logoUrl: teams.logoUrl,
      status: teams.status,
      powerRating: teams.powerRating,
      totalEarningsInr: teams.totalEarningsInr,
      bio: teams.bio,
    })
    .from(teams)
    .where(
      gameIdFilter
        ? and(
            eq(teams.slug, slug),
            eq(teams.gameId, gameIdFilter),
            isNull(teams.archivedAt)
          )
        : and(eq(teams.slug, slug), isNull(teams.archivedAt))
    )
    .limit(1)
  if (!t) return null

  const [gRows, orgRows] = await Promise.all([
    db
      .select({ slug: games.slug })
      .from(games)
      .where(eq(games.id, t.gameId))
      .limit(1),
    t.orgId
      ? db
          .select({ slug: orgs.slug, name: orgs.name, logoUrl: orgs.logoUrl })
          .from(orgs)
          .where(eq(orgs.id, t.orgId))
          .limit(1)
      : db
          .select({ slug: orgs.slug, name: orgs.name, logoUrl: orgs.logoUrl })
          .from(orgs)
          .where(or(eq(orgs.slug, t.slug), ciLike(orgs.name, t.name)))
          .limit(1),
  ])

  const org = orgRows[0] ?? null
  return {
    ...t,
    gameSlug: gRows[0]?.slug ?? 'bgmi',
    parentOrg: org,
    logoUrl: t.logoUrl || org?.logoUrl || null,
  }
}

export async function getPublicTournamentSummaryBySlug(
  slug: string,
  gameSlug?: string
) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  let gameIdFilter: string | undefined
  if (gameSlug) {
    const [g] = await db
      .select({ id: games.id })
      .from(games)
      .where(eq(games.slug, gameSlug))
      .limit(1)
    if (!g) return null
    gameIdFilter = g.id
  }

  const [tr] = await db
    .select({
      id: tournaments.id,
      slug: tournaments.slug,
      gameId: tournaments.gameId,
    })
    .from(tournaments)
    .where(
      gameIdFilter
        ? and(
            eq(tournaments.slug, slug),
            eq(tournaments.gameId, gameIdFilter),
            isNull(tournaments.archivedAt)
          )
        : and(eq(tournaments.slug, slug), isNull(tournaments.archivedAt))
    )
    .limit(1)
  if (!tr) return null

  const [g] = await db
    .select({ slug: games.slug })
    .from(games)
    .where(eq(games.id, tr.gameId))
    .limit(1)
  return {
    id: tr.id,
    slug: tr.slug,
    gameSlug: g?.slug ?? 'bgmi',
  }
}

export async function searchPublicEntities(rawQuery: string, gameSlug?: string) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  const q = rawQuery.trim()
  const pattern = `%${q}%`
  let gameIdFilter: string | undefined
  if (gameSlug?.trim()) {
    const [matchedGame] = await db
      .select({ id: games.id })
      .from(games)
      .where(eq(games.slug, gameSlug.trim().toLowerCase()))
      .limit(1)
    gameIdFilter = matchedGame?.id
  }

  const [gRows, pRows, tRows, oRows, trRows, aRows, allGames] =
    await Promise.all([
      db
        .select({
          id: games.id,
          slug: games.slug,
          name: games.name,
          shortName: games.shortName,
        })
        .from(games)
        .where(
          q
            ? and(
                eq(games.isActive, true),
                or(
                  ciLike(games.name, pattern),
                  ciLike(games.shortName, pattern),
                  ciLike(games.slug, pattern)
                )
              )
            : eq(games.isActive, true)
        )
        .orderBy(asc(games.sortOrder))
        .limit(5),
      db
        .select({
          id: players.id,
          ign: players.ign,
          realName: players.realName,
          slug: players.slug,
          role: players.role,
          photoUrl: players.photoUrl,
          gameId: players.gameId,
          currentTeamId: players.currentTeamId,
        })
        .from(players)
        .where(
          and(
            isNull(players.archivedAt),
            ...(gameIdFilter ? [eq(players.gameId, gameIdFilter)] : []),
            ...(q
              ? [or(ciLike(players.ign, pattern), ciLike(players.realName, pattern))]
              : [])
          )
        )
        .orderBy(desc(players.totalElims))
        .limit(8),
      db
        .select({
          id: teams.id,
          name: teams.name,
          tag: teams.tag,
          slug: teams.slug,
          gameId: teams.gameId,
        })
        .from(teams)
        .where(
          q
            ? and(
                isNull(teams.archivedAt),
                or(ciLike(teams.name, pattern), ciLike(teams.tag, pattern))
              )
            : isNull(teams.archivedAt)
        )
        .orderBy(desc(teams.powerRating))
        .limit(5),
      db
        .select({
          id: orgs.id,
          name: orgs.name,
          shortCode: orgs.shortCode,
          country: orgs.country,
          slug: orgs.slug,
        })
        .from(orgs)
        .where(
          q
            ? and(
                isNull(orgs.archivedAt),
                or(ciLike(orgs.name, pattern), ciLike(orgs.shortCode, pattern))
              )
            : isNull(orgs.archivedAt)
        )
        .orderBy(asc(orgs.name))
        .limit(5),
      db
        .select({
          id: tournaments.id,
          name: tournaments.name,
          tier: tournaments.tier,
          slug: tournaments.slug,
          gameId: tournaments.gameId,
        })
        .from(tournaments)
        .where(
          q
            ? and(
                isNull(tournaments.archivedAt),
                or(
                  ciLike(tournaments.name, pattern),
                  ciLike(tournaments.shortName, pattern)
                )
              )
            : isNull(tournaments.archivedAt)
        )
        .orderBy(desc(tournaments.startsAt))
        .limit(5),
      db
        .select({
          id: articles.id,
          title: articles.title,
          category: articles.category,
          slug: articles.slug,
        })
        .from(articles)
        .where(
          q
            ? and(
                eq(articles.status, 'published'),
                or(
                  ciLike(articles.title, pattern),
                  ciLike(articles.category, pattern)
                )
              )
            : eq(articles.status, 'published')
        )
        .orderBy(desc(articles.publishedAt))
        .limit(5),
      db.select({ id: games.id, slug: games.slug }).from(games),
    ])

  const gameSlugMap = new Map(allGames.map((g) => [g.id, g.slug]))

  const pTeamIds = Array.from(
    new Set(
      pRows
        .map((p) => p.currentTeamId)
        .filter((id): id is string => Boolean(id))
    )
  )
  const pTeamRows =
    pTeamIds.length > 0
      ? await db
          .select({ id: teams.id, name: teams.name })
          .from(teams)
          .where(inArray(teams.id, pTeamIds))
      : []
  const pTeamMap = new Map(pTeamRows.map((t) => [t.id, t.name]))

  return {
    games: gRows,
    players: pRows.map((p) => ({
      id: p.id,
      ign: p.ign,
      realName: p.realName,
      slug: p.slug,
      role: p.role,
      photoUrl: p.photoUrl,
      teamName: p.currentTeamId ? (pTeamMap.get(p.currentTeamId) ?? null) : null,
      gameSlug: gameSlugMap.get(p.gameId) ?? 'bgmi',
    })),
    teams: tRows.map((t) => ({
      id: t.id,
      name: t.name,
      tag: t.tag,
      slug: t.slug,
      gameSlug: gameSlugMap.get(t.gameId) ?? 'bgmi',
    })),
    orgs: oRows,
    tournaments: trRows.map((tr) => ({
      id: tr.id,
      name: tr.name,
      tier: tr.tier,
      slug: tr.slug,
      gameSlug: gameSlugMap.get(tr.gameId) ?? 'bgmi',
    })),
    articles: aRows,
  }
}
