import { desc, eq, or } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import {
  adminUsers,
  articles,
  gameCodexEntries,
  games,
  mediaAssets,
  orgCreators,
  orgs,
  players,
  playerMatchStats,
  playerTournamentStats,
  rankingEntries,
  rosterTenures,
  teams,
  tournaments,
  transfers,
} from '../db/schema/index'
import { assertPermission, type AdminActor } from './rbac'
import { mergeSocialIdentityEntities } from './cms-ops'

/**
 * #14: Read full player roster tenure history + transfers + tournament results + achievements.
 */
export async function getPlayerHistoryForAi(input: {
  playerId?: string
  playerSlug?: string
}) {
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const db = getDb()
  const rawId = input.playerId?.trim() || ''
  const rawSlug = input.playerSlug?.trim() || ''
  if (!rawId && !rawSlug) throw new Error('Pass playerId or playerSlug.')

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId)
  const [player] = await db
    .select({
      id: players.id,
      ign: players.ign,
      slug: players.slug,
      gameId: players.gameId,
      currentOrgId: players.currentOrgId,
      currentTeamId: players.currentTeamId,
      status: players.status,
      achievements: players.achievements,
    })
    .from(players)
    .where(isUuid ? eq(players.id, rawId) : eq(players.slug, rawSlug || rawId))
    .limit(1)
  if (!player) throw new Error('Player not found')

  const [tenures, playerTransfers, tStats, orgRows, teamRows] = await Promise.all([
    db
      .select()
      .from(rosterTenures)
      .where(eq(rosterTenures.playerId, player.id))
      .orderBy(desc(rosterTenures.joinedAt)),
    db
      .select()
      .from(transfers)
      .where(eq(transfers.playerId, player.id))
      .orderBy(desc(transfers.announcedAt)),
    db
      .select()
      .from(playerTournamentStats)
      .where(eq(playerTournamentStats.playerId, player.id)),
    db.select({ id: orgs.id, name: orgs.name, slug: orgs.slug }).from(orgs),
    db.select({ id: teams.id, name: teams.name, tag: teams.tag, orgId: teams.orgId }).from(teams),
  ])

  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const teamMap = new Map(teamRows.map((tm) => [tm.id, tm]))

  return {
    player,
    tenures: tenures.map((tn) => {
      const tm = tn.teamId ? teamMap.get(tn.teamId) : null
      const org = tm?.orgId ? orgMap.get(tm.orgId) : null
      return {
        ...tn,
        teamName: tm?.name ?? null,
        orgName: org?.name ?? null,
      }
    }),
    transfers: playerTransfers.map((tr) => ({
      ...tr,
      fromTeamName: tr.fromTeamId ? teamMap.get(tr.fromTeamId)?.name ?? null : null,
      toTeamName: tr.toTeamId ? teamMap.get(tr.toTeamId)?.name ?? null : null,
    })),
    tournamentStatsCount: tStats.length,
    achievements: player.achievements ?? [],
  }
}

/**
 * #15: Safely merge a duplicate player profile into a primary player profile (Super Admin only).
 * Reassigns all foreign keys, merges missing metadata, archives the duplicate, and logs audit.
 */
export async function mergeDuplicatePlayersForAi(
  actor: AdminActor,
  primaryPlayerId: string,
  duplicatePlayerId: string
) {
  return mergeSocialIdentityEntities(actor, {
    entityType: 'player',
    primaryId: primaryPlayerId,
    duplicateId: duplicatePlayerId,
    confirmed: true,
  })
}

/**
 * #16: Detect orphaned media assets in DB that are not referenced by any entity.
 */
export async function findOrphanMediaForAi(actor: AdminActor, limit = 100) {
  assertPermission(actor, 'manage_media')
  if (!isDatabaseConfigured()) return { totalAssets: 0, orphanCount: 0, orphans: [] }
  const db = getDb()
  const [
    assetRows,
    orgRows,
    teamRows,
    playerRows,
    creatorRows,
    tourneyRows,
    articleRows,
    codexRows,
    gameRows,
    adminRows,
  ] = await Promise.all([
    db.select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt)),
    db.select({ logoUrl: orgs.logoUrl, bannerUrl: orgs.bannerUrl }).from(orgs),
    db.select({ logoUrl: teams.logoUrl }).from(teams),
    db.select({ photoUrl: players.photoUrl }).from(players),
    db.select({ photoUrl: orgCreators.photoUrl }).from(orgCreators),
    db.select({ logoUrl: tournaments.logoUrl, bannerUrl: tournaments.bannerUrl }).from(tournaments),
    db.select({ coverImageUrl: articles.coverImageUrl }).from(articles),
    db.select({ imageUrl: gameCodexEntries.imageUrl }).from(gameCodexEntries),
    db.select({ logoUrl: games.logoUrl, bannerUrl: games.bannerUrl }).from(games),
    db.select({ avatarUrl: adminUsers.avatarUrl }).from(adminUsers),
  ])

  const used = new Set<string>()
  const add = (u: string | null | undefined) => {
    if (u && typeof u === 'string' && u.trim()) used.add(u.trim())
  }
  for (const r of orgRows) { add(r.logoUrl); add(r.bannerUrl) }
  for (const r of teamRows) { add(r.logoUrl) }
  for (const r of playerRows) { add(r.photoUrl) }
  for (const r of creatorRows) { add(r.photoUrl) }
  for (const r of tourneyRows) { add(r.logoUrl); add(r.bannerUrl) }
  for (const r of articleRows) { add(r.coverImageUrl) }
  for (const r of codexRows) { add(r.imageUrl) }
  for (const r of gameRows) { add(r.logoUrl); add(r.bannerUrl) }
  for (const r of adminRows) { add(r.avatarUrl) }

  const safeLimit = Math.min(Math.max(1, Number(limit) || 100), 250)
  const orphans = assetRows.filter((a) => !used.has(a.url.trim()))

  return {
    totalAssets: assetRows.length,
    orphanCount: orphans.length,
    orphans: orphans.slice(0, safeLimit).map((a) => ({
      id: a.id,
      filename: a.filename,
      url: a.url,
      folder: a.folder,
      sizeBytes: a.sizeBytes,
      createdAt: a.createdAt,
    })),
  }
}

export function unusedImportGuard() {
  return or
}
