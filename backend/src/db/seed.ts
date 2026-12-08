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
  tournamentTiers,
} from './schema/cms'
import {
  games,
  orgs,
  orgAliases,
  teams,
  players,
  rosterTenures,
  transfers,
} from './schema/esports'
import { tournaments, matches, matchResultsBr } from './schema/tournaments'
import {
  articles,
  rankingsSnapshots,
  rankingEntries,
  liveStreams,
  adminUsers,
} from './schema/editorial'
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

  const defaultTiers = [
    { slug: 's-tier', name: 'S-Tier', shortLabel: 'S-Tier', description: 'Global Majors, World Championships & Premier LANs', badgeColor: '#F59E0B', sortOrder: 1, isActive: true },
    { slug: 'a-tier', name: 'A-Tier', shortLabel: 'A-Tier', description: 'National Championships & Official Publisher Circuits', badgeColor: '#A855F7', sortOrder: 2, isActive: true },
    { slug: 'b-tier', name: 'B-Tier', shortLabel: 'B-Tier', description: 'Pro Invitational & Third-Party Major Events', badgeColor: '#3B82F6', sortOrder: 3, isActive: true },
    { slug: 'c-tier', name: 'C-Tier', shortLabel: 'C-Tier', description: 'Regional Qualifiers & Minor Tournaments', badgeColor: '#10B981', sortOrder: 4, isActive: true },
    { slug: 'tier-1', name: 'Tier 1', shortLabel: 'Tier 1', description: 'Top Domestic Franchise / Invited Division', badgeColor: '#EC4899', sortOrder: 5, isActive: true },
    { slug: 'tier-2', name: 'Tier 2', shortLabel: 'Tier 2', description: 'Semi-Pro Contenders & Open Scrim Leagues', badgeColor: '#06B6D4', sortOrder: 6, isActive: true },
    { slug: 'tier-3', name: 'Tier 3', shortLabel: 'Tier 3', description: 'Underdogs & Grassroots Open Cups', badgeColor: '#64748B', sortOrder: 7, isActive: true },
    { slug: 'community', name: 'Community / Showmatch', shortLabel: 'Community', description: 'Creator Showmatches & Community Cups', badgeColor: '#8B5CF6', sortOrder: 8, isActive: true },
  ]
  for (const tier of defaultTiers) {
    await db.insert(tournamentTiers).values(tier).onConflictDoNothing()
  }

  const gameRoleMap: Record<string, { roles: string[]; maps: string[] }> = {
    bgmi: {
      roles: ['IGL', 'Assaulter', 'Entry Fragger', 'Support', 'Sniper'],
      maps: ['Erangel', 'Miramar', 'Sanhok', 'Rondo', 'Vikendi'],
    },
    valorant: {
      roles: ['Duelist', 'Controller', 'Initiator', 'Sentinel', 'Flex', 'IGL'],
      maps: ['Ascent', 'Bind', 'Haven', 'Lotus', 'Sunset', 'Abyss', 'Split'],
    },
    codm: {
      roles: ['IGL', 'Slayer', 'Anchor', 'Objective', 'Flex', 'Sniper'],
      maps: ['Standoff', 'Firing Range', 'Raid', 'Summit', 'Takeoff'],
    },
    'free-fire': {
      roles: ['IGL', 'Rusher', 'Sniper', 'Support', 'Grenadier'],
      maps: ['Bermuda', 'Purgatory', 'Kalahari', 'Alpine', 'Nexterra'],
    },
    pubgm: {
      roles: ['IGL', 'Assaulter', 'Entry Fragger', 'Support', 'Scout'],
      maps: ['Erangel', 'Miramar', 'Sanhok', 'Rondo'],
    },
  }

  for (const game of DEMO_GAMES) {
    const meta = gameRoleMap[game.slug]
    await db
      .insert(games)
      .values({
        ...game,
        rolesSchema: meta?.roles ?? ['IGL', 'Assaulter', 'Support'],
        mapPool: meta?.maps ?? [],
      })
      .onConflictDoNothing()
  }

  const orgMap = new Map<string, string>()
  for (const team of DEMO_TEAMS) {
    const orgId = team.id.replace(/^5555/, '3333')
    orgMap.set(team.id, orgId)
    await db
      .insert(orgs)
      .values({
        id: orgId,
        slug: team.slug,
        name: team.name,
        shortCode: team.tag,
        region: team.region,
        country: 'India',
        bio: team.bio,
        status: 'active',
      })
      .onConflictDoNothing()
  }

  // Seed sample org alias (Liquipedia-style rebrand history)
  const soulOrgId = orgMap.get(DEMO_TEAMS[0].id)
  if (soulOrgId) {
    await db
      .insert(orgAliases)
      .values({
        orgId: soulOrgId,
        aliasName: 'iQOO SouL',
        usedFrom: '2024',
        usedTo: '2026',
      })
      .onConflictDoNothing()
  }

  for (const team of DEMO_TEAMS) {
    await db
      .insert(teams)
      .values({
        id: team.id,
        orgId: orgMap.get(team.id) ?? null,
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
    const currentOrgId = p.currentTeamId
      ? (orgMap.get(p.currentTeamId) ?? null)
      : null
    await db
      .insert(players)
      .values({
        id: p.id,
        gameId: p.gameId,
        currentOrgId,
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
        statsMode: 'hybrid',
        baselineElims: p.totalElims,
        baselineMatches: p.matchesPlayed,
        statsSourceNote: 'Seeded initial verified career total pending tournament log breakdown.',
        statsSourceUrls: ['https://esportstalks.in'],
        gearConfig: p.gearConfig,
      })
      .onConflictDoNothing()

    if (currentOrgId) {
      await db
        .insert(rosterTenures)
        .values({
          playerId: p.id,
          orgId: currentOrgId,
          teamId: p.currentTeamId,
          orgNameSnapshot: p.teamName ?? 'Team',
          role: p.role,
          tenureType: 'permanent',
          isCurrent: true,
        })
        .onConflictDoNothing()
    }
  }

  await db
    .insert(adminUsers)
    .values({
      email: (process.env.CMS_SUPER_ADMIN_EMAIL ?? 'admin@esportstalks.in').toLowerCase(),
      displayName: 'Founder (Super Admin)',
      role: 'super_admin',
      assignedGameIds: [],
      canPublishDirectly: true,
      isActive: true,
    })
    .onConflictDoNothing()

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
