import type { GameEngineType, GamePlatformType } from './game-engines'
import type {
  FooterColumnConfig,
  SocialLinkConfig,
} from '../db/schema/cms'
import type {
  GalleryImageItem,
  GameTransitionAnimation,
  PlayerGearConfig,
  VideoEmbedItem,
} from '../db/schema/esports'
import type { BrStandingRow } from './points'

export interface SiteSettingsData {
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

export interface NavItemData {
  id: string
  label: string
  href: string
  location: 'header' | 'footer'
  badgeText: string | null
  sortOrder: number
  isVisible: boolean
  openInNewTab: boolean
}

export interface HomeSectionData {
  id: string
  sectionKey: string
  title: string
  subtitle: string | null
  sortOrder: number
  isEnabled: boolean
}

export interface PageData {
  id: string
  slug: string
  title: string
  metaDescription: string | null
  coverImageUrl: string | null
  bodyMarkdown: string
  isPublished: boolean
}

export interface GameData {
  id: string
  slug: string
  name: string
  shortName: string
  description?: string | null
  engineType: GameEngineType
  platformType: GamePlatformType
  regionFocus: 'IN' | 'GLOBAL' | 'BOTH'
  accentColor: string
  logoUrl?: string | null
  bannerUrl?: string | null
  galleryUrls?: GalleryImageItem[]
  transitionAnimation?: GameTransitionAnimation
  transitionVideoUrl?: string | null
  transitionDurationMs?: number
  videoUrls?: VideoEmbedItem[]
  rolesSchema?: string[]
  mapPool?: string[]
  sortOrder: number
  isActive: boolean
}

export interface TeamData {
  id: string
  gameId: string
  gameSlug: string
  slug: string
  name: string
  tag: string
  region: string
  logoUrl: string | null
  galleryUrls?: GalleryImageItem[]
  status: string
  powerRating: number
  totalEarningsInr: number
  bio: string | null
}

export interface PlayerData {
  id: string
  gameId: string
  gameSlug: string
  currentTeamId: string | null
  teamName: string | null
  teamTag: string | null
  orgName?: string | null
  orgSlug?: string | null
  orgLogoUrl?: string | null
  slug: string
  ign: string
  realName: string | null
  nationality: string
  role: string
  status: string
  photoUrl: string | null
  galleryUrls?: GalleryImageItem[]
  videoUrls?: VideoEmbedItem[]
  totalElims: number
  matchesPlayed: number
  gearConfig: PlayerGearConfig
}

export interface TransferData {
  id: string
  gameSlug: string
  playerIgn: string
  playerSlug: string
  fromTeamName: string | null
  toTeamName: string | null
  transferType: string
  credibility: string
  summary: string
  sourceUrl?: string | null
  announcedAt: string
}

export interface TournamentData {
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
  peakViewers?: number
  avgViewers?: number
  hoursWatched?: number
  airtimeMinutes?: number
  viewershipSource?: string | null
  viewershipUpdatedAt?: string | null
  logoUrl?: string | null
  bannerUrl?: string | null
  galleryUrls?: GalleryImageItem[]
  formatSummary: string
  startsAt: string
  endsAt: string
  isFeatured: boolean
  standings: BrStandingRow[]
}

export interface ArticleData {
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
  viewCount?: number
  publishedAt: string
}

export interface RankingRowData {
  rank: number
  previousRank: number | null
  teamId: string
  teamSlug: string
  teamName: string
  teamTag: string
  points: number
  eventsCount: number
}

export interface LiveStreamData {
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

// Legacy type aliases preserved for workspace package consumers
export type DemoSiteSettings = SiteSettingsData
export type DemoNavItem = NavItemData
export type DemoHomeSection = HomeSectionData
export type DemoPage = PageData
export type DemoGame = GameData
export type DemoTeam = TeamData
export type DemoPlayer = PlayerData
export type DemoTransfer = TransferData
export type DemoTournament = TournamentData
export type DemoArticle = ArticleData
export type DemoRankingRow = RankingRowData
export type DemoLiveStream = LiveStreamData
