import type {
  FooterColumnConfig,
  SocialLinkConfig,
} from '../db/schema/cms'
import type { PlayerGearConfig } from '../db/schema/esports'
import type { BrStandingRow } from './points'

export interface DemoSiteSettings {
  id: string
  siteName: string
  tagline: string
  announcementText: string | null
  announcementUrl: string | null
  announcementActive: boolean
  logoUrl: string | null
  heroHeadline: string
  heroSubheadline: string
  heroBannerUrl: string | null
  defaultRegion: string
  primaryColor: string
  socials: SocialLinkConfig[]
  footerColumns: FooterColumnConfig[]
}

export interface DemoNavItem {
  id: string
  label: string
  href: string
  location: 'header' | 'footer'
  badgeText: string | null
  sortOrder: number
  isVisible: boolean
  openInNewTab: boolean
}

export interface DemoHomeSection {
  id: string
  sectionKey: string
  title: string
  subtitle: string | null
  sortOrder: number
  isEnabled: boolean
}

export interface DemoPage {
  id: string
  slug: string
  title: string
  metaDescription: string | null
  coverImageUrl: string | null
  bodyMarkdown: string
  isPublished: boolean
}

export interface DemoGame {
  id: string
  slug: string
  name: string
  shortName: string
  engineType: 'battle_royale' | 'series_bracket'
  regionFocus: 'IN' | 'GLOBAL' | 'BOTH'
  accentColor: string
  sortOrder: number
  isActive: boolean
}

export interface DemoTeam {
  id: string
  gameId: string
  gameSlug: string
  slug: string
  name: string
  tag: string
  region: string
  logoUrl: string | null
  status: string
  powerRating: number
  totalEarningsInr: number
  bio: string | null
}

export interface DemoPlayer {
  id: string
  gameId: string
  gameSlug: string
  currentTeamId: string | null
  teamName: string | null
  teamTag: string | null
  slug: string
  ign: string
  realName: string | null
  nationality: string
  role: string
  status: string
  photoUrl: string | null
  totalElims: number
  matchesPlayed: number
  gearConfig: PlayerGearConfig
}

export interface DemoTransfer {
  id: string
  gameSlug: string
  playerIgn: string
  playerSlug: string
  fromTeamName: string | null
  toTeamName: string | null
  transferType: string
  credibility: string
  summary: string
  announcedAt: string
}

export interface DemoTournament {
  id: string
  gameId: string
  gameSlug: string
  slug: string
  name: string
  shortName: string
  tier: string
  status: 'live' | 'upcoming' | 'completed'
  region: string
  organizer: string
  venue: string
  prizePoolInr: number
  prizePoolUsd: number
  formatSummary: string
  startsAt: string
  endsAt: string
  isFeatured: boolean
  standings: BrStandingRow[]
}

export interface DemoArticle {
  id: string
  slug: string
  title: string
  excerpt: string
  contentMarkdown: string
  coverImageUrl: string | null
  category: string
  tags: string[]
  gameSlug: string | null
  authorName: string
  isEditorsPick: boolean
  status: string
  publishedAt: string
}

export interface DemoRankingRow {
  rank: number
  previousRank: number | null
  teamId: string
  teamSlug: string
  teamName: string
  teamTag: string
  points: number
  eventsCount: number
}

export interface DemoLiveStream {
  id: string
  title: string
  tournamentName: string
  platform: string
  channelName: string
  streamUrl: string
  isOfficial: boolean
  isLive: boolean
  currentViewers: number
  peakViewers: number
}

