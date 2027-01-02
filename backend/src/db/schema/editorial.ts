import {
  sqliteTable,
  text,
  integer,
  index,
} from 'drizzle-orm/sqlite-core'
import { games, teams, players } from './esports'
import { tournaments } from './tournaments'
import { defaultNow, defaultUuid, isoTimestamp } from './helpers'

export const articles = sqliteTable('articles', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  excerpt: text('excerpt').notNull(),
  contentMarkdown: text('content_markdown').notNull(),
  coverImageUrl: text('cover_image_url'),
  category: text('category').notNull().default('News'),
  tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
  gameId: text('game_id').references(() => games.id, { onDelete: 'set null' }),
  tournamentId: text('tournament_id').references(() => tournaments.id, {
    onDelete: 'set null',
  }),
  authorName: text('author_name').notNull().default('EsportsTalks Desk'),
  isEditorsPick: integer('is_editors_pick', { mode: 'boolean' }).notNull().default(false),
  status: text('status').notNull().default('published'), // draft | pending_review | scheduled | published
  viewCount: integer('view_count').notNull().default(0),
  publishedAt: isoTimestamp('published_at')
    .notNull()
    .$defaultFn(defaultNow),
  updatedAt: isoTimestamp('updated_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  index('articles_game_status_idx').on(t.gameId, t.status),
])

export const rankingsSnapshots = sqliteTable('rankings_snapshots', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  gameId: text('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  boardType: text('board_type').notNull().default('teams'),
  circuitName: text('circuit_name').notNull().default('ET Power Index'),
  snapshotLabel: text('snapshot_label').notNull(),
  nextDecayAt: isoTimestamp('next_decay_at'),
  decayPercent: integer('decay_percent').default(75),
  isLatest: integer('is_latest', { mode: 'boolean' }).notNull().default(true),
  publishedAt: isoTimestamp('published_at')
    .notNull()
    .$defaultFn(defaultNow),
})

export const rankingEntries = sqliteTable('ranking_entries', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  snapshotId: text('snapshot_id')
    .notNull()
    .references(() => rankingsSnapshots.id, { onDelete: 'cascade' }),
  teamId: text('team_id').references(() => teams.id, { onDelete: 'cascade' }),
  playerId: text('player_id').references(() => players.id, {
    onDelete: 'cascade',
  }),
  rank: integer('rank').notNull(),
  previousRank: integer('previous_rank'),
  points: integer('points').notNull().default(0),
  eventsCount: integer('events_count').notNull().default(0),
})

export const pickemContests = sqliteTable('pickem_contests', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  tournamentId: text('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status').notNull().default('open'),
  locksAt: isoTimestamp('locks_at').notNull(),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})

export const pickemPicks = sqliteTable('pickem_picks', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  contestId: text('contest_id')
    .notNull()
    .references(() => pickemContests.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull(),
  userDisplayName: text('user_display_name').notNull(),
  predictedWinnerTeamId: text('predicted_winner_team_id').references(
    () => teams.id,
    { onDelete: 'set null' }
  ),
  predictedMvpPlayerId: text('predicted_mvp_player_id').references(
    () => players.id,
    { onDelete: 'set null' }
  ),
  score: integer('score').notNull().default(0),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})

export const liveStreams = sqliteTable('live_streams', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  tournamentId: text('tournament_id').references(() => tournaments.id, {
    onDelete: 'cascade',
  }),
  title: text('title').notNull(),
  platform: text('platform').notNull().default('youtube'),
  channelName: text('channel_name').notNull(),
  embedUrl: text('embed_url').notNull(),
  streamUrl: text('stream_url').notNull(),
  isOfficial: integer('is_official', { mode: 'boolean' }).notNull().default(true),
  isLive: integer('is_live', { mode: 'boolean' }).notNull().default(true),
  currentViewers: integer('current_viewers').notNull().default(0),
  peakViewers: integer('peak_viewers').notNull().default(0),
  updatedAt: isoTimestamp('updated_at')
    .notNull()
    .$defaultFn(defaultNow),
})

/**
 * RBAC Team Members (Super Admin + 5-6 editors/writers).
 */
export const adminUsers = sqliteTable('admin_users', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  authUserId: text('auth_user_id'),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  publicName: text('public_name'),
  passwordHash: text('password_hash'),
  inviteToken: text('invite_token'),
  inviteExpiresAt: isoTimestamp('invite_expires_at'),
  role: text('role').notNull().default('game_editor'), // super_admin | managing_editor | stats_lead | game_editor | contributor | writer
  avatarUrl: text('avatar_url'),
  bannerUrl: text('banner_url'),
  bio: text('bio'),
  pronouns: text('pronouns'),
  customStatus: text('custom_status'),
  socials: text('socials', { mode: 'json' }).$type<Record<string, string>>().notNull().default({}),
  assignedGameIds: text('assigned_game_ids', { mode: 'json' }).$type<string[]>().notNull().default([]),
  allGamesAccess: integer('all_games_access', { mode: 'boolean' }).notNull().default(false),
  customPermissions: text('custom_permissions', { mode: 'json' }).$type<string[]>().notNull().default([]),
  revokedPermissions: text('revoked_permissions', { mode: 'json' }).$type<string[]>().notNull().default([]),
  canPublishDirectly: integer('can_publish_directly', { mode: 'boolean' }).notNull().default(true),
  requireApproval: integer('require_approval', { mode: 'boolean' }).notNull().default(false),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  sessionVersion: integer('session_version').notNull().default(1),
  totpSecret: text('totp_secret'),
  totpEnabled: integer('totp_enabled', { mode: 'boolean' }).notNull().default(false),
  totpBackupCodes: text('totp_backup_codes', { mode: 'json' }).$type<string[]>(),
  failedLoginAttempts: integer('failed_login_attempts').notNull().default(0),
  lockedUntil: isoTimestamp('locked_until'),
  lastLoginAt: isoTimestamp('last_login_at'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})

