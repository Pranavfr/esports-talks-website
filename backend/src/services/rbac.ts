export type AdminRole =
  | 'super_admin'
  | 'managing_editor'
  | 'stats_lead'
  | 'game_editor'
  | 'writer'

export type CmsPermission =
  | 'manage_users'
  | 'manage_site'
  | 'manage_games'
  | 'manage_tiers'
  | 'manage_orgs'
  | 'manage_teams'
  | 'manage_players'
  | 'manage_player_stats'
  | 'manage_tournaments'
  | 'manage_matches'
  | 'manage_transfers'
  | 'manage_rankings'
  | 'manage_news'
  | 'manage_pages'
  | 'manage_media'
  | 'approve_queue'
  | 'hard_delete'
  | 'view_audit'

export interface AdminActor {
  id: string | null
  email: string
  displayName: string
  role: AdminRole
  assignedGameIds: string[]
  canPublishDirectly: boolean
}

const ROLE_PERMISSIONS: Record<AdminRole, CmsPermission[]> = {
  super_admin: [
    'manage_users',
    'manage_site',
    'manage_games',
    'manage_tiers',
    'manage_orgs',
    'manage_teams',
    'manage_players',
    'manage_player_stats',
    'manage_tournaments',
    'manage_matches',
    'manage_transfers',
    'manage_rankings',
    'manage_news',
    'manage_pages',
    'manage_media',
    'approve_queue',
    'hard_delete',
    'view_audit',
  ],
  managing_editor: [
    'manage_orgs',
    'manage_teams',
    'manage_players',
    'manage_player_stats',
    'manage_tournaments',
    'manage_transfers',
    'manage_news',
    'manage_pages',
    'manage_media',
    'approve_queue',
    'view_audit',
  ],
  stats_lead: [
    'manage_games',
    'manage_tiers',
    'manage_orgs',
    'manage_teams',
    'manage_players',
    'manage_player_stats',
    'manage_tournaments',
    'manage_matches',
    'manage_transfers',
    'manage_rankings',
    'manage_media',
    'approve_queue',
  ],
  game_editor: [
    'manage_orgs',
    'manage_teams',
    'manage_players',
    'manage_player_stats',
    'manage_tournaments',
    'manage_matches',
    'manage_transfers',
    'manage_media',
  ],
  writer: ['manage_news', 'manage_media'],
}

export function hasPermission(
  actor: AdminActor,
  permission: CmsPermission
): boolean {
  return ROLE_PERMISSIONS[actor.role]?.includes(permission) ?? false
}

export function canAccessGame(actor: AdminActor, gameId?: string | null): boolean {
  if (!gameId) return true
  if (actor.role !== 'game_editor') return true
  if (actor.assignedGameIds.length === 0) return false
  return actor.assignedGameIds.includes(gameId)
}

export function assertPermission(
  actor: AdminActor,
  permission: CmsPermission,
  gameId?: string | null
) {
  if (!hasPermission(actor, permission)) {
    throw new Error(
      `Permission denied: role "${actor.role}" cannot perform "${permission}".`
    )
  }
  if (gameId && !canAccessGame(actor, gameId)) {
    throw new Error(
      `Game scope denied: you are not assigned to manage this game.`
    )
  }
}

export const ROLE_DESCRIPTIONS: Record<
  AdminRole,
  { label: string; summary: string }
> = {
  super_admin: {
    label: 'Super Admin (Owner)',
    summary:
      'Full access: site layout, games, tiers, users & roles, audit logs, hard deletes, and tournament locks.',
  },
  managing_editor: {
    label: 'Managing Editor',
    summary:
      'Publishes news, pages, transfers, orgs, teams, and approves review queue items.',
  },
  stats_lead: {
    label: 'Stats & Tournament Lead',
    summary:
      'Manages tournaments, match scores, player career finishes, rankings, and games.',
  },
  game_editor: {
    label: 'Game Data Editor (Game-Scoped)',
    summary:
      'Manages orgs, teams, players, career histories, and matches only within assigned games.',
  },
  writer: {
    label: 'News Writer / Contributor',
    summary:
      'Writes news drafts and uploads media; cannot alter points tables or rankings.',
  },
}