export const DEMO_SITE_SETTINGS: DemoSiteSettings = {
  id: 'default',
  siteName: 'EsportsTalks',
  tagline: "INDIA'S ESPORTS FUTURE DESERVES A HOME.",
  announcementText:
    'EsportsTalks v2.0 — Live BGMI Standings, ET Power Rankings & Rostermania Feed',
  announcementUrl: '/bgmi/tournaments',
  announcementActive: true,
  logoUrl: '/esportstalks-mark.jpg',
  heroHeadline: "INDIA'S ESPORTS COMMAND CENTER",
  heroSubheadline:
    'Live points tables, official circuit & power rankings, rostermania transfers, player gear configs, and breaking news — managed live from our newsroom.',
  heroBannerUrl: null,
  defaultRegion: 'IN',
  primaryColor: '#7C3AED',
  socials: [
    {
      label: 'Discord',
      href: 'https://discord.gg/Z8Amfxe7f4',
      platform: 'discord',
    },
    {
      label: 'X Community',
      href: 'https://x.com/i/communities/1647207932642353152',
      platform: 'x',
    },
    {
      label: 'Instagram',
      href: 'https://www.instagram.com/wetalkkesports',
      platform: 'instagram',
    },
    {
      label: 'Partnerships',
      href: 'mailto:esportstalk36@gmail.com',
      platform: 'email',
    },
  ],
  footerColumns: [
    {
      title: 'Games',
      links: [
        { label: 'BGMI', href: '/bgmi' },
        { label: 'Valorant', href: '/valorant' },
        { label: 'COD Mobile', href: '/codm' },
        { label: 'Free Fire MAX', href: '/free-fire' },
      ],
    },
    {
      title: 'Platform',
      links: [
        { label: 'News', href: '/news' },
        { label: 'Live Center', href: '/live' },
        { label: "Pick'em", href: '/pickem' },
        { label: 'Power Rankings', href: '/bgmi/rankings' },
      ],
    },
    {
      title: 'EsportsTalks',
      links: [
        { label: 'About Us', href: '/p/about' },
        { label: 'Contact', href: '/p/contact' },
        { label: 'Privacy Policy', href: '/p/privacy-policy' },
      ],
    },
  ],
}

export const DEMO_NAV_ITEMS: DemoNavItem[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    label: 'Tournaments',
    href: '/bgmi/tournaments',
    location: 'header',
    badgeText: null,
    sortOrder: 1,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    label: 'News',
    href: '/news',
    location: 'header',
    badgeText: null,
    sortOrder: 2,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    label: 'Rankings',
    href: '/bgmi/rankings',
    location: 'header',
    badgeText: null,
    sortOrder: 3,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    label: 'Rostermania',
    href: '/bgmi/transfers',
    location: 'header',
    badgeText: 'HOT',
    sortOrder: 4,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    label: 'Live',
    href: '/live',
    location: 'header',
    badgeText: 'LIVE',
    sortOrder: 5,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    label: "Pick'em",
    href: '/pickem',
    location: 'header',
    badgeText: null,
    sortOrder: 6,
    isVisible: true,
    openInNewTab: false,
  },
]

export const DEMO_HOME_SECTIONS: DemoHomeSection[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    sectionKey: 'hero_editorial',
    title: 'Breaking & Featured',
    subtitle: 'Top stories across Indian & global esports',
    sortOrder: 1,
    isEnabled: true,
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    sectionKey: 'active_standings',
    title: 'Featured Tournament Standings',
    subtitle: 'Updated minutes after every match',
    sortOrder: 2,
    isEnabled: true,
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    sectionKey: 'power_rankings',
    title: 'ET India Power Rankings',
    subtitle: 'Official circuit + form-adjusted standings',
    sortOrder: 3,
    isEnabled: true,
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    sectionKey: 'rostermania',
    title: 'Rostermania Wire',
    subtitle: 'Confirmed signings, benchings & insider rumors',
    sortOrder: 4,
    isEnabled: true,
  },
]

export const DEMO_PAGES: DemoPage[] = [
  {
    id: '33333333-3333-4333-8333-333333333301',
    slug: 'about',
    title: 'About EsportsTalks',
    metaDescription:
      "EsportsTalks is building India's premier esports news, live points table, and rankings platform.",
    coverImageUrl: null,
    bodyMarkdown:
      "## Our Mission\n\nIndia's esports ecosystem deserves fast, accurate, mobile-first coverage.\n\nEsportsTalks brings together **real-time Battle Royale points tables**, **5v5 tournament brackets**, **verified player sensitivity & gear setups**, **Rostermania transfer tracking**, and **editorial journalism** — all powered by our community and newsroom.",
    isPublished: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333302',
    slug: 'contact',
    title: 'Contact & Partnerships',
    metaDescription:
      'Partner with EsportsTalks for tournaments, brand campaigns, and esports coverage in India.',
    coverImageUrl: null,
    bodyMarkdown:
      '## Get in Touch\n\nFor tournament partnerships, brand sponsorships, press releases, or roster corrections:\n\n- **Email:** esportstalk36@gmail.com\n- **Instagram:** [@wetalkkesports](https://www.instagram.com/wetalkkesports)\n- **Discord:** [Join the EsportsTalks Server](https://discord.gg/Z8Amfxe7f4)',
    isPublished: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333303',
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    metaDescription: 'EsportsTalks Privacy Policy.',
    coverImageUrl: null,
    bodyMarkdown:
      '## Privacy Policy\n\nEsportsTalks respects your privacy. Account details used for Pick’em contests or contributor submissions are never sold to third parties.',
    isPublished: true,
  },
]

