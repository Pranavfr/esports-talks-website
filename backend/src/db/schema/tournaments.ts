import {
  pgTable,
  uuid,
  text,
  integer,
  jsonb,
  timestamp,
  boolean,
} from 'drizzle-orm/pg-core'
import { games, teams, players } from './esports'

export interface BrScoringRules {
  elimPoints: number
  placementPoints: Record<string, number> // e.g. {"1": 10, "2": 6, "3": 5, "4": 4, "5": 3, "6": 2, "7": 1, "8": 1}
}

export const tournaments = pgTable('tournaments', {
  id: uuid('id').defaultRandom().primaryKey(),
  gameId: uuid('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  tier: text('tier').notNull().default('A-Tier'), // S-Tier | A-Tier | B-Tier | C-Tier | Community
  status: text('status').notNull().default('upcoming'), // live | upcoming | completed
  region: text('region').notNull().default('IN'),
  organizer: text('organizer'),
  venue: text('venue').default('Online'),
  prizePoolInr: integer('prize_pool_inr').notNull().default(0),
  prizePoolUsd: integer('prize_pool_usd').notNull().default(0),
  logoUrl: text('logo_url'),
  bannerUrl: text('banner_url'),
  formatSummary: text('format_summary'),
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
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const tournamentStages = pgTable('tournament_stages', {
  id: uuid('id').defaultRandom().primaryKey(),
  tournamentId: uuid('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  name: text('name').notNull(), // e.g., League Stage, Semifinals, Grand Finals
  stageType: text('stage_type').notNull().default('lobby_points'), // lobby_points | group_stage | double_elim | single_elim
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
})

export const matches = pgTable('matches', {
  id: uuid('id').defaultRandom().primaryKey(),
  tournamentId: uuid('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  stageId: uuid('stage_id').references(() => tournamentStages.id, {
    onDelete: 'set null',
  }),
  matchNumber: integer('match_number').notNull().default(1),
  title: text('title').notNull(), // e.g., Match 18 · Miramar | Grand Final Bo5
  mapName: text('map_name'),
  status: text('status').notNull().default('scheduled'), // live | scheduled | completed
  scheduledAt: timestamp('scheduled_at', { withTimezone: true }),
  streamUrl: text('stream_url'),
  // For 5v5 series matches
  teamAId: uuid('team_a_id').references(() => teams.id, { onDelete: 'set null' }),
  teamBId: uuid('team_b_id').references(() => teams.id, { onDelete: 'set null' }),
  teamAScore: integer('team_a_score').notNull().default(0),
  teamBScore: integer('team_b_score').notNull().default(0),
  seriesDetails: jsonb('series_details')
    .$type<{ maps?: { map: string; teamA: number; teamB: number }[] }>()
    .notNull()
    .default({}),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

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
  totalPoints: integer('total_points').notNull().default(0),
  isWwcd: boolean('is_wwcd').notNull().default(false),
})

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
  assists: integer('assists').notNull().default(0),
  damage: integer('damage').notNull().default(0),
  isMvp: boolean('is_mvp').notNull().default(false),
})
