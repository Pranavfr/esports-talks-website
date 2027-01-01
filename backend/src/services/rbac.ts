export type AdminRole =
  | 'super_admin'
  | 'team_coordinator'
  | 'managing_editor'
  | 'stats_lead'
  | 'predictions_manager'
  | 'ewc_director'
  | 'game_lead'
  | 'game_reviewer'
  | 'game_editor'
  | 'tournament_scorer'
  | 'rostermania_editor'
  | 'codex_editor'
  | 'media_curator'
  | 'contributor'
  | 'writer'

export const ROLE_LEVELS: Record<AdminRole, number> = {
  super_admin: 100,
  managing_editor: 80,
  stats_lead: 80,
  team_coordinator: 80,
  game_lead: 70,
  game_reviewer: 60,
  predictions_manager: 60,
  ewc_director: 60,
  game_editor: 40,
  tournament_scorer: 40,
  rostermania_editor: 40,
  codex_editor: 40,
  media_curator: 40,
  writer: 40,
  contributor: 20,
}

export function getRoleLevel(role: string): number {
  return ROLE_LEVELS[role as AdminRole] ?? 0
}

export function canManageRole(actorRole: string, targetRole: string): boolean {
  if (actorRole === 'super_admin') return true
  return getRoleLevel(actorRole) > getRoleLevel(targetRole)
}

export const GAME_SCOPED_ROLES: AdminRole[] = [
  'game_lead',
  'game_reviewer',
  'game_editor',
  'tournament_scorer',
  'rostermania_editor',
  'codex_editor',
  'contributor',
]

export const COORDINATOR_MANAGED_ROLES: AdminRole[] = [
  'contributor',
  'tournament_scorer',
  'rostermania_editor',
  'codex_editor',
  'media_curator',
  'writer',
]

export const GAME_LEAD_MANAGED_ROLES: AdminRole[] = [
  'game_reviewer',
  'game_editor',
  'tournament_scorer',
  'rostermania_editor',
  'codex_editor',
  'media_curator',
  'contributor',
  'writer',
]

export const GAME_LEAD_FORBIDDEN_PERMISSIONS: CmsPermission[] = [
  'hard_delete',
  'manage_site',
  'manage_pages',
  'manage_ai_keys',
  'manage_games',
  'manage_applications',
]

export const COORDINATOR_FORBIDDEN_PERMISSIONS: CmsPermission[] = [
  'hard_delete',
  'manage_site',
  'manage_pages',
  'manage_users',
  'manage_applications',
  'manage_ai_keys',
  'manage_ewc',
  'lock_verified',
  'manage_games',
  'review_queue',
  'review_community_edits',
]

export function isGameScopedRole(role: string): boolean {
  return GAME_SCOPED_ROLES.includes(role as AdminRole)
}

export type CmsPermission =
  | 'manage_games'
  | 'manage_codex'
  | 'manage_tiers'
  | 'manage_orgs'
  | 'manage_teams'
  | 'manage_players'
  | 'manage_creators'
  | 'manage_tournaments'
  | 'manage_predictions'
  | 'manage_player_stats'
  | 'lock_verified'
  | 'manage_rankings'
  | 'manage_streams'
  | 'manage_media'
  | 'manage_articles'
  | 'manage_pages'
  | 'publish_articles'
  | 'manage_site'
  | 'manage_users'
  | 'manage_applications'
  | 'archive_entity'
  | 'hard_delete'
  | 'view_audit'
  | 'review_queue'
  | 'manage_ewc'
  | 'manage_ai_keys'
  | 'review_community_edits'
  | 'send_alerts'
  | 'view_team_analytics'

export const ALL_CMS_PERMISSIONS: CmsPermission[] = [
  'manage_games',
  'manage_codex',
  'manage_tiers',
  'manage_orgs',
  'manage_teams',
  'manage_players',
  'manage_creators',
  'manage_tournaments',
  'manage_predictions',
  'manage_player_stats',
  'lock_verified',
  'manage_rankings',
  'manage_ewc',
  'manage_streams',
  'manage_media',
  'manage_articles',
  'manage_pages',
  'publish_articles',
  'manage_site',
  'manage_users',
  'manage_ai_keys',
  'manage_applications',
  'archive_entity',
  'hard_delete',
  'view_audit',
  'view_team_analytics',
  'send_alerts',
  'review_queue',
  'review_community_edits',
]

export const PERMISSION_METADATA: Record<
  CmsPermission,
  {
    label: string
    group: 'Esports' | 'Stats' | 'Editorial' | 'Admin'
    description: string
  }
