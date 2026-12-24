import { eq, and } from 'drizzle-orm'
import { getDb } from './client'
import { games, teams } from './schema/esports'
import {
  tournaments,
  tournamentStages,
  tournamentParticipants,
  matches,
  matchResultsBr,
  tournamentStandingsOverrides,
} from './schema/tournaments'

async function main() {
  const db = getDb()
  const [bgmiGame] = await db
    .select()
    .from(games)
    .where(eq(games.slug, 'bgmi'))
    .limit(1)

  if (!bgmiGame) {
    console.error('BGMI game not found in database.')
    process.exit(1)
  }

  let bgmiTeams = await db
    .select()
    .from(teams)
    .where(eq(teams.gameId, bgmiGame.id))
    .limit(8)

  if (bgmiTeams.length === 0) {
    console.error('No BGMI teams found in database.')
    process.exit(1)
  }

  const slug = 'esportstalks-bgmi-masters-2026'
  const existing = await db
    .select()
    .from(tournaments)
    .where(and(eq(tournaments.gameId, bgmiGame.id), eq(tournaments.slug, slug)))
    .limit(1)

  let tournamentId: string
  const now = new Date()
  const startsAt = new Date(now.getTime() - 2 * 86400_000)
  const endsAt = new Date(now.getTime() + 2 * 86400_000)

  if (existing[0]) {
    tournamentId = existing[0].id
    await db
      .update(tournaments)
      .set({
        status: 'live',
        isFeatured: true,
        standingsMode: 'manual',
        pointsTableStageLabel: 'Grand Finals · Day 3',
        pointsTableLastMatchLabel: 'Match 18 · Miramar',
        bannerUrl: existing[0].bannerUrl || '/hero-banner.png',
      })
      .where(eq(tournaments.id, tournamentId))
    console.log('Updated existing dummy BGMI tournament:', tournamentId)
  } else {
    const [inserted] = await db
      .insert(tournaments)
      .values({
        gameId: bgmiGame.id,
        slug,
        seriesSlug: 'et-bgmi-masters',
        editionYear: 2026,
        name: 'EsportsTalks BGMI Masters Invitational 2026',
        shortName: 'ET Masters 2026',
        tier: 'S-Tier',
        status: 'live',
        region: 'IN',
        organizer: 'EsportsTalks Live',
        venue: 'Mumbai Dome Arena',
        isLan: true,
        isOfficialCircuit: true,
        prizePoolInr: 15000000,
        prizePoolUsd: 180000,
        bannerUrl: '/hero-banner.png',
        formatSummary: '16-Squad LAN Grand Finals · 18 Matches · Erangel / Miramar / Sanhok',
        startsAt,
        endsAt,
        isFeatured: true,
        standingsMode: 'manual',
        pointsTableLayout: 'broadcast',
        pointsTableStageLabel: 'Grand Finals · Day 3',
        pointsTableLastMatchLabel: 'Match 18 · Miramar',
      })
      .returning({ id: tournaments.id })
    tournamentId = inserted.id
    console.log('Created dummy BGMI tournament:', tournamentId)
  }

  // Ensure stage exists
  let [stage] = await db
    .select()
    .from(tournamentStages)
    .where(eq(tournamentStages.tournamentId, tournamentId))
    .limit(1)

  if (!stage) {
    const [createdStage] = await db
      .insert(tournamentStages)
      .values({
        tournamentId,
        name: 'Grand Finals',
        stageType: 'lobby_points',
        qualifyCount: 3,
        sortOrder: 1,
        isActive: true,
      })
      .returning()
    stage = createdStage
  }

  // Clear old participants, matches, and standings overrides for idempotency
  await db
    .delete(tournamentStandingsOverrides)
    .where(eq(tournamentStandingsOverrides.tournamentId, tournamentId))
  await db
    .delete(tournamentParticipants)
    .where(eq(tournamentParticipants.tournamentId, tournamentId))
  await db
    .delete(matches)
    .where(eq(matches.tournamentId, tournamentId))

  // Seed participants & standings overrides
  const sampleStats = [
    { wwcd: 4, elims: 112, placementPoints: 68, lastMatch: 23 },
    { wwcd: 3, elims: 98, placementPoints: 61, lastMatch: 16 },
    { wwcd: 2, elims: 91, placementPoints: 57, lastMatch: 14 },
    { wwcd: 2, elims: 84, placementPoints: 52, lastMatch: 11 },
    { wwcd: 1, elims: 79, placementPoints: 46, lastMatch: 9 },
    { wwcd: 1, elims: 72, placementPoints: 41, lastMatch: 8 },
    { wwcd: 0, elims: 68, placementPoints: 36, lastMatch: 5 },
    { wwcd: 0, elims: 61, placementPoints: 31, lastMatch: 4 },
  ]

  for (let i = 0; i < bgmiTeams.length; i++) {
    const team = bgmiTeams[i]
    const stat = sampleStats[i] ?? { wwcd: 0, elims: 50 - i * 4, placementPoints: 25 - i * 2, lastMatch: 3 }
    const totalPoints = stat.elims + stat.placementPoints

    await db.insert(tournamentParticipants).values({
      tournamentId,
      teamId: team.id,
      orgId: team.orgId ?? null,
      seedType: i < 4 ? 'invited' : 'qualified',
      finalPlacement: i + 1,
      prizeWonInr: i === 0 ? 5000000 : i === 1 ? 2500000 : i === 2 ? 1500000 : 500000,
      circuitPointsEarned: Math.max(100, 1000 - i * 110),
    })

    await db.insert(tournamentStandingsOverrides).values({
      tournamentId,
      stageId: stage.id,
      teamId: team.id,
      rank: i + 1,
      matchesPlayed: 18,
      wwcd: stat.wwcd,
      elims: stat.elims,
      placementPoints: stat.placementPoints,
      bonusPoints: 0,
      totalPoints,
      lastMatchPoints: stat.lastMatch,
    })
  }

  // Seed 3 sample matches with BR results
  const matchDefs = [
    { num: 16, title: 'Grand Finals · Match 16', map: 'Erangel' },
    { num: 17, title: 'Grand Finals · Match 17', map: 'Sanhok' },
    { num: 18, title: 'Grand Finals · Match 18', map: 'Miramar' },
  ]

  for (const m of matchDefs) {
    const [createdMatch] = await db
      .insert(matches)
      .values({
        tournamentId,
        stageId: stage.id,
        groupName: 'Grand Finals',
        matchNumber: m.num,
        title: m.title,
        mapName: m.map,
        status: 'completed',
        scheduledAt: now,
      })
      .returning({ id: matches.id })

    for (let idx = 0; idx < Math.min(bgmiTeams.length, 6); idx++) {
      const team = bgmiTeams[idx]
      const placement = ((idx + m.num) % Math.min(bgmiTeams.length, 6)) + 1
      const elims = Math.max(2, 14 - placement * 2)
      const placementPts = placement === 1 ? 10 : placement === 2 ? 6 : placement === 3 ? 5 : placement === 4 ? 4 : 2
      await db.insert(matchResultsBr).values({
        matchId: createdMatch.id,
        teamId: team.id,
        placement,
        placementPoints: placementPts,
        elims,
        bonusPoints: 0,
        totalPoints: elims + placementPts,
        isWwcd: placement === 1,
      })
    }
  }

  console.log(`Seeded ${bgmiTeams.length} teams, 3 matches, and full standings for ${slug}.`)
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
