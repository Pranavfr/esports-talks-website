import fs from 'node:fs'
import path from 'node:path'
import { getDb, isDatabaseConfigured } from './client.js'

const rootEnv = path.resolve(process.cwd(), '../.env')
if (fs.existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv)
}

import { siteSettings, tournamentTiers } from './schema/cms.js'
import { games } from './schema/esports.js'

async function seed() {
  if (!isDatabaseConfigured()) {
    console.error('DATABASE_URL is not configured. Copy .env.example to .env first.')
    process.exit(1)
  }

  const db = getDb()
  console.log('Seeding EsportsTalks PostgreSQL database defaults...')

  await db
    .insert(siteSettings)
    .values({
      id: 'default',
      siteName: 'EsportsTalks',
      tagline: 'Esports News, Live Scores & Roster Intelligence',
      announcementText: null,
      announcementUrl: null,
      announcementActive: false,
      logoUrl: null,
      heroHeadline: 'EsportsTalks',
      heroSubheadline: 'Live tournament coverage, rankings, rosters, and breaking esports news.',
      heroBannerUrl: null,
      defaultRegion: 'IN',
      primaryColor: '#FF4655',
      socials: [],
      footerColumns: [],
    })
    .onConflictDoNothing()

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

  const defaultGames = [
    {
      slug: 'bgmi',
      name: 'Battlegrounds Mobile India',
      shortName: 'BGMI',
      engineType: 'battle_royale',
      regionFocus: 'IN',
      accentColor: '#F59E0B',
      sortOrder: 1,
      isActive: true,
      rolesSchema: ['IGL', 'Assaulter', 'Entry Fragger', 'Support', 'Sniper'],
      mapPool: ['Erangel', 'Miramar', 'Sanhok', 'Rondo', 'Vikendi'],
    },
    {
      slug: 'valorant',
      name: 'VALORANT',
      shortName: 'VAL',
      engineType: 'series_bracket',
      regionFocus: 'BOTH',
      accentColor: '#FF4655',
      sortOrder: 2,
      isActive: true,
      rolesSchema: ['Duelist', 'Controller', 'Initiator', 'Sentinel', 'Flex', 'IGL'],
      mapPool: ['Ascent', 'Bind', 'Haven', 'Lotus', 'Sunset', 'Abyss', 'Split'],
    },
    {
      slug: 'codm',
      name: 'Call of Duty: Mobile',
      shortName: 'CODM',
      engineType: 'series_bracket',
      regionFocus: 'BOTH',
      accentColor: '#22C55E',
      sortOrder: 3,
      isActive: true,
      rolesSchema: ['IGL', 'Slayer', 'Anchor', 'Objective', 'Flex', 'Sniper'],
      mapPool: ['Standoff', 'Firing Range', 'Raid', 'Summit', 'Takeoff'],
    },
    {
      slug: 'free-fire',
      name: 'Free Fire MAX',
      shortName: 'FF',
      engineType: 'battle_royale',
      regionFocus: 'IN',
      accentColor: '#FB923C',
      sortOrder: 4,
      isActive: true,
      rolesSchema: ['IGL', 'Rusher', 'Sniper', 'Support', 'Grenadier'],
      mapPool: ['Bermuda', 'Purgatory', 'Kalahari', 'Alpine', 'Nexterra'],
    },
    {
      slug: 'pubgm',
      name: 'PUBG Mobile',
      shortName: 'PUBGM',
      engineType: 'battle_royale',
      regionFocus: 'GLOBAL',
      accentColor: '#38BDF8',
      sortOrder: 5,
      isActive: true,
      rolesSchema: ['IGL', 'Assaulter', 'Entry Fragger', 'Support', 'Scout'],
      mapPool: ['Erangel', 'Miramar', 'Sanhok', 'Rondo'],
    },
  ]

  for (const game of defaultGames) {
    await db.insert(games).values(game).onConflictDoNothing()
  }

  console.log('Seed completed cleanly.')
  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
