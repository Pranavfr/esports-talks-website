import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { games } from './esports'
import { tournaments } from './tournaments'
import { defaultNow, defaultUuid, isoTimestamp } from './helpers'

export const predictorUsers = sqliteTable('predictor_users', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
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
  isBanned: integer('is_banned', { mode: 'boolean' }).notNull().default(false),
  banReason: text('ban_reason'),
  termsAcceptedAt: isoTimestamp('terms_accepted_at'),
  createdAt: isoTimestamp('created_at').notNull().$defaultFn(defaultNow),
  updatedAt: isoTimestamp('updated_at').notNull().$defaultFn(defaultNow),
})

export const predictionContests = sqliteTable('prediction_contests', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  tournamentId: text('tournament_id').references(() => tournaments.id, {
    onDelete: 'set null',
  }),
  gameId: text('game_id').references(() => games.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  questionType: text('question_type').notNull().default('custom'),
  mode: text('mode').notNull().default('standard'), // standard | jackpot
  matchLabel: text('match_label'),
  rewardCoins: integer('reward_coins').notNull().default(100),
  minStake: integer('min_stake').notNull().default(50),
  maxStake: integer('max_stake').notNull().default(500),
  multiplier: integer('multiplier').notNull().default(2),
  status: text('status').notNull().default('open'), // open | locked | settled | void
  locksAt: isoTimestamp('locks_at').notNull(),
  winningOptionId: text('winning_option_id'),
  createdAt: isoTimestamp('created_at').notNull().$defaultFn(defaultNow),
  settledAt: isoTimestamp('settled_at'),
})

export const predictionOptions = sqliteTable('prediction_options', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  contestId: text('contest_id')
    .notNull()
    .references(() => predictionContests.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  sublabel: text('sublabel'),
  logoUrl: text('logo_url'),
  teamId: text('team_id'),
  playerId: text('player_id'),
  sortOrder: integer('sort_order').notNull().default(0),
})

export const predictionVotes = sqliteTable(
  'prediction_votes',
  {
    id: text('id').primaryKey().$defaultFn(defaultUuid),
    contestId: text('contest_id')
      .notNull()
      .references(() => predictionContests.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => predictorUsers.id, { onDelete: 'cascade' }),
    optionId: text('option_id')
      .notNull()
      .references(() => predictionOptions.id, { onDelete: 'cascade' }),
    stakeCoins: integer('stake_coins').notNull().default(0),
    status: text('status').notNull().default('pending'), // pending | won | lost | void
    payoutCoins: integer('payout_coins').notNull().default(0),
    createdAt: isoTimestamp('created_at').notNull().$defaultFn(defaultNow),
    updatedAt: isoTimestamp('updated_at').notNull().$defaultFn(defaultNow),
  },
  (table) => [uniqueIndex('prediction_votes_contest_user_uidx').on(table.contestId, table.userId)]
)

export const etCoinTransactions = sqliteTable('et_coin_transactions', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  userId: text('user_id')
    .notNull()
    .references(() => predictorUsers.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // earn | stake | payout | refund | redeem
  amount: integer('amount').notNull(),
  description: text('description').notNull(),
  referenceId: text('reference_id'),
  createdAt: isoTimestamp('created_at').notNull().$defaultFn(defaultNow),
})

export const rewardItems = sqliteTable('reward_items', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  title: text('title').notNull(),
  category: text('category').notNull().default('voucher'), // voucher | gaming | cash | merch
  coinCost: integer('coin_cost').notNull(),
  description: text('description'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  stock: integer('stock'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: isoTimestamp('created_at').notNull().$defaultFn(defaultNow),
})

export const redeemRequests = sqliteTable('redeem_requests', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  userId: text('user_id')
    .notNull()
    .references(() => predictorUsers.id, { onDelete: 'cascade' }),
  rewardId: text('reward_id')
    .notNull()
    .references(() => rewardItems.id, { onDelete: 'cascade' }),
  coinCost: integer('coin_cost').notNull(),
  deliveryDetail: text('delivery_detail').notNull(),
  status: text('status').notNull().default('pending'), // pending | fulfilled | rejected
  adminNote: text('admin_note'),
  createdAt: isoTimestamp('created_at').notNull().$defaultFn(defaultNow),
  resolvedAt: isoTimestamp('resolved_at'),
})
