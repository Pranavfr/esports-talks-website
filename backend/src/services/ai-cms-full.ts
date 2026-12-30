import { eq } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import { mediaAssets, pages } from '../db/schema/index'
import { deleteMediaObject } from '../storage/r2'
import { assertPermission, hasPermission, type AdminActor } from './rbac'
import { getAlertsAdminDashboard, sendCmsAlertCampaign } from './activity-alerts'
import {
  addManualTenure,
  addPlayerTournamentStat,
  archiveEntity,
  deleteArticle,
  deleteCreator,
  deleteGame,
  deleteLiveStream,
  deleteNavigationItem,
  deleteOrg,
  deletePage,
  deletePlayer,
  deleteRankingSnapshot,
  deleteTeam,
  deleteTournament,
  deleteTournamentMatch,
  deleteTournamentStage,
  deleteTournamentTier,
  deleteTransfer,
  endPlayerTenure,
  findDuplicateCandidates,
  getTeamActivitySummary,
  listAdminUsers,
  listArchivedEntities,
  listAuditLogs,
  listContributorApplications,
  listNavigationItemsAll,
  listReviewQueue,
  massSaveTournamentDesk,
  processContributorApplication,
  processReviewQueueItem,
  recordMediaDeleteAudit,
  removeCreatorFromOrg,
  removeTournamentParticipant,
  savePageWithRbac,
  syncOrgDivisions,
  toggleEntityVerified,
  toggleTournamentLock,
  upsertAdminUser,
  upsertNavigationItem,
} from './cms-ops'
import {
  listCommunitySubmissions,
  reviewCommunitySubmission,
} from './community-submissions'
import { deleteCodexCategory, deleteCodexEntry } from './codex-ops'
import {
  adjustPredictorCoins,
  createCmsPickemContest,
  createCmsRewardItem,
  deleteCmsPickemContest,
  getCmsPickemDashboard,
  lockCmsPickemContest,
  reopenCmsPickemContest,
  resolveCmsRedeemRequest,
  setPredictorBanStatus,
  settleCmsPickemContest,
  updateCmsRewardItem,
  voidCmsPickemContest,
} from './pickem'

