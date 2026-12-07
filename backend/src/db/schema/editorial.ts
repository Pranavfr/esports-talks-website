import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  jsonb,
  timestamp,
} from 'drizzle-orm/pg-core'
import { games, teams, players } from './esports'
import { tournaments } from './tournaments'

export const articles = pgTable('articles', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  excerpt: text('excerpt').notNull(),
  contentMarkdown: text('content_markdown').notNull(),
  coverImageUrl: text('cover_image_url'),
  category: text('category').notNull().default('News'), // News | Rostermania | Analysis | Interview | Guide
  tags: jsonb('tags').$type<string[]>().notNull().default([]),
  gameId: uuid('game_id').references(() => games.id, { onDelete: 'set null' }),
  tournamentId: uuid('tournament_id').references(() => tournaments.id, {
    onDelete: 'set null',
  }),
  authorName: text('author_name').notNull().default('EsportsTalks Desk'),
  isEditorsPick: boolean('is_editors_pick').notNull().default(false),
  status: text('status').notNull().default('published'), // draft | scheduled | published
  publishedAt: timestamp('published_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const rankingsSnapshots = pgTable('rankings_snapshots', {
  id: uuid('id').defaultRandom().primaryKey(),
  gameId: uuid('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  boardType: text('board_type').notNull().default('teams'), // teams | players
  circuitName: text('circuit_name').notNull().default('ET Power Index'), // Official Circuit | ET Power Index
  snapshotLabel: text('snapshot_label').notNull(),
  nextDecayAt: timestamp('next_decay_at', { withTimezone: true }),
  decayPercent: integer('decay_percent').default(75),
  isLatest: boolean('is_latest').notNull().default(true),
  publishedAt: timestamp('published_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const rankingEntries = pgTable('ranking_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  snapshotId: uuid('snapshot_id')
    .notNull()
    .references(() => rankingsSnapshots.id, { onDelete: 'cascade' }),
  teamId: uuid('team_id').references(() => teams.id, { onDelete: 'cascade' }),
  playerId: uuid('player_id').references(() => players.id, {
    onDelete: 'cascade',
  }),
  rank: integer('rank').notNull(),
  previousRank: integer('previous_rank'),
  points: integer('points').notNull().default(0),
  eventsCount: integer('events_count').notNull().default(0),
})

export const pickemContests = pgTable('pickem_contests', {
  id: uuid('id').defaultRandom().primaryKey(),
  tournamentId: uuid('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status').notNull().default('open'), // open | locked | completed
  locksAt: timestamp('locks_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const pickemPicks = pgTable('pickem_picks', {
  id: uuid('id').defaultRandom().primaryKey(),
  contestId: uuid('contest_id')
    .notNull()
    .references(() => pickemContests.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull(),
  userDisplayName: text('user_display_name').notNull(),
  predictedWinnerTeamId: uuid('predicted_winner_team_id').references(
    () => teams.id,
    { onDelete: 'set null' }
  ),
  predictedMvpPlayerId: uuid('predicted_mvp_player_id').references(
    () => players.id,
    { onDelete: 'set null' }
  ),
  score: integer('score').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const liveStreams = pgTable('live_streams', {
  id: uuid('id').defaultRandom().primaryKey(),
  tournamentId: uuid('tournament_id').references(() => tournaments.id, {
    onDelete: 'cascade',
  }),
  title: text('title').notNull(),
  platform: text('platform').notNull().default('youtube'), // youtube | twitch | kick
  channelName: text('channel_name').notNull(),
  embedUrl: text('embed_url').notNull(),
  streamUrl: text('stream_url').notNull(),
  isOfficial: boolean('is_official').notNull().default(true),
  isLive: boolean('is_live').notNull().default(true),
  currentViewers: integer('current_viewers').notNull().default(0),
  peakViewers: integer('peak_viewers').notNull().default(0),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})