> = {
  manage_games: {
    label: 'Games & Points Engines',
    group: 'Esports',
    description: 'Create and edit game titles, roles schemas, maps, and scoring rules.',
  },
  manage_codex: {
    label: 'Game Codex & Wiki Encyclopedia',
    group: 'Esports',
    description: 'Manage weapons, vehicles, throwables, agents, items, maps, and custom game schemas.',
  },
  manage_tiers: {
    label: 'Tournament Tiers',
    group: 'Esports',
    description: 'Create and update S-Tier, Tier-1, Tier-2, Tier-3 taxonomies.',
  },
  manage_orgs: {
    label: 'Organizations & Aliases',
    group: 'Esports',
    description: 'Create and edit esports organizations, branding, socials, and aliases.',
  },
  manage_teams: {
    label: 'Teams & Game Rosters',
    group: 'Esports',
    description: 'Create and manage game-specific rosters under organizations.',
  },
  manage_players: {
    label: 'Players & Transfers (Rostermania)',
    group: 'Esports',
    description: 'Create players, switch orgs with proof, and edit career history.',
  },
  manage_creators: {
    label: 'Org Content Creators & Streamers',
    group: 'Esports',
    description: 'Add and manage YouTubers, streamers, creators, coaches, and casters under orgs.',
  },
  manage_tournaments: {
    label: 'Tournaments & Participants',
    group: 'Stats',
    description: 'Create tournaments and link competing orgs and rosters.',
  },
  manage_predictions: {
    label: 'Predictions & ET Coins',
    group: 'Editorial',
    description:
      'Manage pick\'em contests, settle/void markets, rewards store, redeem requests, and predictor accounts.',
  },
  manage_player_stats: {
    label: 'Match & Tournament Stats',
    group: 'Stats',
    description: 'Mass-update kills, placements, prizes, and career baselines.',
  },
  lock_verified: {
    label: 'Lock Verified Tournaments',
    group: 'Stats',
    description: 'Seal verified tournaments against downstream edits.',
  },
  manage_rankings: {
    label: 'Official & ET Power Rankings',
    group: 'Stats',
    description: 'Publish and update team/player ranking snapshots per game.',
  },
  manage_streams: {
    label: 'Live Broadcast Streams',
    group: 'Stats',
    description: 'Add and toggle official tournament live streams.',
  },
  manage_media: {
    label: 'Media Library (R2 Assets)',
    group: 'Editorial',
    description: 'Upload, organize, and remove images in Cloudflare R2 Media Library.',
  },
  manage_articles: {
    label: 'Newsroom Articles',
    group: 'Editorial',
    description: 'Create and edit newsroom articles and transfer reports.',
  },
  manage_pages: {
    label: 'Dynamic Pages (/p/[slug])',
    group: 'Editorial',
    description: 'Create and edit standalone Markdown pages served at /p/[slug].',
  },
  publish_articles: {
    label: 'Publish Content Directly',
    group: 'Editorial',
    description: 'Publish articles and pages live without waiting in review queue.',
  },
  manage_site: {
    label: 'Site, Nav & Social Settings',
    group: 'Admin',
    description: 'Edit site hero, ticker, header/footer navigation links, and socials.',
  },
  manage_users: {
    label: 'Manage CMS Team & Passwords',
    group: 'Admin',
    description: 'Create/edit admins, reset individual passwords, and configure RBAC.',
  },
  manage_applications: {
    label: 'Contributor Inbox (Applications)',
    group: 'Editorial',
    description: 'Review public contributor applications, shortlist or decline applicants, and triage onboarding.',
  },
  archive_entity: {
    label: 'Archive Entities',
    group: 'Admin',
    description: 'Soft-archive obsolete orgs, teams, players, creators, or tournaments.',
  },
  hard_delete: {
    label: 'Permanent Delete',
    group: 'Admin',
    description: 'Permanently delete database records.',
  },
  view_audit: {
    label: 'Audit Logs',
    group: 'Admin',
    description: 'Inspect complete CMS activity and mutation audit trails.',
  },
  review_queue: {
    label: 'Review & Approval Queue',
    group: 'Editorial',
    description: 'Approve or reject draft submissions from restricted editors/writers.',
  },
  manage_ewc: {
    label: 'Esports World Cup (EWC) Hub',
    group: 'Stats',
    description: 'Tag tournaments as EWC, set qualification paths, and override Club Championship points.',
  },
  manage_ai_keys: {
    label: 'MCP AI Keys & Rate Limits',
    group: 'Admin',
    description: 'Create, revoke, and tune per-key MCP rate limits for AI connectors.',
  },
  review_community_edits: {
    label: 'Community Discrepancy Reviews',
    group: 'Editorial',
    description: 'Triage and selectively merge public Suggest Edit / error reports independently of internal drafts.',
  },
  send_alerts: {
    label: 'Send CMS Broadcast Alerts',
    group: 'Admin',
    description: 'Send announcements and operational alerts to contributors and editors.',
  },
  view_team_analytics: {
    label: 'Team & MCP Usage Analytics',
    group: 'Admin',
    description: 'View contributor activity stats and MCP connector usage without modifying roles.',
  },
}

