import { sql } from 'drizzle-orm'
import {
  sqliteTable,
  text,
  integer,
  index,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { defaultNow, defaultUuid, isoTimestamp } from './helpers'

export interface PlayerGearConfig {
  device?: string
  mouse?: string
  dpi?: string
  sensitivityCode?: string
  gyroSensitivity?: string
  crosshairCode?: string
  controlLayout?: string
  resolution?: string
}

export interface SocialProfiles {
  kick?: string
  instagram?: string
  youtube?: string
  x?: string
  twitch?: string
  liquipedia?: string
}

export interface GalleryImageItem {
  url: string
  caption?: string
}

export type GameTransitionAnimation = 'warp' | 'portal' | 'glitch' | 'slice' | 'video' | 'none'

export interface VideoEmbedItem {
  url: string
  title?: string
  caption?: string
}

export interface GameScoringDefaults {
  elimPoints: number
  placementPoints: Record<string, number>
}

/**
 * Standalone Games registry — completely independent from Organizations.
 * Controls valid player roles, maps, and default scoring rules per title.
 */
export const games = sqliteTable('games', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  description: text('description'),
  engineType: text('engine_type').notNull().default('battle_royale'), // battle_royale | series_bracket | moba_5v5 | team_match | solo_1v1 | league_points
  platformType: text('platform_type').notNull().default('pc'), // mobile | pc | console | cross_platform
  regionFocus: text('region_focus').notNull().default('IN'), // IN | GLOBAL | BOTH
  accentColor: text('accent_color').notNull().default('#8B5CF6'),
  logoUrl: text('logo_url'),
  bannerUrl: text('banner_url'),
  galleryUrls: text('gallery_urls', { mode: 'json' }).$type<GalleryImageItem[]>().notNull().default([]),
  transitionAnimation: text('transition_animation').notNull().default('warp'),
  transitionVideoUrl: text('transition_video_url'),
  transitionDurationMs: integer('transition_duration_ms').notNull().default(0),
  videoUrls: text('video_urls', { mode: 'json' }).$type<VideoEmbedItem[]>().notNull().default([]),
  rolesSchema: text('roles_schema', { mode: 'json' })
    .$type<string[]>()
    .notNull()
    .default(['IGL', 'Assaulter', 'Entry Fragger', 'Support', 'Sniper']),
  mapPool: text('map_pool', { mode: 'json' }).$type<string[]>().notNull().default([]),
  defaultScoringRules: text('default_scoring_rules', { mode: 'json' })
    .$type<GameScoringDefaults>()
    .notNull()
    .default({
      elimPoints: 1,
      placementPoints: {
        '1': 10,
        '2': 6,
        '3': 5,
        '4': 4,
        '5': 3,
        '6': 2,
        '7': 1,
        '8': 1,
      },
    }),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  isVerified: integer('is_verified', { mode: 'boolean' }).notNull().default(false),
  createdByEmail: text('created_by_email'),
  updatedByEmail: text('updated_by_email'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})

/**
 * Parent Esports Organizations (can span multiple games and hold multiple rosters).
 */
export const orgs = sqliteTable('orgs', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortCode: text('short_code').notNull(),
  region: text('region').notNull().default('IN'),
  country: text('country').notNull().default('India'),
  foundedYear: integer('founded_year'),
  disbandedYear: integer('disbanded_year'),
  headquarters: text('headquarters'),
  ceo: text('ceo'),
  founders: text('founders', { mode: 'json' }).$type<string[]>().notNull().default([]),
  sponsors: text('sponsors', { mode: 'json' }).$type<string[]>().notNull().default([]),
  logoUrl: text('logo_url'),
  bannerUrl: text('banner_url'),
  galleryUrls: text('gallery_urls', { mode: 'json' }).$type<GalleryImageItem[]>().notNull().default([]),
  bio: text('bio'),
  websiteUrl: text('website_url'),
  socials: text('socials', { mode: 'json' }).$type<SocialProfiles>().notNull().default({}),
  status: text('status').notNull().default('active'), // active | inactive | disbanded
  isEwcPartner: integer('is_ewc_partner', { mode: 'boolean' }).notNull().default(false),
  ewcPartnerYear: integer('ewc_partner_year'),
  isVerified: integer('is_verified', { mode: 'boolean' }).notNull().default(false),
  createdByEmail: text('created_by_email'),
  updatedByEmail: text('updated_by_email'),
  archivedAt: isoTimestamp('archived_at'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})

/**
 * Past names / sponsor rebrands for an Organization (Liquipedia-style aliases).
 */
export const orgAliases = sqliteTable('org_aliases', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  orgId: text('org_id')
    .notNull()
    .references(() => orgs.id, { onDelete: 'cascade' }),
  aliasName: text('alias_name').notNull(),
  usedFrom: text('used_from'),
  usedTo: text('used_to'),
  sourceUrl: text('source_url'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  index('org_aliases_org_id_idx').on(t.orgId),
])

/**
 * Game-specific Team / Roster (optionally linked to a parent Organization).
 */
export const teams = sqliteTable('teams', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  orgId: text('org_id').references(() => orgs.id, { onDelete: 'set null' }),
  gameId: text('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull(),
  name: text('name').notNull(),
  tag: text('tag').notNull(),
  region: text('region').notNull().default('IN'),
  logoUrl: text('logo_url'),
  galleryUrls: text('gallery_urls', { mode: 'json' }).$type<GalleryImageItem[]>().notNull().default([]),
  status: text('status').notNull().default('active'), // active | inactive | disbanded
  powerRating: integer('power_rating').notNull().default(1000),
  totalEarningsInr: integer('total_earnings_inr').notNull().default(0),
  totalEarningsUsd: integer('total_earnings_usd').notNull().default(0),
  bio: text('bio'),
  socials: text('socials', { mode: 'json' }).$type<SocialProfiles>().notNull().default({}),
  archivedAt: isoTimestamp('archived_at'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  index('teams_org_id_idx').on(t.orgId),
  index('teams_game_id_idx').on(t.gameId),
  index('teams_slug_idx').on(t.slug),
])

export interface PlayerAchievementItem {
  id?: string
  title: string
  category?: string // mvp | fmvp | champion | best_fragger | best_igl | runner_up | award
  gameSlug?: string
  tournamentName?: string
  year?: string
  sourceUrl?: string
}

/**
 * Player Profiles linked to Game + Current Org/Team + Hybrid Verified Career Stats.
 */
export const players = sqliteTable('players', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  gameId: text('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  currentOrgId: text('current_org_id').references(() => orgs.id, {
    onDelete: 'set null',
  }),
  currentTeamId: text('current_team_id').references(() => teams.id, {
    onDelete: 'set null',
  }),
  slug: text('slug').notNull(),
  ign: text('ign').notNull(),
  realName: text('real_name'),
  nationality: text('nationality').notNull().default('India'),
  dateOfBirth: text('date_of_birth'),
  role: text('role').notNull().default('Assaulter'),
  status: text('status').notNull().default('active'), // active | benched | loaned | free_agent | retired
  photoUrl: text('photo_url'),
  galleryUrls: text('gallery_urls', { mode: 'json' }).$type<GalleryImageItem[]>().notNull().default([]),
  videoUrls: text('video_urls', { mode: 'json' }).$type<VideoEmbedItem[]>().notNull().default([]),
  bio: text('bio'),
  gearConfig: text('gear_config', { mode: 'json' }).$type<PlayerGearConfig>().notNull().default({}),
  socials: text('socials', { mode: 'json' }).$type<SocialProfiles>().notNull().default({}),
  achievements: text('achievements', { mode: 'json' }).$type<PlayerAchievementItem[]>().notNull().default([]),

  // Hybrid career finishes tracking + mandatory source justification
  statsMode: text('stats_mode').notNull().default('hybrid'), // hybrid | tracked_only | manual_override
  baselineElims: integer('baseline_elims').notNull().default(0),
  baselineMatches: integer('baseline_matches').notNull().default(0),
  baselineCutoffDate: text('baseline_cutoff_date'),
  statsSourceNote: text('stats_source_note'),
  statsSourceUrls: text('stats_source_urls', { mode: 'json' }).$type<string[]>().notNull().default([]),

  // Cached computed totals (baseline + tracked tournaments/matches)
  totalElims: integer('total_elims').notNull().default(0),
  matchesPlayed: integer('matches_played').notNull().default(0),

  isVerified: integer('is_verified', { mode: 'boolean' }).notNull().default(false),
  createdByEmail: text('created_by_email'),
  updatedByEmail: text('updated_by_email'),
  archivedAt: isoTimestamp('archived_at'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  index('players_game_id_idx').on(t.gameId),
  index('players_current_team_id_idx').on(t.currentTeamId),
  index('players_slug_idx').on(t.slug),
])

/**
 * Career History (auto-logged on Org/Team switch + manual historical entries).
 */
export const rosterTenures = sqliteTable('roster_tenures', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  playerId: text('player_id')
    .notNull()
    .references(() => players.id, { onDelete: 'cascade' }),
  orgId: text('org_id').references(() => orgs.id, { onDelete: 'set null' }),
  teamId: text('team_id').references(() => teams.id, { onDelete: 'set null' }),
  orgNameSnapshot: text('org_name_snapshot').notNull().default(''),
  role: text('role').notNull().default('Player'),
  tenureType: text('tenure_type').notNull().default('permanent'), // permanent | loan | stand_in | trial
  rosterStatus: text('roster_status').notNull().default('active'), // active | benched | loaned_out
  joinedAt: isoTimestamp('joined_at').notNull().$defaultFn(defaultNow),
  leftAt: isoTimestamp('left_at'),
  isCurrent: integer('is_current', { mode: 'boolean' }).notNull().default(true),
  sourceUrl: text('source_url'),
  notes: text('notes'),
}, (t) => [
  index('roster_tenures_player_id_idx').on(t.playerId),
  index('roster_tenures_org_id_idx').on(t.orgId),
])