export const AI_EXTRA_MCP_TOOLS = [
  // ---- Archive, Verify, Lock & Hard Delete ----
  {
    name: 'archive_entity',
    description: 'Soft-archive or restore an org, team, player, creator, tournament, or codex_entry.',
    inputSchema: {
      type: 'object',
      required: ['entityType', 'id', 'archived'],
      properties: {
        entityType: {
          type: 'string',
          enum: ['org', 'team', 'player', 'creator', 'tournament', 'codex_entry'],
        },
        id: { type: 'string' },
        archived: { type: 'boolean', description: 'true to archive, false to restore' },
      },
    },
  },
  {
    name: 'list_archived_entities',
    description: 'List soft-archived entities across orgs, teams, players, creators, tournaments, and codex.',
    inputSchema: {
      type: 'object',
      properties: {
        entityType: {
          type: 'string',
          enum: ['org', 'team', 'player', 'creator', 'tournament', 'codex_entry'],
        },
      },
    },
  },
  {
    name: 'delete_entity',
    description: 'Permanently delete a CMS record (STRICTLY requires hard_delete permission).',
    inputSchema: {
      type: 'object',
      required: ['entityType', 'id'],
      properties: {
        entityType: {
          type: 'string',
          enum: [
            'org',
            'team',
            'player',
            'creator',
            'tournament',
            'tournament_stage',
            'tournament_match',
            'transfer',
            'article',
            'ranking_snapshot',
            'live_stream',
            'codex_category',
            'codex_entry',
            'game',
            'tier',
          ],
        },
        id: { type: 'string' },
      },
    },
  },
  {
    name: 'toggle_entity_verified',
    description: 'Toggle verified badge / lock on an org or player (requires lock_verified permission).',
    inputSchema: {
      type: 'object',
      required: ['entityType', 'id', 'isVerified'],
      properties: {
        entityType: { type: 'string', enum: ['org', 'player'] },
        id: { type: 'string' },
        isVerified: { type: 'boolean' },
      },
    },
  },
  {
    name: 'toggle_tournament_lock',
    description: 'Lock or unlock a verified tournament (requires lock_verified permission).',
    inputSchema: {
      type: 'object',
      required: ['tournamentId', 'locked'],
      properties: {
        tournamentId: { type: 'string' },
        locked: { type: 'boolean' },
      },
    },
  },
  {
    name: 'remove_tournament_team',
    description: 'Remove a participating team from a tournament.',
    inputSchema: {
      type: 'object',
      required: ['tournamentId', 'teamId'],
      properties: {
        tournamentId: { type: 'string' },
        teamId: { type: 'string' },
      },
    },
  },
  {
    name: 'delete_media_asset',
    description: 'Delete an uploaded image from Cloudflare R2 and media_assets (requires manage_media).',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string' },
      },
    },
  },

  // ---- Rosters, Tenures, Stats & Duplicates ----
  {
    name: 'add_manual_tenure',
    description: 'Add a historical or current roster tenure record for a player.',
    inputSchema: {
      type: 'object',
      required: ['playerId'],
      properties: {
        playerId: { type: 'string' },
        orgId: { type: 'string' },
        orgNameSnapshot: { type: 'string' },
        tenureType: { type: 'string' },
        rosterStatus: { type: 'string' },
        joinedAt: { type: 'string' },
        leftAt: { type: 'string' },
        isCurrent: { type: 'boolean' },
      },
    },
  },
  {
    name: 'end_player_tenure',
    description: 'End a player current tenure (moves them to free agent or updates left date).',
    inputSchema: {
      type: 'object',
      required: ['playerId'],
      properties: {
        playerId: { type: 'string' },
        tenureId: { type: 'string' },
        leftAt: { type: 'string' },
        reason: { type: 'string' },
      },
    },
  },
  {
    name: 'remove_creator_from_org',
    description: 'Detach a content creator from an organization.',
    inputSchema: {
      type: 'object',
      required: ['creatorId'],
      properties: {
        creatorId: { type: 'string' },
      },
    },
  },
  {
    name: 'sync_org_divisions',
    description: 'Sync or create game divisions under an organization.',
    inputSchema: {
      type: 'object',
      required: ['orgId', 'gameIds'],
      properties: {
        orgId: { type: 'string' },
        gameIds: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  {
    name: 'add_player_tournament_stat',
    description: 'Upsert a player stat summary row for a tournament.',
    inputSchema: {
      type: 'object',
      required: ['playerId', 'tournamentId'],
      properties: {
        playerId: { type: 'string' },
        tournamentId: { type: 'string' },
        teamId: { type: 'string' },
        matchesPlayed: { type: 'number' },
        elims: { type: 'number' },
        assists: { type: 'number' },
        damage: { type: 'number' },
        mvps: { type: 'number' },
      },
    },
  },
  {
    name: 'mass_save_tournament_desk',
    description: 'Bulk save tournament participant placements and player stat rows.',
    inputSchema: {
      type: 'object',
      required: ['tournamentId'],
      properties: {
        tournamentId: { type: 'string' },
        participants: { type: 'array', items: { type: 'object' } },
        playerStats: { type: 'array', items: { type: 'object' } },
      },
    },
  },
  {
    name: 'find_duplicates',
    description: 'Find duplicate candidate players, orgs, or games matching a search query.',
    inputSchema: {
      type: 'object',
      required: ['query'],
      properties: {
        entityType: { type: 'string', enum: ['player', 'org', 'game'] },
        query: { type: 'string' },
      },
    },
  },

  // ---- Review Queue, Community Submissions & Contributor Applications ----
  {
    name: 'list_review_queue',
    description: 'List pending CMS review queue items (requires review_queue permission).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'process_review_queue_item',
    description: 'Approve, reject, or return a review queue item (requires review_queue permission).',
    inputSchema: {
      type: 'object',
      required: ['id', 'decision'],
      properties: {
        id: { type: 'string' },
        decision: { type: 'string', enum: ['approved', 'rejected', 'returned'] },
        reviewNote: { type: 'string', description: 'Optional reviewer note.' },
        note: { type: 'string', description: 'Alias for reviewNote.' },
      },
    },
  },
  {
    name: 'list_community_submissions',
    description: 'List public community data edit submissions (requires review_queue permission).',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['pending', 'approved', 'rejected'] },
      },
    },
  },
  {
    name: 'review_community_submission',
    description: 'Approve or reject a community submission (requires review_queue permission).',
    inputSchema: {
      type: 'object',
      required: ['id', 'decision'],
      properties: {
        id: { type: 'string' },
        decision: { type: 'string', enum: ['approved', 'rejected'] },
        reviewerNote: { type: 'string' },
      },
    },
  },
  {
    name: 'list_contributor_applications',
    description: 'List contributor applications (requires manage_applications permission).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'process_contributor_application',
    description: 'Shortlist, approve, or reject a contributor application (requires manage_applications).',
    inputSchema: {
      type: 'object',
      required: ['id', 'status'],
      properties: {
        id: { type: 'string' },
        status: { type: 'string', enum: ['pending', 'shortlisted', 'approved', 'rejected'] },
        reviewNote: { type: 'string' },
      },
    },
  },

  // ---- Dynamic Pages & Navigation ----
  {
    name: 'list_pages',
    description: 'List all dynamic CMS pages (/p/[slug]).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'upsert_page',
    description: 'Create or update a dynamic CMS page (requires manage_pages or manage_site).',
    inputSchema: {
      type: 'object',
      required: ['slug', 'title'],
      properties: {
        id: { type: 'string' },
        slug: { type: 'string' },
        title: { type: 'string' },
        metaDescription: { type: 'string' },
        coverImageUrl: { type: 'string' },
        bodyMarkdown: { type: 'string' },
        isPublished: { type: 'boolean' },
      },
    },
  },
  {
    name: 'delete_page',
    description: 'Delete a dynamic CMS page (requires hard_delete).',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: { id: { type: 'string' } },
    },
  },
  {
    name: 'list_nav_items',
    description: 'List all CMS header/footer navigation items.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'upsert_nav_item',
    description: 'Create or update a navigation menu item (requires manage_site).',
    inputSchema: {
      type: 'object',
      required: ['label', 'href'],
      properties: {
        id: { type: 'string' },
        label: { type: 'string' },
        href: { type: 'string' },
        location: { type: 'string', enum: ['header', 'footer'] },
        badgeText: { type: 'string' },
        sortOrder: { type: 'number' },
        isVisible: { type: 'boolean' },
        openInNewTab: { type: 'boolean' },
      },
    },
  },
  {
    name: 'delete_nav_item',
    description: 'Delete a navigation menu item (requires manage_site).',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: { id: { type: 'string' } },
    },
  },

  // ---- Team & Roles, Audit Logs & Activity ----
  {
    name: 'list_admin_users',
    description: 'List CMS team members & roles (requires manage_users permission).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'upsert_admin_user',
    description:
      'Create or update a CMS team member / role / assigned games (requires manage_users). Omit password to auto-generate a secure 7-day magic setupUrl so the contributor creates their own password & profile on first login.',
    inputSchema: {
      type: 'object',
      required: ['email', 'role'],
      properties: {
        id: { type: 'string' },
        email: { type: 'string' },
        displayName: { type: 'string', description: 'Immutable username/handle (defaults to email prefix if omitted).' },
        publicName: { type: 'string', description: 'Optional public display name.' },
        role: { type: 'string' },
        assignedGameIds: { type: 'array', items: { type: 'string' }, description: 'Game UUIDs for game-scoped roles.' },
        allowedGames: { type: 'array', items: { type: 'string' }, description: 'Alias for assignedGameIds.' },
        allGamesAccess: { type: 'boolean' },
        customPermissions: { type: 'array', items: { type: 'string' } },
        permissions: { type: 'array', items: { type: 'string' }, description: 'Alias for customPermissions.' },
        isActive: { type: 'boolean' },
        password: { type: 'string', description: 'Optional. Omit to generate a secure first-time setupUrl link instead.' },
      },
    },
  },
  {
    name: 'list_audit_logs',
    description: 'Read recent CMS audit logs with optional entity, actor, and action filters (requires view_audit permission).',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Max rows (default 50, max 500)' },
        entityType: { type: 'string', description: 'Optional filter, e.g. player, org, tournament, match, codex_entry.' },
        entityId: { type: 'string', description: 'Optional entity UUID/ID filter.' },
        actorEmail: { type: 'string', description: 'Optional contributor email filter.' },
        action: { type: 'string', description: 'Optional action filter.' },
      },
    },
  },
  {
    name: 'get_team_activity',
    description: 'Read team activity summary over the last N days (requires view_audit).',
    inputSchema: {
      type: 'object',
      properties: {
        days: { type: 'number', description: 'Lookback days (default 7)' },
      },
    },
  },

  // ---- Predictions & ET Coins Economy (STRICTLY manage_predictions!) ----
  {
    name: 'get_predictions_dashboard',
    description: 'Fetch Predictions & ET Coins CMS dashboard (requires manage_predictions).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'create_prediction_contest',
    description: 'Create a prediction market/contest (requires manage_predictions).',
    inputSchema: {
      type: 'object',
      required: ['title', 'options'],
      properties: {
        tournamentId: { type: 'string' },
        gameId: { type: 'string' },
        title: { type: 'string' },
        questionType: { type: 'string' },
        mode: { type: 'string', enum: ['standard', 'jackpot'] },
        matchLabel: { type: 'string' },
        rewardCoins: { type: 'number' },
        minStake: { type: 'number' },
        maxStake: { type: 'number' },
        multiplier: { type: 'number' },
        locksAt: { type: 'string', description: 'ISO datetime string' },
        options: { type: 'array', items: { type: 'object' } },
      },
    },
  },
  {
    name: 'lock_prediction_contest',
    description: 'Lock an open prediction contest (requires manage_predictions).',
    inputSchema: {
      type: 'object',
      required: ['contestId'],
      properties: { contestId: { type: 'string' } },
    },
  },
  {
    name: 'reopen_prediction_contest',
    description: 'Reopen a locked prediction contest for N minutes (requires manage_predictions).',
    inputSchema: {
      type: 'object',
      required: ['contestId'],
      properties: {
        contestId: { type: 'string' },
        extendMinutes: { type: 'number' },
      },
    },
  },
  {
    name: 'settle_prediction_contest',
    description: 'Settle a prediction contest with winningOptionId (requires manage_predictions).',
    inputSchema: {
      type: 'object',
      required: ['contestId', 'winningOptionId'],
      properties: {
        contestId: { type: 'string' },
        winningOptionId: { type: 'string' },
      },
    },
  },
  {
    name: 'void_prediction_contest',
    description: 'Void a prediction contest and refund stakes (requires manage_predictions).',
    inputSchema: {
      type: 'object',
      required: ['contestId'],
      properties: { contestId: { type: 'string' } },
    },
  },
  {
    name: 'delete_prediction_contest',
    description: 'Delete a prediction contest with zero votes (requires manage_predictions).',
    inputSchema: {
      type: 'object',
      required: ['contestId'],
      properties: { contestId: { type: 'string' } },
    },
  },
  {
    name: 'upsert_reward_item',
    description: 'Create or update a redeemable reward store item (requires manage_predictions).',
    inputSchema: {
      type: 'object',
      properties: {
        rewardId: { type: 'string', description: 'Pass when updating an existing reward' },
        title: { type: 'string' },
        category: { type: 'string' },
        coinCost: { type: 'number' },
        description: { type: 'string' },
        stock: { type: 'number' },
        isActive: { type: 'boolean' },
      },
    },
  },
  {
    name: 'resolve_redeem_request',
    description: 'Fulfill or reject a pending reward redeem request (requires manage_predictions).',
    inputSchema: {
      type: 'object',
      required: ['requestId', 'status'],
      properties: {
        requestId: { type: 'string' },
        status: { type: 'string', enum: ['fulfilled', 'rejected'] },
        adminNote: { type: 'string' },
      },
    },
  },
  {
    name: 'adjust_predictor_coins',
    description: 'Credit or debit a predictor ET Coins wallet (requires manage_predictions).',
    inputSchema: {
      type: 'object',
      required: ['userId', 'amount', 'reason'],
      properties: {
        userId: { type: 'string' },
        amount: { type: 'number', description: 'Positive to credit, negative to debit' },
        reason: { type: 'string' },
      },
    },
  },
  {
    name: 'list_cms_alerts',
    description:
      'View CMS alert campaigns, automated alert rules, and active recipient list (Super Admin only).',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'send_cms_alert',
    description:
      'Send an in-CMS inbox alert/notification campaign to all active CMS users, a specific role group, or specific user emails (Super Admin only).',
    inputSchema: {
      type: 'object',
      required: ['audienceType', 'title', 'message'],
      properties: {
        audienceType: {
          type: 'string',
          enum: ['all', 'users', 'role'],
          description: 'Send to all active CMS users, selected emails, or a single role.',
        },
        targetEmails: {
          type: 'array',
          items: { type: 'string' },
          description: 'Required when audienceType is "users".',
        },
        targetRole: {
          type: 'string',
          description: 'Required when audienceType is "role" (e.g. contributor, game_editor).',
        },
        category: {
          type: 'string',
          description: 'Optional category label (default: announcement).',
        },
        severity: {
          type: 'string',
          enum: ['info', 'success', 'warning', 'critical'],
          description: 'Visual severity badge (default: info).',
        },
        title: { type: 'string', description: 'Short alert headline (2-140 chars).' },
        message: { type: 'string', description: 'Alert message body (2-2000 chars).' },
        actionUrl: { type: 'string', description: 'Optional relative CMS link (e.g. /tournaments).' },
        actionLabel: { type: 'string', description: 'Optional CTA button label.' },
      },
    },
  },
  {
    name: 'set_predictor_ban',
    description: 'Ban or unban a predictor account (requires manage_predictions).',
    inputSchema: {
      type: 'object',
      required: ['userId', 'isBanned'],
      properties: {
        userId: { type: 'string' },
        isBanned: { type: 'boolean' },
        banReason: { type: 'string' },
      },
    },
  },
]

