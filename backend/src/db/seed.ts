import fs from 'node:fs'
import path from 'node:path'
import { getDb, isDatabaseConfigured } from './client'

const rootEnv = path.resolve(process.cwd(), '../.env')
if (fs.existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv)
}
import {
  siteSettings,
  navigationItems,
  homeSections,
  pages,
} from './schema/cms'
import { games, teams, players, transfers } from './schema/esports'
import { tournaments, matches, matchResultsBr } from './schema/tournaments'
import { articles, rankingsSnapshots, rankingEntries, liveStreams } from './schema/editorial'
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
} from '../services/demo-data'
import { scoreBrEntry } from '../services/points'

async function seed() {
  if (!isDatabaseConfigured()) {
    console.error('DATABASE_URL is not configured. Copy .env.example to .env first.')
    process.exit(1)
  }

  const db = getDb()
  console.log('Seeding EsportsTalks PostgreSQL database...')

  await db
    .insert(siteSettings)
    .values({
      id: DEMO_SITE_SETTINGS.id,
      siteName: DEMO_SITE_SETTINGS.siteName,
      tagline: DEMO_SITE_SETTINGS.tagline,
      announcementText: DEMO_SITE_SETTINGS.announcementText,
      announcementUrl: DEMO_SITE_SETTINGS.announcementUrl,
      announcementActive: DEMO_SITE_SETTINGS.announcementActive,
      logoUrl: DEMO_SITE_SETTINGS.logoUrl,
      heroHeadline: DEMO_SITE_SETTINGS.heroHeadline,
      heroSubheadline: DEMO_SITE_SETTINGS.heroSubheadline,
      heroBannerUrl: DEMO_SITE_SETTINGS.heroBannerUrl,
      defaultRegion: DEMO_SITE_SETTINGS.defaultRegion,
      primaryColor: DEMO_SITE_SETTINGS.primaryColor,
      socials: DEMO_SITE_SETTINGS.socials,
      footerColumns: DEMO_SITE_SETTINGS.footerColumns,
    })
    .onConflictDoNothing()

  for (const item of DEMO_NAV_ITEMS) {
    await db.insert(navigationItems).values(item).onConflictDoNothing()
  }

  for (const sec of DEMO_HOME_SECTIONS) {
    await db.insert(homeSections).values(sec).onConflictDoNothing()
  }

  for (const page of DEMO_PAGES) {
    await db.insert(pages).values(page).onConflictDoNothing()
  }

  for (const game of DEMO_GAMES) {
    await db.insert(games).values(game).onConflictDoNothing()
  }

  for (const team of DEMO_TEAMS) {
    await db
      .insert(teams)
      .values({
        id: team.id,
        gameId: team.gameId,
        slug: team.slug,
        name: team.name,
        tag: team.tag,
        region: team.region,
        logoUrl: team.logoUrl,
        status: team.status,
        powerRating: team.powerRating,
        totalEarningsInr: team.totalEarningsInr,
        bio: team.bio,
      })
      .onConflictDoNothing()
  }

  for (const p of DEMO_PLAYERS) {
    await db
      .insert(players)
      .values({
        id: p.id,
        gameId: p.gameId,
        currentTeamId: p.currentTeamId,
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
      })
      .onConflictDoNothing()
  }

  for (const t of DEMO_TOURNAMENTS) {
    await db
      .insert(tournaments)
      .values({
        id: t.id,
        gameId: t.gameId,
        slug: t.slug,
        name: t.name,
        shortName: t.shortName,
        tier: t.tier,
        status: t.status,
        region: t.region,
        organizer: t.organizer,
        venue: t.venue,
        prizePoolInr: t.prizePoolInr,
        prizePoolUsd: t.prizePoolUsd,
        formatSummary: t.formatSummary,
        startsAt: new Date(t.startsAt),
        endsAt: new Date(t.endsAt),
        isFeatured: t.isFeatured,
      })
      .onConflictDoNothing()
  }

  // Seed initial match rows for featured tournament standings
  const featured = DEMO_TOURNAMENTS[0]
  const seedMatchId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01'
  await db
    .insert(matches)
    .values({
      id: seedMatchId,
      tournamentId: featured.id,
      matchNumber: 1,
      title: 'Grand Finals Cumulative Day 1-2',
      mapName: 'Erangel',
      status: 'completed',
      scheduledAt: new Date(),
    })
    .onConflictDoNothing()

  for (let i = 0; i < featured.standings.length; i++) {
    const row = featured.standings[i]
    const scored = scoreBrEntry(i + 1, row.elimPoints)
    await db
      .insert(matchResultsBr)
      .values({
        matchId: seedMatchId,
        teamId: row.teamId,
        placement: i + 1,
        placementPoints: row.placementPoints,
        elims: row.elimPoints,
        totalPoints: row.totalPoints || scored.totalPoints,
        isWwcd: row.wwcd > 0,
      })
      .onConflictDoNothing()
  }

  for (const a of DEMO_ARTICLES) {
    await db
      .insert(articles)
      .values({
        id: a.id,
        slug: a.slug,
        title: a.title,
        excerpt: a.excerpt,
        contentMarkdown: a.contentMarkdown,
        coverImageUrl: a.coverImageUrl,
        category: a.category,
        tags: a.tags,
        gameId:
          DEMO_GAMES.find((g) => g.slug === a.gameSlug)?.id ?? DEMO_GAMES[0].id,
        authorName: a.authorName,
        isEditorsPick: a.isEditorsPick,
        status: a.status,
        publishedAt: new Date(a.publishedAt),
      })
      .onConflictDoNothing()
  }

  const snapId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
  await db
    .insert(rankingsSnapshots)
    .values({
      id: snapId,
      gameId: DEMO_GAMES[0].id,
      boardType: 'teams',
      circuitName: 'ET Power Index',
      snapshotLabel: 'Latest (2026-12)',
      isLatest: true,
    })
    .onConflictDoNothing()

  for (const r of DEMO_RANKINGS) {
    await db
      .insert(rankingEntries)
      .values({
        snapshotId: snapId,
        teamId: r.teamId,
        rank: r.rank,
        previousRank: r.previousRank,
        points: r.points,
        eventsCount: r.eventsCount,
      })
      .onConflictDoNothing()
  }

  for (const tr of DEMO_TRANSFERS) {
    const player = DEMO_PLAYERS.find((p) => p.slug === tr.playerSlug)
    const fromTeam = DEMO_TEAMS.find((t) => t.name === tr.fromTeamName)
    const toTeam = DEMO_TEAMS.find((t) => t.name === tr.toTeamName)
    if (player) {
      await db
        .insert(transfers)
        .values({
          id: tr.id,
          gameId: DEMO_GAMES[0].id,
          playerId: player.id,
          fromTeamId: fromTeam?.id ?? null,
          toTeamId: toTeam?.id ?? null,
          transferType: tr.transferType,
          credibility: tr.credibility,
          summary: tr.summary,
          announcedAt: new Date(tr.announcedAt),
        })
        .onConflictDoNothing()
    }
  }

  for (const stream of DEMO_LIVE_STREAMS) {
    await db
      .insert(liveStreams)
      .values({
        id: stream.id,
        tournamentId: featured.id,
        title: stream.title,
        platform: stream.platform,
        channelName: stream.channelName,
        embedUrl: stream.streamUrl,
        streamUrl: stream.streamUrl,
        isOfficial: stream.isOfficial,
        isLive: stream.isLive,
        currentViewers: stream.currentViewers,
        peakViewers: stream.peakViewers,
      })
      .onConflictDoNothing()
  }

  console.log('Seed completed cleanly.')
  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