export const reviewQueue = sqliteTable('review_queue', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  submittedById: text('submitted_by_id').references(() => adminUsers.id, {
    onDelete: 'set null',
  }),
  submittedByEmail: text('submitted_by_email').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  action: text('action').notNull().default('create'),
  payload: text('payload', { mode: 'json' }).$type<Record<string, unknown>>().notNull().default({}),
  sourceUrl: text('source_url'),
  status: text('status').notNull().default('pending'), // pending | approved | returned | rejected | withdrawn
  reviewedByEmail: text('reviewed_by_email'),
  reviewNote: text('review_note'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
  reviewedAt: isoTimestamp('reviewed_at'),
})

/**
 * Super Admin configurable automated CMS alert rules (toggleable presets & future triggers).
 */
export const cmsAlertRules = sqliteTable('cms_alert_rules', {
  ruleKey: text('rule_key').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull().default('automation'),
  isEnabled: integer('is_enabled', { mode: 'boolean' }).notNull().default(false),
  config: text('config', { mode: 'json' }).$type<Record<string, unknown>>().notNull().default({}),
  updatedByEmail: text('updated_by_email'),
  lastTriggeredAt: isoTimestamp('last_triggered_at'),
  updatedAt: isoTimestamp('updated_at')
    .notNull()
    .$defaultFn(defaultNow),
})

/**
 * Super Admin broadcast / targeted alert campaigns (audit & revoke history).
 */
export const cmsAlertCampaigns = sqliteTable('cms_alert_campaigns', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  senderEmail: text('sender_email').notNull(),
  audienceType: text('audience_type').notNull().default('all'), // all | users | role
  targetEmails: text('target_emails', { mode: 'json' }).$type<string[]>().notNull().default([]),
  targetRole: text('target_role'),
  category: text('category').notNull().default('announcement'),
  severity: text('severity').notNull().default('info'), // info | success | warning | critical
  title: text('title').notNull(),
  message: text('message').notNull(),
  actionUrl: text('action_url'),
  actionLabel: text('action_label'),
  recipientCount: integer('recipient_count').notNull().default(0),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})

/**
 * Per-user CMS inbox notifications (returned tasks, approvals, reminders, and admin alerts).
 */
export const cmsNotifications = sqliteTable('cms_notifications', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  campaignId: text('campaign_id').references(() => cmsAlertCampaigns.id, {
    onDelete: 'cascade',
  }),
  recipientUserId: text('recipient_user_id').references(() => adminUsers.id, {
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
  metadata: text('metadata', { mode: 'json' }).$type<Record<string, unknown>>().notNull().default({}),
  isRead: integer('is_read', { mode: 'boolean' }).notNull().default(false),
  readAt: isoTimestamp('read_at'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})

export const auditLogs = sqliteTable('audit_logs', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  actorId: text('actor_id').references(() => adminUsers.id, {
    onDelete: 'set null',
  }),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  beforeData: text('before_data', { mode: 'json' }).$type<Record<string, unknown> | null>(),
  afterData: text('after_data', { mode: 'json' }).$type<Record<string, unknown> | null>(),
  details: text('details', { mode: 'json' }).$type<Record<string, unknown>>().notNull().default({}),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})

export const contributorApplications = sqliteTable('contributor_applications', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  discordHandle: text('discord_handle'),
  socialOrPortfolioUrl: text('social_or_portfolio_url'),
  country: text('country').notNull().default('India'),
  requestedRole: text('requested_role').notNull().default('contributor'),
  contributionFocus: text('contribution_focus', { mode: 'json' })
    .$type<string[]>()
    .notNull()
    .default([]),
  targetGameIds: text('target_game_ids', { mode: 'json' })
    .$type<string[]>()
    .notNull()
    .default([]),
  allGamesRequested: integer('all_games_requested', { mode: 'boolean' }).notNull().default(false),
  targetOrgsNote: text('target_orgs_note'),
  pitchSummary: text('pitch_summary').notNull(),
  experienceLevel: text('experience_level').notNull().default('community'),
  weeklyHours: text('weekly_hours'),
  sampleProofLinks: text('sample_proof_links', { mode: 'json' })
    .$type<string[]>()
    .notNull()
    .default([]),
  status: text('status').notNull().default('pending'), // pending | shortlisted | approved | rejected
  reviewedByEmail: text('reviewed_by_email'),
  reviewNote: text('review_note'),
  provisionedAdminId: text('provisioned_admin_id').references(() => adminUsers.id, {
    onDelete: 'set null',
  }),
  reviewedAt: isoTimestamp('reviewed_at'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})

/**
 * Public crowdsourced data submissions ("Suggest Edit / Add Missing Data").
 * Anyone on the public website can submit structured field diffs with proof URLs;
 * CMS reviewers inspect diffs + conflict checks and 1-click merge.
 */
export const communitySubmissions = sqliteTable('community_submissions', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  trackingCode: text('tracking_code').notNull().unique(),
  entityType: text('entity_type').notNull(), // player | org | team | tournament | transfer
  entityId: text('entity_id'),
  entitySlug: text('entity_slug'),
  entityName: text('entity_name').notNull(),
  gameSlug: text('game_slug'),
  action: text('action').notNull().default('update'), // update | create | report_error
  groupKey: text('group_key').notNull(),
  baseSnapshot: text('base_snapshot', { mode: 'json' })
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),
  proposedChanges: text('proposed_changes', { mode: 'json' })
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
  reviewedAt: isoTimestamp('reviewed_at'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})