export const transfers = sqliteTable('transfers', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  gameId: text('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  playerId: text('player_id')
    .notNull()
    .references(() => players.id, { onDelete: 'cascade' }),
  fromOrgId: text('from_org_id').references(() => orgs.id, {
    onDelete: 'set null',
  }),
  fromTeamId: text('from_team_id').references(() => teams.id, {
    onDelete: 'set null',
  }),
  toOrgId: text('to_org_id').references(() => orgs.id, {
    onDelete: 'set null',
  }),
  toTeamId: text('to_team_id').references(() => teams.id, {
    onDelete: 'set null',
  }),
  transferType: text('transfer_type').notNull().default('signed'), // signed | released | benched | loan | retired
  credibility: text('credibility').notNull().default('official'), // official | confirmed | rumor
  summary: text('summary').notNull(),
  sourceUrl: text('source_url'),
  announcedAt: isoTimestamp('announced_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  index('transfers_game_id_idx').on(t.gameId),
  index('transfers_player_id_idx').on(t.playerId),
])

/**
 * Content Creators, Streamers, YouTubers, Coaches & Casters signed to an Org (or independent).
 * Editable by Game Data Editors (even game-scoped) and above.
 */
export const orgCreators = sqliteTable('org_creators', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  orgId: text('org_id').references(() => orgs.id, { onDelete: 'set null' }),
  primaryGameId: text('primary_game_id').references(() => games.id, {
    onDelete: 'set null',
  }),
  linkedPlayerId: text('linked_player_id').references(() => players.id, {
    onDelete: 'set null',
  }),
  slug: text('slug').notNull(),
  name: text('name').notNull(),
  realName: text('real_name'),
  category: text('category').notNull().default('Content Creator'), // Content Creator | Streamer | YouTuber | Coach / Analyst | Caster
  nationality: text('nationality').notNull().default('India'),
  photoUrl: text('photo_url'),
  galleryUrls: text('gallery_urls', { mode: 'json' }).$type<GalleryImageItem[]>().notNull().default([]),
  bio: text('bio'),
  socials: text('socials', { mode: 'json' }).$type<SocialProfiles>().notNull().default({}),
  primaryPlatform: text('primary_platform'), // youtube | twitch | kick
  peakViewersWeek: integer('peak_viewers_week').notNull().default(0),
  peakViewersMonth: integer('peak_viewers_month').notNull().default(0),
  avgViewersWeek: integer('avg_viewers_week').notNull().default(0),
  avgViewersMonth: integer('avg_viewers_month').notNull().default(0),
  hoursWatchedWeek: integer('hours_watched_week').notNull().default(0),
  hoursWatchedMonth: integer('hours_watched_month').notNull().default(0),
  isFeaturedTrending: integer('is_featured_trending', { mode: 'boolean' }).notNull().default(false),
  status: text('status').notNull().default('active'), // active | former | hiatus
  joinedAt: isoTimestamp('joined_at'),
  leftAt: isoTimestamp('left_at'),
  sourceUrl: text('source_url'),
  archivedAt: isoTimestamp('archived_at'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  index('org_creators_org_id_idx').on(t.orgId),
  index('org_creators_slug_idx').on(t.slug),
])

export const creatorViewershipSnapshots = sqliteTable('creator_viewership_snapshots', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  creatorId: text('creator_id')
    .notNull()
    .references(() => orgCreators.id, { onDelete: 'cascade' }),
  platform: text('platform').notNull(), // youtube | twitch | kick
  periodType: text('period_type').notNull().default('weekly'), // daily | weekly | monthly
  periodStart: text('period_start').notNull(),
  peakViewers: integer('peak_viewers').notNull().default(0),
  avgViewers: integer('avg_viewers').notNull().default(0),
  hoursWatched: integer('hours_watched').notNull().default(0),
  followersCount: integer('followers_count').notNull().default(0),
  source: text('source').notNull().default('manual'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  index('idx_creator_viewership_lookup').on(t.platform, t.periodType, t.periodStart, t.peakViewers),
])

export const creatorAudienceMetrics = sqliteTable('creator_audience_metrics', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  creatorId: text('creator_id')
    .notNull()
    .references(() => orgCreators.id, { onDelete: 'cascade' }),
  platform: text('platform').notNull().$type<'youtube' | 'twitch' | 'kick'>(),
  metricType: text('metric_type')
    .notNull()
    .$type<'subscribers' | 'followers' | 'paid_subscribers'>(),
  count: integer('count').notNull().default(0),
  source: text('source').notNull(),
  updatedAt: isoTimestamp('updated_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  uniqueIndex('idx_creator_audience_platform').on(t.creatorId, t.platform),
])

export const creatorPlatformConnections = sqliteTable('creator_platform_connections', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  creatorId: text('creator_id')
    .notNull()
    .references(() => orgCreators.id, { onDelete: 'cascade' }),
  platform: text('platform').notNull().$type<'twitch' | 'kick'>(),
  providerUserId: text('provider_user_id').notNull(),
  accessTokenEncrypted: text('access_token_encrypted').notNull(),
  refreshTokenEncrypted: text('refresh_token_encrypted'),
  tokenExpiresAt: isoTimestamp('token_expires_at'),
  updatedAt: isoTimestamp('updated_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  uniqueIndex('idx_creator_platform_connection').on(t.creatorId, t.platform),
])

export const creatorPlatformOAuthStates = sqliteTable('creator_platform_oauth_states', {
  stateHash: text('state_hash').primaryKey(),
  creatorId: text('creator_id')
    .notNull()
    .references(() => orgCreators.id, { onDelete: 'cascade' }),
  platform: text('platform').notNull().$type<'twitch' | 'kick'>(),
  codeVerifierEncrypted: text('code_verifier_encrypted'),
  expiresAt: isoTimestamp('expires_at').notNull(),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  index('idx_creator_platform_oauth_expiry').on(t.expiresAt),
])

export const socialIdentityClaims = sqliteTable('social_identity_claims', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  entityType: text('entity_type').notNull().$type<'org' | 'player' | 'creator'>(),
  entityId: text('entity_id').notNull(),
  platform: text('platform').notNull(),
  normalizedAccount: text('normalized_account').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  uniqueIndex('uq_social_identity_claim_active')
    .on(t.entityType, t.platform, t.normalizedAccount)
    .where(sql`is_active = 1`),
  index('idx_social_identity_claim_entity').on(t.entityType, t.entityId),
  index('idx_social_identity_claim_lookup').on(t.platform, t.normalizedAccount, t.isActive),
])