export const DEMO_GAMES: DemoGame[] = [
  {
    id: '44444444-4444-4444-8444-444444444401',
    slug: 'bgmi',
    name: 'Battlegrounds Mobile India',
    shortName: 'BGMI',
    engineType: 'battle_royale',
    regionFocus: 'IN',
    accentColor: '#A855F7',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: '44444444-4444-4444-8444-444444444402',
    slug: 'valorant',
    name: 'Valorant',
    shortName: 'Valorant',
    engineType: 'series_bracket',
    regionFocus: 'BOTH',
    accentColor: '#F43F5E',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: '44444444-4444-4444-8444-444444444403',
    slug: 'codm',
    name: 'Call of Duty Mobile',
    shortName: 'CODM',
    engineType: 'series_bracket',
    regionFocus: 'BOTH',
    accentColor: '#F59E0B',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: '44444444-4444-4444-8444-444444444404',
    slug: 'free-fire',
    name: 'Free Fire MAX',
    shortName: 'Free Fire',
    engineType: 'battle_royale',
    regionFocus: 'BOTH',
    accentColor: '#FB923C',
    sortOrder: 4,
    isActive: true,
  },
  {
    id: '44444444-4444-4444-8444-444444444405',
    slug: 'pubgm',
    name: 'PUBG Mobile',
    shortName: 'PUBGM',
    engineType: 'battle_royale',
    regionFocus: 'GLOBAL',
    accentColor: '#38BDF8',
    sortOrder: 5,
    isActive: true,
  },
]

export const DEMO_TEAMS: DemoTeam[] = [
  {
    id: '55555555-5555-4555-8555-555555555501',
    gameId: '44444444-4444-4444-8444-444444444401',
    gameSlug: 'bgmi',
    slug: 'team-soul',
    name: 'Team SouL',
    tag: 'SOUL',
    region: 'IN',
    logoUrl: null,
    status: 'active',
    powerRating: 2250,
    totalEarningsInr: 18500000,
    bio: 'One of India’s most decorated BGMI rosters with multiple LAN and Krafton circuit podium finishes.',
  },
  {
    id: '55555555-5555-4555-8555-555555555502',
    gameId: '44444444-4444-4444-8444-444444444401',
    gameSlug: 'bgmi',
    slug: 'godlike-esports',
    name: 'GodLike Esports',
    tag: 'GODL',
    region: 'IN',
    logoUrl: null,
    status: 'active',
    powerRating: 1980,
    totalEarningsInr: 16200000,
    bio: 'Flagship Indian mobile esports powerhouse known for aggressive mid-game rotations.',
  },
  {
    id: '55555555-5555-4555-8555-555555555503',
    gameId: '44444444-4444-4444-8444-444444444401',
    gameSlug: 'bgmi',
    slug: 'revenant-xspark',
    name: 'Revenant XSpark',
    tag: 'RNTX',
    region: 'IN',
    logoUrl: null,
    status: 'active',
    powerRating: 1890,
    totalEarningsInr: 14100000,
    bio: 'Multi-title Indian esports force dominating BGMI and Pokémon UNITE.',
  },
  {
    id: '55555555-5555-4555-8555-555555555504',
    gameId: '44444444-4444-4444-8444-444444444401',
    gameSlug: 'bgmi',
    slug: 'nebula-esports',
    name: 'Nebula Esports',
    tag: 'NBL',
    region: 'IN',
    logoUrl: null,
    status: 'active',
    powerRating: 1740,
    totalEarningsInr: 6800000,
    bio: 'Rising BGMI contender consistently topping tier-1 qualifier lobbies.',
  },
  {
    id: '55555555-5555-4555-8555-555555555505',
    gameId: '44444444-4444-4444-8444-444444444401',
    gameSlug: 'bgmi',
    slug: 'k9-esports',
    name: 'K9 Esports',
    tag: 'K9',
    region: 'IN',
    logoUrl: null,
    status: 'active',
    powerRating: 1680,
    totalEarningsInr: 5200000,
    bio: 'High-fragging Indian squad led by sharp zone-control fundamentals.',
  },
  {
    id: '55555555-5555-4555-8555-555555555506',
    gameId: '44444444-4444-4444-8444-444444444402',
    gameSlug: 'valorant',
    slug: 'global-esports',
    name: 'Global Esports',
    tag: 'GE',
    region: 'IN',
    logoUrl: null,
    status: 'active',
    powerRating: 1850,
    totalEarningsInr: 12000000,
    bio: 'India’s VCT Pacific franchise representative.',
  },
]

