import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  jsonb,
  timestamp,
} from 'drizzle-orm/pg-core'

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

export interface PlayerSocials {
  instagram?: string
  youtube?: string
  x?: string
  twitch?: string
}

/**
 * Supported esports titles (both Battle Royale & 5v5 Series/Bracket engines).
 */
export const games = pgTable('games', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(), // bgmi | valorant | codm | free-fire | pubgm
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  engineType: text('engine_type').notNull().default('battle_royale'), // battle_royale | series_bracket
  regionFocus: text('region_focus').notNull().default('IN'), // IN | GLOBAL | BOTH
  accentColor: text('accent_color').notNull().default('#8B5CF6'),
  logoUrl: text('logo_url'),
  bannerUrl: text('banner_url'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const orgs = pgTable('orgs', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortCode: text('short_code').notNull(),
  region: text('region').notNull().default('IN'),
  logoUrl: text('logo_url'),
  websiteUrl: text('website_url'),
  socials: jsonb('socials').$type<PlayerSocials>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const teams = pgTable('teams', {
  id: uuid('id').defaultRandom().primaryKey(),
  orgId: uuid('org_id').references(() => orgs.id, { onDelete: 'set null' }),
  gameId: uuid('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull(),
  name: text('name').notNull(),
  tag: text('tag').notNull(),
  region: text('region').notNull().default('IN'),
  logoUrl: text('logo_url'),
  status: text('status').notNull().default('active'), // active | inactive | disbanded
  powerRating: integer('power_rating').notNull().default(1000),
  totalEarningsInr: integer('total_earnings_inr').notNull().default(0),
  bio: text('bio'),
  socials: jsonb('socials').$type<PlayerSocials>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const players = pgTable('players', {
  id: uuid('id').defaultRandom().primaryKey(),
  gameId: uuid('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  currentTeamId: uuid('current_team_id').references(() => teams.id, {
    onDelete: 'set null',
  }),
  slug: text('slug').notNull(),
  ign: text('ign').notNull(),
  realName: text('real_name'),
  nationality: text('nationality').notNull().default('India'),
  role: text('role').notNull().default('Assaulter'),
  status: text('status').notNull().default('active'), // active | benched | free_agent | retired
  photoUrl: text('photo_url'),
  bio: text('bio'),
  gearConfig: jsonb('gear_config').$type<PlayerGearConfig>().notNull().default({}),
  socials: jsonb('socials').$type<PlayerSocials>().notNull().default({}),
  totalElims: integer('total_elims').notNull().default(0),
  matchesPlayed: integer('matches_played').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const rosterTenures = pgTable('roster_tenures', {
  id: uuid('id').defaultRandom().primaryKey(),
  playerId: uuid('player_id')
    .notNull()
    .references(() => players.id, { onDelete: 'cascade' }),
  teamId: uuid('team_id')
    .notNull()
    .references(() => teams.id, { onDelete: 'cascade' }),
  role: text('role').notNull().default('Player'),
  joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  leftAt: timestamp('left_at', { withTimezone: true }),
  isCurrent: boolean('is_current').notNull().default(true),
})

export const transfers = pgTable('transfers', {
  id: uuid('id').defaultRandom().primaryKey(),
  gameId: uuid('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  playerId: uuid('player_id')
    .notNull()
    .references(() => players.id, { onDelete: 'cascade' }),
  fromTeamId: uuid('from_team_id').references(() => teams.id, {
    onDelete: 'set null',
  }),
  toTeamId: uuid('to_team_id').references(() => teams.id, {
    onDelete: 'set null',
  }),
  transferType: text('transfer_type').notNull().default('signed'), // signed | released | benched | loan | rumor
  credibility: text('credibility').notNull().default('official'), // official | confirmed | rumor
  summary: text('summary').notNull(),
  sourceUrl: text('source_url'),
  announcedAt: timestamp('announced_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})
