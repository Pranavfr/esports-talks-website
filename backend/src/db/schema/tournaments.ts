import {
  pgTable,
  uuid,
  text,
  integer,
  jsonb,
  timestamp,
  boolean,
  index,
} from 'drizzle-orm/pg-core'
import { games, orgs, teams, players, type GalleryImageItem } from './esports'

export interface BrScoringRules {
  elimPoints: number
  placementPoints: Record<string, number>
}

export const tournaments = pgTable('tournaments', {
  id: uuid('id').defaultRandom().primaryKey(),
  gameId: uuid('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull(),
  seriesSlug: text('series_slug'), // e.g. bmps -> links 2024, 2025, 2026 editions
  editionYear: integer('edition_year'),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  tier: text('tier').notNull().default('A-Tier'),
  status: text('status').notNull().default('upcoming'), // live | upcoming | completed
  region: text('region').notNull().default('IN'),
  organizer: text('organizer'),
  venue: text('venue').default('Online'),
  isLan: boolean('is_lan').notNull().default(false),
  isOfficialCircuit: boolean('is_official_circuit').notNull().default(false),
  prizePoolInr: integer('prize_pool_inr').notNull().default(0),
  prizePoolUsd: integer('prize_pool_usd').notNull().default(0),
  logoUrl: text('logo_url'),
  bannerUrl: text('banner_url'),
  galleryUrls: jsonb('gallery_urls').$type<GalleryImageItem[]>().notNull().default([]),
  formatSummary: text('format_summary'),
  sourceUrl: text('source_url'),
  verifiedLocked: boolean('verified_locked').notNull().default(false),
  scoringRules: jsonb('scoring_rules')
    .$type<BrScoringRules>()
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
  startsAt: timestamp('starts_at', { withTimezone: true }),
  endsAt: timestamp('ends_at', { withTimezone: true }),
  isFeatured: boolean('is_featured').notNull().default(false),
  standingsMode: text('standings_mode').notNull().default('auto'), // auto | manual
  pointsTableLayout: text('points_table_layout').notNull().default('broadcast'), // broadcast | compact
  pointsTableStageLabel: text('points_table_stage_label'),
  pointsTableLastMatchLabel: text('points_table_last_match_label'),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (t) => [
  index('tournaments_game_id_idx').on(t.gameId),
  index('tournaments_slug_idx').on(t.slug),
])

export const tournamentStages = pgTable('tournament_stages', {
  id: uuid('id').defaultRandom().primaryKey(),
  tournamentId: uuid('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  stageType: text('stage_type').notNull().default('lobby_points'),
  qualifyCount: integer('qualify_count'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
}, (t) => [
  index('tournament_stages_tournament_id_idx').on(t.tournamentId),
])

/**
 * Final team placements & prize payouts for past & completed tournaments.
 */
export const tournamentParticipants = pgTable('tournament_participants', {
  id: uuid('id').defaultRandom().primaryKey(),
  tournamentId: uuid('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  teamId: uuid('team_id')
    .notNull()
    .references(() => teams.id, { onDelete: 'cascade' }),
  orgId: uuid('org_id').references(() => orgs.id, { onDelete: 'set null' }),
  stageId: uuid('stage_id').references(() => tournamentStages.id, {
    onDelete: 'set null',
  }),
  seedType: text('seed_type').notNull().default('qualified'), // invited | qualified
  finalPlacement: integer('final_placement'),
  prizeWonInr: integer('prize_won_inr').notNull().default(0),
  prizeWonUsd: integer('prize_won_usd').notNull().default(0),
  circuitPointsEarned: integer('circuit_points_earned').notNull().default(0),
  sourceUrl: text('source_url'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (t) => [
  index('tournament_participants_tournament_id_idx').on(t.tournamentId),
  index('tournament_participants_org_id_idx').on(t.orgId),
])

export type BracketSection =
  | 'group'
  | 'swiss'
  | 'play_in'
  | 'upper'
  | 'lower'
  | 'grand_final'
  | 'single_elim'
  | 'third_place'

export interface MatchSeriesDetails {
  maps?: {
    map: string
    mode?: string
    teamA: number
    teamB: number
    winner?: 'teamA' | 'teamB' | 'draw'
  }[]
  round?: string
  roundOrder?: number
  bracketSide?: BracketSection
  slotOrder?: number
  group?: string | null
  teamATbdLabel?: string | null
  teamBTbdLabel?: string | null
  nextMatchLabel?: string | null
  loserNextLabel?: string | null
  matchUrl?: string | null
}

export const matches = pgTable('matches', {
  id: uuid('id').defaultRandom().primaryKey(),
  tournamentId: uuid('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  stageId: uuid('stage_id').references(() => tournamentStages.id, {
    onDelete: 'set null',
  }),
  groupName: text('group_name'),
  matchNumber: integer('match_number').notNull().default(1),
  title: text('title').notNull(),
  mapName: text('map_name'),
  status: text('status').notNull().default('scheduled'),
  scheduledAt: timestamp('scheduled_at', { withTimezone: true }),
  streamUrl: text('stream_url'),
  teamAId: uuid('team_a_id').references(() => teams.id, { onDelete: 'set null' }),
  teamBId: uuid('team_b_id').references(() => teams.id, { onDelete: 'set null' }),
  teamAScore: integer('team_a_score').notNull().default(0),
  teamBScore: integer('team_b_score').notNull().default(0),
  seriesDetails: jsonb('series_details')
    .$type<MatchSeriesDetails>()
    .notNull()
    .default({}),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (t) => [
  index('matches_tournament_id_idx').on(t.tournamentId),
])

export const matchResultsBr = pgTable('match_results_br', {
  id: uuid('id').defaultRandom().primaryKey(),
  matchId: uuid('match_id')
    .notNull()
    .references(() => matches.id, { onDelete: 'cascade' }),
  teamId: uuid('team_id')
    .notNull()
    .references(() => teams.id, { onDelete: 'cascade' }),
  placement: integer('placement').notNull(),
  placementPoints: integer('placement_points').notNull().default(0),
  elims: integer('elims').notNull().default(0),
  bonusPoints: integer('bonus_points').notNull().default(0),
  totalPoints: integer('total_points').notNull().default(0),
  isWwcd: boolean('is_wwcd').notNull().default(false),
}, (t) => [
  index('match_results_br_match_id_idx').on(t.matchId),
])

/**
 * Published Overall Points Table overrides (per-stage or tournament-wide),
 * used when an editor publishes final or partial standings without every match.
 */
export const tournamentStandingsOverrides = pgTable(
  'tournament_standings_overrides',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tournamentId: uuid('tournament_id')
      .notNull()
      .references(() => tournaments.id, { onDelete: 'cascade' }),
    stageId: uuid('stage_id').references(() => tournamentStages.id, {
      onDelete: 'cascade',
    }),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    rank: integer('rank').notNull().default(1),
    matchesPlayed: integer('matches_played').notNull().default(0),
    wwcd: integer('wwcd').notNull().default(0),
    elims: integer('elims').notNull().default(0),
    placementPoints: integer('placement_points').notNull().default(0),
    bonusPoints: integer('bonus_points').notNull().default(0),
    totalPoints: integer('total_points').notNull().default(0),
    lastMatchPoints: integer('last_match_points'),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('tournament_standings_overrides_tournament_id_idx').on(t.tournamentId),
  ]
)

export const playerMatchStats = pgTable('player_match_stats', {
  id: uuid('id').defaultRandom().primaryKey(),
  matchId: uuid('match_id')
    .notNull()
    .references(() => matches.id, { onDelete: 'cascade' }),
  playerId: uuid('player_id')
    .notNull()
    .references(() => players.id, { onDelete: 'cascade' }),
  teamId: uuid('team_id').references(() => teams.id, { onDelete: 'set null' }),
  elims: integer('elims').notNull().default(0),
  deaths: integer('deaths'),
  assists: integer('assists').notNull().default(0),
  damage: integer('damage').notNull().default(0),
  isMvp: boolean('is_mvp').notNull().default(false),
}, (t) => [
  index('player_match_stats_match_id_idx').on(t.matchId),
  index('player_match_stats_player_id_idx').on(t.playerId),
])

/**
 * Per-tournament aggregated career stats for a player (with proof/source URL).
 */
export const playerTournamentStats = pgTable('player_tournament_stats', {
  id: uuid('id').defaultRandom().primaryKey(),
  playerId: uuid('player_id')
    .notNull()
    .references(() => players.id, { onDelete: 'cascade' }),
  tournamentId: uuid('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  teamId: uuid('team_id').references(() => teams.id, { onDelete: 'set null' }),
  orgId: uuid('org_id').references(() => orgs.id, { onDelete: 'set null' }),
  matchesPlayed: integer('matches_played').notNull().default(0),
  elims: integer('elims').notNull().default(0),
  deaths: integer('deaths'),
  assists: integer('assists').notNull().default(0),
  damage: integer('damage').notNull().default(0),
  mvps: integer('mvps').notNull().default(0),
  teamPlacement: integer('team_placement'),
  prizeShareInr: integer('prize_share_inr').notNull().default(0),
  sourceUrl: text('source_url'),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (t) => [
  index('player_tournament_stats_player_id_idx').on(t.playerId),
  index('player_tournament_stats_tournament_id_idx').on(t.tournamentId),
  index('player_tournament_stats_org_id_idx').on(t.orgId),
])
