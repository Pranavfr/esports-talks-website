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
  category: text('category').notNull().default('News'),
  tags: jsonb('tags').$type<string[]>().notNull().default([]),
  gameId: uuid('game_id').references(() => games.id, { onDelete: 'set null' }),
  tournamentId: uuid('tournament_id').references(() => tournaments.id, {
    onDelete: 'set null',
  }),
  authorName: text('author_name').notNull().default('EsportsTalks Desk'),
  isEditorsPick: boolean('is_editors_pick').notNull().default(false),
  status: text('status').notNull().default('published'), // draft | pending_review | scheduled | published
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
  boardType: text('board_type').notNull().default('teams'),
  circuitName: text('circuit_name').notNull().default('ET Power Index'),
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
  status: text('status').notNull().default('open'),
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
  platform: text('platform').notNull().default('youtube'),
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

/**
 * RBAC Team Members (Super Admin + 5-6 editors/writers).
 */
export const adminUsers = pgTable('admin_users', {
  id: uuid('id').defaultRandom().primaryKey(),
  authUserId: text('auth_user_id'),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('game_editor'), // super_admin | managing_editor | stats_lead | game_editor | contributor | writer
  avatarUrl: text('avatar_url'),
  bio: text('bio'),
  socials: jsonb('socials').$type<Record<string, string>>().notNull().default({}),
  assignedGameIds: jsonb('assigned_game_ids').$type<string[]>().notNull().default([]),
  allGamesAccess: boolean('all_games_access').notNull().default(false),
  customPermissions: jsonb('custom_permissions').$type<string[]>().notNull().default([]),
  revokedPermissions: jsonb('revoked_permissions').$type<string[]>().notNull().default([]),
  canPublishDirectly: boolean('can_publish_directly').notNull().default(true),
  requireApproval: boolean('require_approval').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const reviewQueue = pgTable('review_queue', {
  id: uuid('id').defaultRandom().primaryKey(),
  submittedById: uuid('submitted_by_id').references(() => adminUsers.id, {
    onDelete: 'set null',
  }),
  submittedByEmail: text('submitted_by_email').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  action: text('action').notNull().default('create'),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
  sourceUrl: text('source_url'),
  status: text('status').notNull().default('pending'), // pending | approved | returned | rejected | withdrawn
  reviewedByEmail: text('reviewed_by_email'),
  reviewNote: text('review_note'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
})

/**
 * Super Admin configurable automated CMS alert rules (toggleable presets & future triggers).
 */
export const cmsAlertRules = pgTable('cms_alert_rules', {
  ruleKey: text('rule_key').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull().default('automation'),
  isEnabled: boolean('is_enabled').notNull().default(false),
  config: jsonb('config').$type<Record<string, unknown>>().notNull().default({}),
  updatedByEmail: text('updated_by_email'),
  lastTriggeredAt: timestamp('last_triggered_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * Super Admin broadcast / targeted alert campaigns (audit & revoke history).
 */
export const cmsAlertCampaigns = pgTable('cms_alert_campaigns', {
  id: uuid('id').defaultRandom().primaryKey(),
  senderEmail: text('sender_email').notNull(),
  audienceType: text('audience_type').notNull().default('all'), // all | users | role
  targetEmails: jsonb('target_emails').$type<string[]>().notNull().default([]),
  targetRole: text('target_role'),
  category: text('category').notNull().default('announcement'),
  severity: text('severity').notNull().default('info'), // info | success | warning | critical
  title: text('title').notNull(),
  message: text('message').notNull(),
  actionUrl: text('action_url'),
  actionLabel: text('action_label'),
  recipientCount: integer('recipient_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * Per-user CMS inbox notifications (returned tasks, approvals, reminders, and admin alerts).
 */
export const cmsNotifications = pgTable('cms_notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  campaignId: uuid('campaign_id').references(() => cmsAlertCampaigns.id, {
    onDelete: 'cascade',
  }),
  recipientUserId: uuid('recipient_user_id').references(() => adminUsers.id, {
    onDelete: 'cascade',
  }),
  recipientEmail: text('recipient_email').notNull(),
  senderEmail: text('sender_email'),
  sourceType: text('source_type').notNull().default('admin_alert'), // admin_alert | automation | review_feedback
  ruleKey: text('rule_key'),
  category: text('category').notNull().default('announcement'),
  severity: text('severity').notNull().default('info'), // info | success | warning | critical
  title: text('title').notNull(),
  message: text('message').notNull(),
  actionUrl: text('action_url'),
  actionLabel: text('action_label'),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  isRead: boolean('is_read').notNull().default(false),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  actorId: uuid('actor_id').references(() => adminUsers.id, {
    onDelete: 'set null',
  }),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  beforeData: jsonb('before_data').$type<Record<string, unknown> | null>(),
  afterData: jsonb('after_data').$type<Record<string, unknown> | null>(),
  details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const contributorApplications = pgTable('contributor_applications', {
  id: uuid('id').defaultRandom().primaryKey(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  discordHandle: text('discord_handle'),
  socialOrPortfolioUrl: text('social_or_portfolio_url'),
  country: text('country').notNull().default('India'),
  requestedRole: text('requested_role').notNull().default('contributor'),
  contributionFocus: jsonb('contribution_focus')
    .$type<string[]>()
    .notNull()
    .default([]),
  targetGameIds: jsonb('target_game_ids')
    .$type<string[]>()
    .notNull()
    .default([]),
  allGamesRequested: boolean('all_games_requested').notNull().default(false),
  targetOrgsNote: text('target_orgs_note'),
  pitchSummary: text('pitch_summary').notNull(),
  experienceLevel: text('experience_level').notNull().default('community'),
  weeklyHours: text('weekly_hours'),
  sampleProofLinks: jsonb('sample_proof_links')
    .$type<string[]>()
    .notNull()
    .default([]),
  status: text('status').notNull().default('pending'), // pending | shortlisted | approved | rejected
  reviewedByEmail: text('reviewed_by_email'),
  reviewNote: text('review_note'),
  provisionedAdminId: uuid('provisioned_admin_id').references(() => adminUsers.id, {
    onDelete: 'set null',
  }),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * Public crowdsourced data submissions ("Suggest Edit / Add Missing Data").
 * Anyone on the public website can submit structured field diffs with proof URLs;
 * CMS reviewers inspect diffs + conflict checks and 1-click merge.
 */
export const communitySubmissions = pgTable('community_submissions', {
  id: uuid('id').defaultRandom().primaryKey(),
  trackingCode: text('tracking_code').notNull().unique(),
  entityType: text('entity_type').notNull(), // player | org | team | tournament | transfer
  entityId: text('entity_id'),
  entitySlug: text('entity_slug'),
  entityName: text('entity_name').notNull(),
  gameSlug: text('game_slug'),
  action: text('action').notNull().default('update'), // update | create | report_error
  groupKey: text('group_key').notNull(),
  baseSnapshot: jsonb('base_snapshot')
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),
  proposedChanges: jsonb('proposed_changes')
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),
  proofUrl: text('proof_url').notNull(),
  note: text('note'),
  submitterHandle: text('submitter_handle').notNull(),
  submitterContact: text('submitter_contact'),
  submitterIpHash: text('submitter_ip_hash'),
  status: text('status').notNull().default('pending'), // pending | approved | rejected
  reviewedByEmail: text('reviewed_by_email'),
  reviewNote: text('review_note'),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})