export const DEMO_PLAYERS: DemoPlayer[] = [
  {
    id: '66666666-6666-4666-8666-666666666601',
    gameId: '44444444-4444-4444-8444-444444444401',
    gameSlug: 'bgmi',
    currentTeamId: '55555555-5555-4555-8555-555555555502',
    teamName: 'GodLike Esports',
    teamTag: 'GODL',
    slug: 'jonathan',
    ign: 'JONATHAN',
    realName: 'Jonathan Amaral',
    nationality: 'India',
    role: 'Assaulter',
    status: 'active',
    photoUrl: null,
    totalElims: 1420,
    matchesPlayed: 640,
    gearConfig: {
      device: 'iPhone 16 Pro Max',
      controlLayout: '2-Finger + Full Gyro',
      gyroSensitivity: '300% Red Dot / 300% TPP',
      sensitivityCode: 'ET-SENS-DEMO-7401',
    },
  },
  {
    id: '66666666-6666-4666-8666-666666666602',
    gameId: '44444444-4444-4444-8444-444444444401',
    gameSlug: 'bgmi',
    currentTeamId: '55555555-5555-4555-8555-555555555501',
    teamName: 'Team SouL',
    teamTag: 'SOUL',
    slug: 'spower',
    ign: 'Spower',
    realName: 'Rudra Bansal',
    nationality: 'India',
    role: 'Entry Fragger',
    status: 'active',
    photoUrl: null,
    totalElims: 1185,
    matchesPlayed: 510,
    gearConfig: {
      device: 'iPhone 16 Pro',
      controlLayout: '4-Finger Claw + Always On Gyro',
      gyroSensitivity: '360% ADS Gyro',
    },
  },
  {
    id: '66666666-6666-4666-8666-666666666603',
    gameId: '44444444-4444-4444-8444-444444444401',
    gameSlug: 'bgmi',
    currentTeamId: '55555555-5555-4555-8555-555555555504',
    teamName: 'Nebula Esports',
    teamTag: 'NBL',
    slug: 'scarryjod',
    ign: 'ScarryJod',
    realName: 'Aarav Sharma',
    nationality: 'India',
    role: 'Assaulter',
    status: 'active',
    photoUrl: null,
    totalElims: 690,
    matchesPlayed: 312,
    gearConfig: {
      device: 'iPhone 15 Pro Max',
      controlLayout: '4-Finger Claw + Gyro',
    },
  },
  {
    id: '66666666-6666-4666-8666-666666666604',
    gameId: '44444444-4444-4444-8444-444444444402',
    gameSlug: 'valorant',
    currentTeamId: '55555555-5555-4555-8555-555555555506',
    teamName: 'Global Esports',
    teamTag: 'GE',
    slug: 'lightningfast',
    ign: 'Lightningfast',
    realName: 'Abhirup Choudhury',
    nationality: 'India',
    role: 'Flex / Controller',
    status: 'active',
    photoUrl: null,
    totalElims: 1840,
    matchesPlayed: 118,
    gearConfig: {
      mouse: 'Logitech G Pro X Superlight 2',
      dpi: '800 DPI · 0.34 Sens',
      crosshairCode: '0;P;c;5;h;0;f;0;0l;4;0o;2;0a;1;0f;0;1b;0',
      resolution: '1920x1080 (240Hz)',
    },
  },
]

export const DEMO_TRANSFERS: DemoTransfer[] = [
  {
    id: '77777777-7777-4777-8777-777777777701',
    gameSlug: 'bgmi',
    playerIgn: 'ScarryJod',
    playerSlug: 'scarryjod',
    fromTeamName: 'Elite Nova Esports',
    toTeamName: 'Nebula Esports',
    transferType: 'signed',
    credibility: 'official',
    summary: 'Nebula Esports lock in ScarryJod ahead of the Pro Series Finals.',
    announcedAt: '2026-12-05T14:30:00.000Z',
  },
  {
    id: '77777777-7777-4777-8777-777777777702',
    gameSlug: 'bgmi',
    playerIgn: 'Spower',
    playerSlug: 'spower',
    fromTeamName: 'Carnival Gaming',
    toTeamName: 'Team SouL',
    transferType: 'signed',
    credibility: 'confirmed',
    summary: 'Team SouL reinforce firepower for the upcoming Krafton LAN cycle.',
    announcedAt: '2026-12-01T11:00:00.000Z',
  },
]

