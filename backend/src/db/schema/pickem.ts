import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { games } from './esports'
import { tournaments } from './tournaments'

export const predictorUsers = pgTable('predictor_users', {
  id: uuid('id').defaultRandom().primaryKey(),
  username: text('username').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  etCoins: integer('et_coins').notNull().default(0),
  totalEarned: integer('total_earned').notNull().default(0),
  correctPicks: integer('correct_picks').notNull().default(0),
  settledPicks: integer('settled_picks').notNull().default(0),
  currentStreak: integer('current_streak').notNull().default(0),
  bestStreak: integer('best_streak').notNull().default(0),
  isBanned: boolean('is_banned').notNull().default(false),
  banReason: text('ban_reason'),
  termsAcceptedAt: timestamp('terms_accepted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const predictionContests = pgTable('prediction_contests', {
  id: uuid('id').defaultRandom().primaryKey(),
  tournamentId: uuid('tournament_id').references(() => tournaments.id, {
    onDelete: 'set null',
  }),
  gameId: uuid('game_id').references(() => games.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  questionType: text('question_type').notNull().default('custom'),
  mode: text('mode').notNull().default('standard'), // standard | jackpot
  matchLabel: text('match_label'),
  rewardCoins: integer('reward_coins').notNull().default(100),
  minStake: integer('min_stake').notNull().default(50),
  maxStake: integer('max_stake').notNull().default(500),
  multiplier: integer('multiplier').notNull().default(2),
  status: text('status').notNull().default('open'), // open | locked | settled | void
  locksAt: timestamp('locks_at', { withTimezone: true }).notNull(),
  winningOptionId: uuid('winning_option_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  settledAt: timestamp('settled_at', { withTimezone: true }),
})

export const predictionOptions = pgTable('prediction_options', {
  id: uuid('id').defaultRandom().primaryKey(),
  contestId: uuid('contest_id')
    .notNull()
    .references(() => predictionContests.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  sublabel: text('sublabel'),
  logoUrl: text('logo_url'),
  teamId: uuid('team_id'),
  playerId: uuid('player_id'),
  sortOrder: integer('sort_order').notNull().default(0),
})

export const predictionVotes = pgTable(
  'prediction_votes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    contestId: uuid('contest_id')
      .notNull()
      .references(() => predictionContests.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => predictorUsers.id, { onDelete: 'cascade' }),
    optionId: uuid('option_id')
      .notNull()
      .references(() => predictionOptions.id, { onDelete: 'cascade' }),
    stakeCoins: integer('stake_coins').notNull().default(0),
    status: text('status').notNull().default('pending'), // pending | won | lost | void
    payoutCoins: integer('payout_coins').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('prediction_votes_contest_user_uidx').on(table.contestId, table.userId)]
)

export const etCoinTransactions = pgTable('et_coin_transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => predictorUsers.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // earn | stake | payout | refund | redeem
  amount: integer('amount').notNull(),
  description: text('description').notNull(),
  referenceId: text('reference_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const rewardItems = pgTable('reward_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull().default('voucher'), // voucher | gaming | cash | merch
  coinCost: integer('coin_cost').notNull(),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  stock: integer('stock'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const redeemRequests = pgTable('redeem_requests', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => predictorUsers.id, { onDelete: 'cascade' }),
  rewardId: uuid('reward_id')
    .notNull()
    .references(() => rewardItems.id, { onDelete: 'cascade' }),
  coinCost: integer('coin_cost').notNull(),
  deliveryDetail: text('delivery_detail').notNull(),
  status: text('status').notNull().default('pending'), // pending | fulfilled | rejected
  adminNote: text('admin_note'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
})