export const AI_EXTRA_WRITE_TOOLS = new Set([
  'archive_entity',
  'delete_entity',
  'toggle_entity_verified',
  'toggle_tournament_lock',
  'remove_tournament_team',
  'delete_media_asset',
  'add_manual_tenure',
  'end_player_tenure',
  'remove_creator_from_org',
  'sync_org_divisions',
  'add_player_tournament_stat',
  'mass_save_tournament_desk',
  'process_review_queue_item',
  'review_community_submission',
  'process_contributor_application',
  'upsert_page',
  'delete_page',
  'upsert_nav_item',
  'delete_nav_item',
  'upsert_admin_user',
  'create_prediction_contest',
  'lock_prediction_contest',
  'reopen_prediction_contest',
  'settle_prediction_contest',
  'void_prediction_contest',
  'delete_prediction_contest',
  'upsert_reward_item',
  'resolve_redeem_request',
  'adjust_predictor_coins',
  'set_predictor_ban',
  'send_cms_alert',
])

export async function executeAiExtraMcpTool(
  actor: AdminActor,
  name: string,
  args: Record<string, unknown>
): Promise<{ handled: boolean; result?: unknown }> {
  switch (name) {
    case 'archive_entity':
      return {
        handled: true,
        result: await archiveEntity(actor, {
          entityType: args.entityType,
          id: args.id,
          restore:
            args.restore !== undefined
              ? Boolean(args.restore)
              : !Boolean(args.archived),
        }),
      }
    case 'list_archived_entities':
      return {
        handled: true,
        result: await listArchivedEntities(
          actor,
          args.entityType ? (String(args.entityType) as 'org' | 'team' | 'player' | 'creator' | 'tournament' | 'codex_entry') : undefined
        ),
      }
    case 'delete_entity': {
      assertPermission(actor, 'hard_delete')
      const et = String(args.entityType ?? '')
      const id = String(args.id ?? '')
      if (et === 'org') return { handled: true, result: await deleteOrg(actor, id) }
      if (et === 'team') return { handled: true, result: await deleteTeam(actor, id) }
      if (et === 'player') return { handled: true, result: await deletePlayer(actor, id) }
      if (et === 'creator') return { handled: true, result: await deleteCreator(actor, id) }
      if (et === 'tournament') return { handled: true, result: await deleteTournament(actor, id) }
      if (et === 'tournament_stage') return { handled: true, result: await deleteTournamentStage(actor, id) }
      if (et === 'tournament_match') return { handled: true, result: await deleteTournamentMatch(actor, id) }
      if (et === 'transfer') return { handled: true, result: await deleteTransfer(actor, id) }
      if (et === 'article') return { handled: true, result: await deleteArticle(actor, id) }
      if (et === 'ranking_snapshot') return { handled: true, result: await deleteRankingSnapshot(actor, id) }
      if (et === 'live_stream') return { handled: true, result: await deleteLiveStream(actor, id) }
      if (et === 'codex_category') return { handled: true, result: await deleteCodexCategory(actor, id) }
      if (et === 'codex_entry') return { handled: true, result: await deleteCodexEntry(actor, id) }
      if (et === 'game') return { handled: true, result: await deleteGame(actor, id) }
      if (et === 'tier') return { handled: true, result: await deleteTournamentTier(actor, id) }
      throw new Error(`Unsupported delete entityType: ${et}`)
    }
    case 'toggle_entity_verified':
      return { handled: true, result: await toggleEntityVerified(actor, args) }
    case 'toggle_tournament_lock':
      return {
        handled: true,
        result: await toggleTournamentLock(actor, String(args.tournamentId ?? ''), Boolean(args.locked)),
      }
    case 'remove_tournament_team':
      return {
        handled: true,
        result: await removeTournamentParticipant(actor, String(args.tournamentId ?? ''), String(args.teamId ?? '')),
      }
    case 'delete_media_asset': {
      assertPermission(actor, 'manage_media')
      const id = String(args.id ?? '')
      if (!isDatabaseConfigured()) throw new Error('Database not configured')
      const db = getDb()
      const [existing] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1)
      if (!existing) throw new Error('Media asset not found')
      await db.delete(mediaAssets).where(eq(mediaAssets.id, id))
      if (existing.key) {
        await deleteMediaObject(existing.key).catch(() => {})
      }
      await recordMediaDeleteAudit(actor, id)
      return { handled: true, result: { ok: true, id } }
    }
    case 'add_manual_tenure':
      return { handled: true, result: await addManualTenure(actor, args) }
    case 'end_player_tenure':
      return { handled: true, result: await endPlayerTenure(actor, args) }
    case 'remove_creator_from_org':
      return { handled: true, result: await removeCreatorFromOrg(actor, String(args.creatorId ?? '')) }
    case 'sync_org_divisions':
      return {
        handled: true,
        result: await syncOrgDivisions(actor, {
          orgId: String(args.orgId ?? ''),
          gameIds: Array.isArray(args.gameIds) ? args.gameIds.map(String) : [],
        }),
      }
    case 'add_player_tournament_stat':
      return { handled: true, result: await addPlayerTournamentStat(actor, args) }
    case 'mass_save_tournament_desk':
      return { handled: true, result: await massSaveTournamentDesk(actor, args) }
    case 'find_duplicates':
      return {
        handled: true,
        result: await findDuplicateCandidates(
          (args.entityType ? String(args.entityType) : 'player') as 'player' | 'org' | 'game',
          String(args.query ?? '')
        ),
      }
    case 'list_review_queue':
      assertPermission(actor, 'review_queue')
      return { handled: true, result: await listReviewQueue(actor) }
    case 'process_review_queue_item': {
      assertPermission(actor, 'review_queue')
      const rawDec = String(args.decision ?? args.status ?? '').trim().toLowerCase()
      const decision =
        rawDec === 'approve' || rawDec === 'approved'
          ? 'approved'
          : rawDec === 'return' || rawDec === 'returned'
            ? 'returned'
            : rawDec === 'reject' || rawDec === 'rejected'
              ? 'rejected'
              : rawDec
      const reviewNote = args.reviewNote ?? args.note
      return {
        handled: true,
        result: await processReviewQueueItem(actor, {
          id: String(args.id ?? ''),
          decision,
          reviewNote: reviewNote ? String(reviewNote) : undefined,
        }),
      }
    }
    case 'list_community_submissions':
      assertPermission(actor, 'review_queue')
      return {
        handled: true,
        result: await listCommunitySubmissions(
          actor,
          args.status ? (String(args.status) as 'pending' | 'approved' | 'rejected') : undefined
        ),
      }
    case 'review_community_submission':
      assertPermission(actor, 'review_queue')
      return {
        handled: true,
        result: await reviewCommunitySubmission(
          actor,
          String(args.id ?? ''),
          String(args.decision ?? 'rejected') as 'approved' | 'rejected',
          args.reviewerNote ? String(args.reviewerNote) : undefined
        ),
      }
    case 'list_contributor_applications':
      assertPermission(actor, 'manage_applications')
      return { handled: true, result: await listContributorApplications(actor) }
    case 'process_contributor_application': {
      assertPermission(actor, 'manage_applications')
      const decision = String(args.decision ?? args.status ?? 'shortlisted')
      const res = await processContributorApplication(actor, {
        ...args,
        id: String(args.id ?? ''),
        decision,
        reviewNote: args.reviewNote ?? args.reviewerNote ?? undefined,
        role: args.role ? String(args.role) : undefined,
        email: args.email ? String(args.email) : undefined,
        displayName: args.displayName ? String(args.displayName) : undefined,
        password: args.password ? String(args.password) : undefined,
      })
      if (decision === 'approved' && !args.password && res && typeof res === 'object') {
        const { createHash, randomBytes } = await import('node:crypto')
        const { getDb, isDatabaseConfigured } = await import('../db/client')
        const { adminUsers } = await import('../db/schema/index')
        const { eq } = await import('drizzle-orm')
        const { buildContributorWelcomeMessage } = await import('./onboarding-template')
        const { ROLE_DESCRIPTIONS } = await import('./rbac')
        const provId =
          'provisionedAdminId' in res && res.provisionedAdminId
            ? String(res.provisionedAdminId)
            : 'application' in res && res.application && typeof res.application === 'object' && 'provisionedAdminId' in res.application
              ? String((res.application as Record<string, unknown>).provisionedAdminId ?? '')
              : ''
        if (provId && isDatabaseConfigured()) {
          const db = getDb()
          const [acct] = await db.select().from(adminUsers).where(eq(adminUsers.id, provId)).limit(1)
          if (acct && !acct.passwordHash) {
            const rawToken = randomBytes(24).toString('hex')
            const tokenHash = createHash('sha256').update(rawToken).digest('hex')
            const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            await db
              .update(adminUsers)
              .set({ inviteToken: tokenHash, inviteExpiresAt: expires })
              .where(eq(adminUsers.id, acct.id))
            const setupUrl = `https://admin.esportstalks.com/login?invite=${rawToken}&email=${encodeURIComponent(acct.email)}`
            const roleLabel = ROLE_DESCRIPTIONS[acct.role as keyof typeof ROLE_DESCRIPTIONS]?.label ?? acct.role
            const onboarding = buildContributorWelcomeMessage({
              name: acct.publicName || acct.displayName,
              username: acct.displayName,
              cmsEmail: acct.email,
              roleLabel,
              setupUrl,
            })
            return { handled: true, result: { ...res, setupUrl, setupExpiresIn: '7 days', ...onboarding } }
          }
        }
      }
      return { handled: true, result: res }
    }
    case 'list_pages': {
      if (!isDatabaseConfigured()) return { handled: true, result: [] }
      const db = getDb()
      return { handled: true, result: await db.select().from(pages) }
    }
    case 'upsert_page':
      if (!hasPermission(actor, 'manage_pages') && !hasPermission(actor, 'manage_site')) {
        throw new Error('Forbidden: requires manage_pages or manage_site permission')
      }
      return {
        handled: true,
        result: await savePageWithRbac(actor, {
          slug: String(args.slug ?? ''),
          title: String(args.title ?? ''),
          metaDescription: args.metaDescription !== undefined ? String(args.metaDescription) : undefined,
          bodyMarkdown: args.bodyMarkdown !== undefined ? String(args.bodyMarkdown) : '',
          isPublished: args.isPublished !== undefined ? Boolean(args.isPublished) : true,
        }),
      }
    case 'delete_page':
      assertPermission(actor, 'hard_delete')
      return { handled: true, result: await deletePage(actor, String(args.id ?? '')) }
    case 'list_nav_items':
      return { handled: true, result: await listNavigationItemsAll() }
    case 'upsert_nav_item':
      assertPermission(actor, 'manage_site')
      return { handled: true, result: await upsertNavigationItem(actor, args) }
    case 'delete_nav_item':
      assertPermission(actor, 'manage_site')
      return { handled: true, result: await deleteNavigationItem(actor, String(args.id ?? '')) }
    case 'list_admin_users':
      assertPermission(actor, 'manage_users')
      return { handled: true, result: await listAdminUsers(actor) }
    case 'upsert_admin_user': {
      assertPermission(actor, 'manage_users')
      const email = String(args.email ?? '').trim().toLowerCase()
      const displayName =
        typeof args.displayName === 'string' && args.displayName.trim().length >= 2
          ? args.displayName.trim()
          : (email.split('@')[0] || 'contributor').slice(0, 80)
      const normalized = {
        ...args,
        email,
        displayName,
        assignedGameIds: Array.isArray(args.assignedGameIds)
          ? args.assignedGameIds
          : Array.isArray(args.allowedGames)
            ? args.allowedGames
            : [],
        customPermissions: Array.isArray(args.customPermissions)
          ? args.customPermissions
          : Array.isArray(args.permissions)
            ? args.permissions
            : [],
        revokedPermissions: Array.isArray(args.revokedPermissions) ? args.revokedPermissions : [],
      }
      const saved = await upsertAdminUser(actor, normalized)
      let setupUrl: string | null = null
      let onboarding: { publicProfileUrl: string; emailSubject: string; welcomeMessage: string } | null = null
      if (!args.password && saved && typeof saved === 'object' && 'id' in saved && saved.id) {
        const { createHash, randomBytes } = await import('node:crypto')
        const { getDb, isDatabaseConfigured } = await import('../db/client')
        const { adminUsers } = await import('../db/schema/index')
        const { eq } = await import('drizzle-orm')
        const { buildContributorWelcomeMessage } = await import('./onboarding-template')
        const { ROLE_DESCRIPTIONS } = await import('./rbac')
        if (isDatabaseConfigured()) {
          const db = getDb()
          const [current] = await db
            .select({ passwordHash: adminUsers.passwordHash, publicName: adminUsers.publicName })
            .from(adminUsers)
            .where(eq(adminUsers.id, String(saved.id)))
            .limit(1)
          if (!current?.passwordHash) {
            const rawToken = randomBytes(24).toString('hex')
            const tokenHash = createHash('sha256').update(rawToken).digest('hex')
            const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            await db
              .update(adminUsers)
              .set({ inviteToken: tokenHash, inviteExpiresAt: expires })
              .where(eq(adminUsers.id, String(saved.id)))
            setupUrl = `https://admin.esportstalks.com/login?invite=${rawToken}&email=${encodeURIComponent(email)}`
            const roleKey = String(args.role ?? 'contributor') as keyof typeof ROLE_DESCRIPTIONS
            const roleLabel = ROLE_DESCRIPTIONS[roleKey]?.label ?? roleKey
            onboarding = buildContributorWelcomeMessage({
              name: current?.publicName || displayName,
              username: displayName,
              cmsEmail: email,
              roleLabel,
              setupUrl,
            })
          }
        }
      }
      return {
        handled: true,
        result: {
          ...saved,
          ...(setupUrl ? { setupUrl, setupExpiresIn: '7 days' } : {}),
          ...(onboarding ?? {}),
        },
      }
    }
    case 'list_audit_logs':
      assertPermission(actor, 'view_audit')
      return {
        handled: true,
        result: await listAuditLogs(actor, args.limit ? Number(args.limit) : 50, {
          entityType: args.entityType ? String(args.entityType) : undefined,
          entityId: args.entityId ? String(args.entityId) : undefined,
          actorEmail: args.actorEmail ? String(args.actorEmail) : undefined,
          action: args.action ? String(args.action) : undefined,
        }),
      }
    case 'get_team_activity':
      assertPermission(actor, 'view_audit')
      return { handled: true, result: await getTeamActivitySummary(args.days ? Number(args.days) : 7) }

    // ---- Predictions & ET Coins Economy (STRICTLY manage_predictions) ----
    case 'get_predictions_dashboard':
      assertPermission(actor, 'manage_predictions')
      return { handled: true, result: await getCmsPickemDashboard() }
    case 'create_prediction_contest':
      assertPermission(actor, 'manage_predictions')
      return {
        handled: true,
        result: await createCmsPickemContest(
          {
            tournamentId: (args.tournamentId as string | null) ?? null,
            gameId: (args.gameId as string | null) ?? null,
            title: String(args.title ?? ''),
            questionType: String(args.questionType ?? 'custom'),
            mode: args.mode === 'jackpot' ? 'jackpot' : 'standard',
            matchLabel: (args.matchLabel as string | null) ?? null,
            rewardCoins: Number(args.rewardCoins ?? 100),
            minStake: Number(args.minStake ?? 50),
            maxStake: Number(args.maxStake ?? 500),
            multiplier: Number(args.multiplier ?? 2),
            locksAt: String(args.locksAt ?? new Date(Date.now() + 3600_000).toISOString()),
            options: Array.isArray(args.options)
              ? (args.options as {
                  label: string
                  sublabel?: string | null
                  logoUrl?: string | null
                  teamId?: string | null
                  playerId?: string | null
                }[])
              : [],
          },
          actor
        ),
      }
    case 'lock_prediction_contest':
      assertPermission(actor, 'manage_predictions')
      return { handled: true, result: await lockCmsPickemContest(String(args.contestId ?? ''), actor) }
    case 'reopen_prediction_contest':
      assertPermission(actor, 'manage_predictions')
      return {
        handled: true,
        result: await reopenCmsPickemContest(
          String(args.contestId ?? ''),
          Number(args.extendMinutes ?? 15),
          actor
        ),
      }
    case 'settle_prediction_contest':
      assertPermission(actor, 'manage_predictions')
      return {
        handled: true,
        result: await settleCmsPickemContest(
          String(args.contestId ?? ''),
          String(args.winningOptionId ?? ''),
          actor
        ),
      }
    case 'void_prediction_contest':
      assertPermission(actor, 'manage_predictions')
      return { handled: true, result: await voidCmsPickemContest(String(args.contestId ?? ''), actor) }
    case 'delete_prediction_contest':
      assertPermission(actor, 'manage_predictions')
      return { handled: true, result: await deleteCmsPickemContest(String(args.contestId ?? ''), actor) }
    case 'upsert_reward_item':
      assertPermission(actor, 'manage_predictions')
      if (args.rewardId) {
        return {
          handled: true,
          result: await updateCmsRewardItem(
            String(args.rewardId),
            {
              title: args.title !== undefined ? String(args.title) : undefined,
              category: args.category !== undefined ? String(args.category) : undefined,
              coinCost: args.coinCost !== undefined ? Number(args.coinCost) : undefined,
              description: args.description !== undefined ? (args.description as string | null) : undefined,
              stock:
                args.stock === null ? null : args.stock !== undefined ? Number(args.stock) : undefined,
              isActive: args.isActive !== undefined ? Boolean(args.isActive) : undefined,
            },
            actor
          ),
        }
      }
      return {
        handled: true,
        result: await createCmsRewardItem(
          {
            title: String(args.title ?? ''),
            category: String(args.category ?? 'voucher'),
            coinCost: Number(args.coinCost ?? 1000),
            description: (args.description as string | null) ?? null,
            stock: args.stock !== undefined && args.stock !== null ? Number(args.stock) : null,
          },
          actor
        ),
      }
    case 'resolve_redeem_request': {
      assertPermission(actor, 'manage_predictions')
      const status = String(args.status ?? '')
      if (status !== 'fulfilled' && status !== 'rejected') {
        throw new Error('status must be "fulfilled" or "rejected"')
      }
      return {
        handled: true,
        result: await resolveCmsRedeemRequest(
          String(args.requestId ?? ''),
          status,
          (args.adminNote as string | null) ?? null,
          actor
        ),
      }
    }
    case 'adjust_predictor_coins':
      assertPermission(actor, 'manage_predictions')
      return {
        handled: true,
        result: await adjustPredictorCoins(
          String(args.userId ?? ''),
          Number(args.amount ?? 0),
          String(args.reason ?? ''),
          actor
        ),
      }
    case 'list_cms_alerts':
      return {
        handled: true,
        result: await getAlertsAdminDashboard(actor),
      }
    case 'send_cms_alert':
      return {
        handled: true,
        result: await sendCmsAlertCampaign(actor, {
          audienceType: args.audienceType,
          targetEmails: Array.isArray(args.targetEmails) ? args.targetEmails : [],
          targetRole: args.targetRole ? String(args.targetRole) : undefined,
          category: args.category ? String(args.category) : 'announcement',
          severity: args.severity ? String(args.severity) : 'info',
          title: String(args.title ?? ''),
          message: String(args.message ?? ''),
          actionUrl: args.actionUrl ? String(args.actionUrl) : undefined,
          actionLabel: args.actionLabel ? String(args.actionLabel) : undefined,
        }),
      }
    case 'set_predictor_ban':
      assertPermission(actor, 'manage_predictions')
      return {
        handled: true,
        result: await setPredictorBanStatus(
          String(args.userId ?? ''),
          Boolean(args.isBanned),
          (args.banReason as string | null) ?? null,
          actor
        ),
      }

    default:
      return { handled: false }
  }
}