export interface AdminActor {
  id: string | null
  email: string
  displayName: string
  role: AdminRole
  assignedGameIds: string[]
  allGamesAccess?: boolean
  customPermissions?: CmsPermission[]
  revokedPermissions?: CmsPermission[]
  canPublishDirectly: boolean
  requireApproval?: boolean
}

export const ROLE_PERMISSIONS: Record<AdminRole, CmsPermission[]> = {
  super_admin: ALL_CMS_PERMISSIONS,
  team_coordinator: ['manage_users', 'manage_applications', 'view_audit', 'view_team_analytics', 'send_alerts'],
  managing_editor: [
    'manage_games',
    'manage_codex',
    'manage_tiers',
    'manage_orgs',
    'manage_teams',
    'manage_players',
    'manage_creators',
    'manage_tournaments',
    'manage_player_stats',
    'manage_rankings',
    'manage_ewc',
    'manage_streams',
    'manage_media',
    'manage_articles',
    'manage_pages',
    'publish_articles',
    'manage_site',
    'manage_applications',
    'archive_entity',
    'view_audit',
    'view_team_analytics',
    'send_alerts',
    'review_queue',
    'review_community_edits',
  ],
  stats_lead: [
    'manage_codex',
    'manage_tiers',
    'manage_orgs',
    'manage_teams',
    'manage_players',
    'manage_creators',
    'manage_tournaments',
    'manage_player_stats',
    'lock_verified',
    'manage_rankings',
    'manage_ewc',
    'manage_streams',
    'manage_media',
    'archive_entity',
    'view_audit',
    'view_team_analytics',
    'review_queue',
    'review_community_edits',
  ],
  predictions_manager: ['manage_predictions'],
  ewc_director: [
    'manage_ewc',
    'manage_tournaments',
    'manage_player_stats',
    'manage_rankings',
    'manage_streams',
    'manage_media',
    'view_audit',
  ],
  game_lead: [
    'manage_codex',
    'manage_tiers',
    'manage_orgs',
    'manage_teams',
    'manage_players',
    'manage_creators',
    'manage_tournaments',
    'manage_player_stats',
    'manage_rankings',
    'manage_ewc',
    'manage_streams',
    'manage_media',
    'manage_articles',
    'publish_articles',
    'lock_verified',
    'archive_entity',
    'review_queue',
    'review_community_edits',
    'manage_users',
    'view_audit',
    'view_team_analytics',
    'send_alerts',
  ],
  game_reviewer: [
    'manage_codex',
    'manage_orgs',
    'manage_teams',
    'manage_players',
    'manage_creators',
    'manage_tournaments',
    'manage_player_stats',
    'manage_rankings',
    'manage_streams',
    'manage_media',
    'lock_verified',
    'review_queue',
    'review_community_edits',
    'view_audit',
  ],
  game_editor: [
    'manage_codex',
    'manage_orgs',
    'manage_teams',
    'manage_players',
    'manage_creators',
    'manage_tournaments',
    'manage_player_stats',
    'manage_rankings',
    'manage_streams',
    'manage_media',
  ],
  tournament_scorer: [
    'manage_tournaments',
    'manage_player_stats',
    'manage_streams',
  ],
  rostermania_editor: [
    'manage_orgs',
    'manage_teams',
    'manage_players',
    'manage_creators',
    'manage_media',
  ],
  codex_editor: ['manage_codex', 'manage_media'],
  media_curator: ['manage_media'],
  contributor: [
    'manage_codex',
    'manage_orgs',
    'manage_teams',
    'manage_players',
    'manage_creators',
    'manage_tournaments',
    'manage_player_stats',
    'manage_media',
  ],
  writer: ['manage_articles', 'manage_media'],
}

export function getEffectivePermissions(actor: AdminActor): CmsPermission[] {
  if (actor.role === 'super_admin') return ALL_CMS_PERMISSIONS
  const base = ROLE_PERMISSIONS[actor.role] ?? []
  const set = new Set<CmsPermission>(base)
  for (const extra of actor.customPermissions ?? []) {
    set.add(extra)
  }
  for (const removed of actor.revokedPermissions ?? []) {
    set.delete(removed)
  }
  if (!actor.canPublishDirectly) {
    set.delete('publish_articles')
  }
  return Array.from(set)
}