export const DEMO_TOURNAMENTS: DemoTournament[] = [
  {
    id: '88888888-8888-4888-8888-888888888801',
    gameId: '44444444-4444-4444-8444-444444444401',
    gameSlug: 'bgmi',
    slug: 'bmps-2026-india-finals',
    name: 'Battlegrounds Mobile India Pro Series 2026',
    shortName: 'BMPS 2026',
    tier: 'S-Tier',
    status: 'live',
    region: 'IN',
    organizer: 'KRAFTON India Esports',
    venue: 'New Delhi LAN Arena',
    prizePoolInr: 20000000,
    prizePoolUsd: 235000,
    formatSummary: '16 Qualified Squads · 18 Grand Finals Matches (Erangel, Miramar, Sanhok)',
    startsAt: '2026-12-04T10:30:00.000Z',
    endsAt: '2026-12-14T16:30:00.000Z',
    isFeatured: true,
    standings: [
      {
        rank: 1,
        teamId: '55555555-5555-4555-8555-555555555501',
        teamName: 'Team SouL',
        teamTag: 'SOUL',
        matchesPlayed: 12,
        wwcd: 3,
        placementPoints: 62,
        elimPoints: 96,
        totalPoints: 158,
      },
      {
        rank: 2,
        teamId: '55555555-5555-4555-8555-555555555504',
        teamName: 'Nebula Esports',
        teamTag: 'NBL',
        matchesPlayed: 12,
        wwcd: 2,
        placementPoints: 54,
        elimPoints: 88,
        totalPoints: 142,
      },
      {
        rank: 3,
        teamId: '55555555-5555-4555-8555-555555555502',
        teamName: 'GodLike Esports',
        teamTag: 'GODL',
        matchesPlayed: 12,
        wwcd: 2,
        placementPoints: 49,
        elimPoints: 85,
        totalPoints: 134,
      },
      {
        rank: 4,
        teamId: '55555555-5555-4555-8555-555555555503',
        teamName: 'Revenant XSpark',
        teamTag: 'RNTX',
        matchesPlayed: 12,
        wwcd: 1,
        placementPoints: 46,
        elimPoints: 77,
        totalPoints: 123,
      },
      {
        rank: 5,
        teamId: '55555555-5555-4555-8555-555555555505',
        teamName: 'K9 Esports',
        teamTag: 'K9',
        matchesPlayed: 12,
        wwcd: 1,
        placementPoints: 38,
        elimPoints: 80,
        totalPoints: 118,
      },
    ],
  },
  {
    id: '88888888-8888-4888-8888-888888888802',
    gameId: '44444444-4444-4444-8444-444444444402',
    gameSlug: 'valorant',
    slug: 'vcl-south-asia-2027-kickoff',
    name: 'VALORANT Challengers South Asia Kickoff',
    shortName: 'VCL SA Kickoff',
    tier: 'A-Tier',
    status: 'upcoming',
    region: 'IN',
    organizer: 'NODWIN Gaming & Riot Games',
    venue: 'Mumbai LAN Studio',
    prizePoolInr: 4500000,
    prizePoolUsd: 53000,
    formatSummary: '8 Teams · Double Elimination Bo3, Grand Final Bo5',
    startsAt: '2027-01-15T11:30:00.000Z',
    endsAt: '2027-01-28T16:30:00.000Z',
    isFeatured: false,
    standings: [],
  },
]