export function hasPermission(
  actor: AdminActor,
  permission: CmsPermission
): boolean {
  return getEffectivePermissions(actor).includes(permission)
}

export function canAccessGame(
  actor: AdminActor,
  gameId?: string | null
): boolean {
  if (!isGameScopedRole(actor.role)) return true
  if (actor.allGamesAccess) return true
  if (!gameId) return true
  return actor.assignedGameIds.includes(gameId)
}

export function requiresApprovalQueue(actor: AdminActor): boolean {
  if (actor.role === 'super_admin') return false
  if (actor.requireApproval) return true
  return actor.role === 'contributor'
}

export function assertPermission(
  actor: AdminActor,
  permission: CmsPermission,
  gameId?: string | null
): void {
  if (!hasPermission(actor, permission)) {
    throw new Error(
      `Permission denied: ${actor.role} cannot perform ${permission}`
    )
  }
  if (gameId && !canAccessGame(actor, gameId)) {
    throw new Error(
      'Permission denied: Game Editor is not assigned to this game (enable All Games access in Team & Roles to grant full access)'
    )
  }
}

export const ROLE_DESCRIPTIONS: Record<
  AdminRole,
  { label: string; summary: string }
> = {
  super_admin: {
    label: 'Super Admin (Founder)',
    summary:
      'Full platform control: admin accounts & individual passwords, game schemas, hard delete, verified locks, and granular overrides.',
  },
  team_coordinator: {
    label: 'Team Coordinator (Bureaucrat)',
    summary:
      'Onboards & manages Contributors, Scorers, Roster Editors, Media Curators, and Writers (cannot modify Leads or Super Admins).',
  },
  managing_editor: {
    label: 'Managing Editor',
    summary:
      'Publishes newsroom articles, edits all games, orgs, content creators, rankings, site layout, and approves review queue.',
  },
  stats_lead: {
    label: 'Stats & Tournaments Lead',
    summary:
      'Verifies tournaments, standings, player finishes, rankings, content creators, approves all queues, and locks completed tournaments.',
  },
  predictions_manager: {
    label: 'Predictions Manager',
    summary:
      'Manages pick\'em prediction markets, settlements, ET Coin rewards, redeem requests, and predictor moderation.',
  },
  ewc_director: {
    label: 'EWC Director',
    summary:
      'Cross-game Esports World Cup lead: tags EWC tournaments, qualification paths, and Club Championship point overrides.',
  },
  game_lead: {
    label: 'Game Lead (Full Game Owner)',
    summary:
      'Runs an entire assigned game autonomously: all game data, tournaments, rankings, EWC, articles, review queue, verified locks, alerts, and managing sub-team members below them for that game (no permanent delete or global site settings).',
  },
  game_reviewer: {
    label: 'Game Reviewer (Game Moderator)',
    summary:
      'Game-scoped Moderator: full Game Data access PLUS approves Review Queue items & toggles Verified locks within their assigned games.',
  },
  game_editor: {
    label: 'Game Data Editor (Game-Scoped or All Games)',
    summary:
      'Manages teams, players, transfers, tournaments, stats, rankings, and Org Content Creators for assigned games or all games.',
  },
  tournament_scorer: {
    label: 'Live Match & Tournament Scorer',
    summary:
      'Focused matchday role: updates live BR/Series scores, player match stats, standings, and Live Streams for assigned games.',
  },
  rostermania_editor: {
    label: 'Rostermania & Roster Editor',
    summary:
      'Focused transfer & profile role: manages Orgs, Teams, Players, Creators, Career Tenures, and Rostermania moves.',
  },
  codex_editor: {
    label: 'Codex & Meta Curator',
    summary:
      'Focused game-scoped role: curates weapons, heroes, maps, abilities, and encyclopedia guides in the Game Codex.',
  },
  media_curator: {
    label: 'Media & Brand Curator',
    summary:
      'Uploads and organizes logos, player portraits, banners, and thumbnails in Cloudflare R2 Media Library.',
  },
  contributor: {
    label: 'Data Contributor (Approval Required)',
    summary:
      'Submits new Players, Orgs, Rostermania moves, Creators, and Tournaments to the Review Queue for a Lead or Game Reviewer to approve.',
  },
  writer: {
    label: 'Newsroom Writer',
    summary:
      'Drafts & edits newsroom articles (plus any custom permissions explicitly granted by Super Admin).',
  },
}