export const DEMO_ARTICLES: DemoArticle[] = [
  {
    id: '99999999-9999-4999-8999-999999999901',
    slug: 'bmps-2026-day-2-recap-soul-nebula-lead',
    title: 'BMPS 2026 Finals Day 2: Team SouL Surge Past Nebula After Double WWCD',
    excerpt:
      'Back-to-back Erangel and Miramar chicken dinners propel Team SouL to 158 total points heading into Championship Sunday.',
    contentMarkdown:
      '## Championship Momentum\n\nTeam SouL put on a clinical zone-closing clinic on Day 2 of the **BMPS 2026 Grand Finals**, stacking 96 finish points alongside three total WWCDs.\n\n### Top Performers\n- **Team SouL**: 158 pts (3 WWCD)\n- **Nebula Esports**: 142 pts (2 WWCD)\n- **GodLike Esports**: 134 pts (2 WWCD)\n\nStay tuned to our **Live Points Table** for instant match-by-match updates on Championship Sunday.',
    coverImageUrl: null,
    category: 'Tournament Recap',
    tags: ['BGMI', 'BMPS 2026', 'Team SouL'],
    gameSlug: 'bgmi',
    authorName: 'EsportsTalks Editorial',
    isEditorsPick: true,
    status: 'published',
    publishedAt: '2026-12-07T15:30:00.000Z',
  },
  {
    id: '99999999-9999-4999-8999-999999999902',
    slug: 'indian-esports-2027-roadmap-bgmi-valorant-codm',
    title: 'Indian Esports 2027 Roadmap: Bigger LANs, Open Qualifiers & Global Slots',
    excerpt:
      'From Krafton India circuit expansions to VCL South Asia and CODM Snapdragon qualifiers, here is every confirmed tier-1 pathway.',
    contentMarkdown:
      '## 2027 Competitive Calendar\n\nIndian esports is entering its highest-stakes year yet across mobile and PC titles.\n\nWith direct international qualification slots tied to domestic LAN finals, consistency across official circuit events matters more than ever.',
    coverImageUrl: null,
    category: 'Analysis',
    tags: ['India', 'BGMI', 'Valorant', 'CODM'],
    gameSlug: 'valorant',
    authorName: 'Pranav · EsportsTalks',
    isEditorsPick: true,
    status: 'published',
    publishedAt: '2026-12-06T12:00:00.000Z',
  },
  {
    id: '99999999-9999-4999-8999-999999999903',
    slug: 'rostermania-guide-how-kie-point-transfers-work',
    title: 'Rostermania Explained: How Player Signings Impact Official Circuit Points',
    excerpt:
      'Breaking down roster lock deadlines, point retention rules, and which Indian BGMI squads stand to gain the most.',
    contentMarkdown:
      '## Understanding Transfer Locks\n\nBefore major circuit cutoffs, organizations acquiring core players can retain accrued ranking points — making mid-season Rostermania decisive for direct invites.',
    coverImageUrl: null,
    category: 'Rostermania',
    tags: ['Transfers', 'KIE Rankings', 'BGMI'],
    gameSlug: 'bgmi',
    authorName: 'EsportsTalks Desk',
    isEditorsPick: false,
    status: 'published',
    publishedAt: '2026-12-05T09:00:00.000Z',
  },
]

export const DEMO_RANKINGS: DemoRankingRow[] = [
  {
    rank: 1,
    previousRank: 2,
    teamId: '55555555-5555-4555-8555-555555555501',
    teamSlug: 'team-soul',
    teamName: 'Team SouL',
    teamTag: 'SOUL',
    points: 2250,
    eventsCount: 8,
  },
  {
    rank: 2,
    previousRank: 1,
    teamId: '55555555-5555-4555-8555-555555555502',
    teamSlug: 'godlike-esports',
    teamName: 'GodLike Esports',
    teamTag: 'GODL',
    points: 1980,
    eventsCount: 8,
  },
  {
    rank: 3,
    previousRank: 4,
    teamId: '55555555-5555-4555-8555-555555555503',
    teamSlug: 'revenant-xspark',
    teamName: 'Revenant XSpark',
    teamTag: 'RNTX',
    points: 1890,
    eventsCount: 7,
  },
  {
    rank: 4,
    previousRank: 7,
    teamId: '55555555-5555-4555-8555-555555555504',
    teamSlug: 'nebula-esports',
    teamName: 'Nebula Esports',
    teamTag: 'NBL',
    points: 1740,
    eventsCount: 6,
  },
  {
    rank: 5,
    previousRank: 5,
    teamId: '55555555-5555-4555-8555-555555555505',
    teamName: 'K9 Esports',
    teamSlug: 'k9-esports',
    teamTag: 'K9',
    points: 1680,
    eventsCount: 6,
  },
]

export const DEMO_LIVE_STREAMS: DemoLiveStream[] = [
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    title: 'BMPS 2026 Grand Finals — Day 3 Official Broadcast',
    tournamentName: 'BMPS 2026',
    platform: 'youtube',
    channelName: 'KRAFTON India Esports',
    streamUrl: 'https://www.youtube.com/@kraftonindiaesports',
    isOfficial: true,
    isLive: true,
    currentViewers: 142800,
    peakViewers: 218400,
  },
]
