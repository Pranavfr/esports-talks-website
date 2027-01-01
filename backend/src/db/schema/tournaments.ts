import {
  sqliteTable,
  text,
  integer,
  real,
  index,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { games, orgs, teams, players, type GalleryImageItem } from './esports'
import { defaultNow, defaultUuid, isoTimestamp } from './helpers'

export interface ScoringCustomField {
  key: string
  label: string
  pointsPerUnit?: number
  type?: 'number' | 'boolean' | 'text'
}

export interface TournamentSourceLink {
  label: string
  url: string
  kind?: 'official' | 'liquipedia' | 'hltv' | 'vlr' | 'escharts' | 'other'
}

export interface BrScoringRules {
  elimPoints: number
  placementPoints: Record<string, number>
  mode?: 'br' | 'extraction' | 'custom'
  customFields?: ScoringCustomField[]
}

export const tournaments = sqliteTable('tournaments', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  gameId: text('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull(),
  seriesSlug: text('series_slug'), // e.g. bmps, ewc -> links editions across years
  seasonYear: integer('season_year'),
  editionYear: integer('edition_year'),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  tier: text('tier').notNull().default('A-Tier'),
  status: text('status').notNull().default('upcoming'), // live | upcoming | completed
  region: text('region').notNull().default('IN'),
  organizer: text('organizer'),
  venue: text('venue').default('Online'),
  isLan: integer('is_lan', { mode: 'boolean' }).notNull().default(false),
  isOfficialCircuit: integer('is_official_circuit', { mode: 'boolean' }).notNull().default(false),
  prizePoolInr: integer('prize_pool_inr').notNull().default(0),
  prizePoolUsd: integer('prize_pool_usd').notNull().default(0),
  peakViewers: integer('peak_viewers').notNull().default(0),
  avgViewers: integer('avg_viewers').notNull().default(0),
  hoursWatched: integer('hours_watched').notNull().default(0),
  airtimeMinutes: integer('airtime_minutes').notNull().default(0),
  viewershipSource: text('viewership_source'),
  viewershipUpdatedAt: isoTimestamp('viewership_updated_at'),
  logoUrl: text('logo_url'),
  bannerUrl: text('banner_url'),
  galleryUrls: text('gallery_urls', { mode: 'json' }).$type<GalleryImageItem[]>().notNull().default([]),
  formatSummary: text('format_summary'),
  sourceUrl: text('source_url'),
  sourceUrls: text('source_urls', { mode: 'json' })
    .$type<TournamentSourceLink[]>()
    .notNull()
    .default([]),
  liveStreamUrl: text('live_stream_url'),
  verifiedLocked: integer('verified_locked', { mode: 'boolean' }).notNull().default(false),
  scoringRules: text('scoring_rules', { mode: 'json' })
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
  startsAt: isoTimestamp('starts_at'),
  endsAt: isoTimestamp('ends_at'),
  isFeatured: integer('is_featured', { mode: 'boolean' }).notNull().default(false),
  standingsMode: text('standings_mode').notNull().default('auto'), // auto | manual
  pointsTableLayout: text('points_table_layout').notNull().default('broadcast'), // broadcast | compact
  pointsTableStageLabel: text('points_table_stage_label'),
  pointsTableLastMatchLabel: text('points_table_last_match_label'),
  archivedAt: isoTimestamp('archived_at'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  index('tournaments_game_id_idx').on(t.gameId),
  index('tournaments_slug_idx').on(t.slug),
  uniqueIndex('uq_tournaments_game_slug').on(t.gameId, t.slug),
])

export interface StageAdvancementZone {
  fromRank: number
  toRank: number
  label: string
  color: 'emerald' | 'amber' | 'rose' | 'purple' | 'sky'
}

export const tournamentStages = sqliteTable('tournament_stages', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  tournamentId: text('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  stageType: text('stage_type').notNull().default('lobby_points'),
  qualifyCount: integer('qualify_count'),
  advancementZones: text('advancement_zones', { mode: 'json' })
    .$type<StageAdvancementZone[]>(),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
}, (t) => [
  index('tournament_stages_tournament_id_idx').on(t.tournamentId),
])

/**
 * Final team placements & prize payouts for past & completed tournaments.
 */
export const tournamentParticipants = sqliteTable('tournament_participants', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  tournamentId: text('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  teamId: text('team_id')
    .notNull()
    .references(() => teams.id, { onDelete: 'cascade' }),
  orgId: text('org_id').references(() => orgs.id, { onDelete: 'set null' }),
  stageId: text('stage_id').references(() => tournamentStages.id, {
    onDelete: 'set null',
  }),
  seedType: text('seed_type').notNull().default('qualified'), // invited | qualified
  qualificationPath: text('qualification_path'),
  finalPlacement: integer('final_placement'),
  prizeWonInr: integer('prize_won_inr').notNull().default(0),
  prizeWonUsd: integer('prize_won_usd').notNull().default(0),
  circuitPointsEarned: integer('circuit_points_earned').notNull().default(0),
  clubPointsOverride: integer('club_points_override'),
  sourceUrl: text('source_url'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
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

export type MapSide = 'CT' | 'T' | 'ATK' | 'DEF'

export interface MapHalfScore {
  label: string
  teamA: number
  teamB: number
  sideA?: MapSide
}

export interface MapOvertimeSplit {
  otNumber: number
  teamA: number
  teamB: number
  sideA?: MapSide
}

export interface MapTeamStats {
  bombPlants?: number
  bombDefuses?: number
  pistolWins?: number
  openingKills?: number
  openingDeaths?: number
  clutchesWon?: number
  clutchesAttempted?: number
  avgEconomy?: number
  ecoWins?: number
  forceWins?: number
  fullBuyWins?: number
  firstBloods?: number
  tradedKills?: number
  flashAssists?: number
  utilityDamage?: number
}

export interface MapRoundRecord {
  roundNumber: number
  half?: number
  sideA?: MapSide
  winner: 'teamA' | 'teamB'
  winType?: 'elim' | 'bomb_detonated' | 'bomb_defused' | 'time_expired'
  bombPlanted?: boolean
  bombDefused?: boolean
  teamAEconomy?: number
  teamBEconomy?: number
  teamALiving?: number
  teamBLiving?: number
  buyTypeA?: string
  buyTypeB?: string
  note?: string
}

export interface MapPlayerStatRecord {
  playerId?: string
  ign: string
  team: 'teamA' | 'teamB'
  kills: number
  deaths: number
  assists?: number
  damage?: number
  adr?: number
  kastPct?: number
  rating?: number
  hsPct?: number
  openingKills?: number
  openingDeaths?: number
  awpKills?: number
  utilityDamage?: number
  flashAssists?: number
  clutchesWon?: number
  mvps?: number
  extraStats?: Record<string, number | string | boolean>
}

export interface MatchSeriesDetails {
  maps?: {
    map: string
    mode?: string
    teamA: number
    teamB: number
    winner?: 'teamA' | 'teamB' | 'draw'
    duration?: string
    mvp?: string
    teamAStartingSide?: MapSide
    teamAHalf1?: number
    teamAHalf2?: number
    teamBHalf1?: number
    teamBHalf2?: number
    halfScores?: MapHalfScore[]
    overtimes?: MapOvertimeSplit[]
    teamStats?: {
      teamA?: MapTeamStats
      teamB?: MapTeamStats
    }
    rounds?: MapRoundRecord[]
    playerStats?: MapPlayerStatRecord[]
    statsSourceUrl?: string | null
    draft?: {
      teamAPicks?: string[]
      teamABans?: string[]
      teamBPicks?: string[]
      teamBBans?: string[]
    }
  }[]
  bestOf?: number
  casters?: string[]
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

export const matches = sqliteTable('matches', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  tournamentId: text('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  stageId: text('stage_id').references(() => tournamentStages.id, {
    onDelete: 'set null',
  }),
  groupName: text('group_name'),
  matchNumber: integer('match_number').notNull().default(1),
  title: text('title').notNull(),
  mapName: text('map_name'),
  status: text('status').notNull().default('scheduled'),
  scheduledAt: isoTimestamp('scheduled_at'),
  streamUrl: text('stream_url'),
  teamAId: text('team_a_id').references(() => teams.id, { onDelete: 'set null' }),
  teamBId: text('team_b_id').references(() => teams.id, { onDelete: 'set null' }),
  teamAScore: integer('team_a_score').notNull().default(0),
  teamBScore: integer('team_b_score').notNull().default(0),
  seriesDetails: text('series_details', { mode: 'json' })
    .$type<MatchSeriesDetails>()
    .notNull()
    .default({}),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  index('matches_tournament_id_idx').on(t.tournamentId),
])

export const matchResultsBr = sqliteTable('match_results_br', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  matchId: text('match_id')
    .notNull()
    .references(() => matches.id, { onDelete: 'cascade' }),
  teamId: text('team_id')
    .notNull()
    .references(() => teams.id, { onDelete: 'cascade' }),
  placement: integer('placement').notNull(),
  placementPoints: integer('placement_points').notNull().default(0),
  elims: integer('elims').notNull().default(0),
  bonusPoints: integer('bonus_points').notNull().default(0),
  totalPoints: integer('total_points').notNull().default(0),
  isWwcd: integer('is_wwcd', { mode: 'boolean' }).notNull().default(false),
  scoreBreakdown: text('score_breakdown', { mode: 'json' }).$type<Record<string, number | string | boolean> | null>(),
}, (t) => [
  index('match_results_br_match_id_idx').on(t.matchId),
])

/**
 * Published Overall Points Table overrides (per-stage or tournament-wide),
 * used when an editor publishes final or partial standings without every match.
 */
export const tournamentStandingsOverrides = sqliteTable(
  'tournament_standings_overrides',
  {
    id: text('id').primaryKey().$defaultFn(defaultUuid),
    tournamentId: text('tournament_id')
      .notNull()
      .references(() => tournaments.id, { onDelete: 'cascade' }),
    stageId: text('stage_id').references(() => tournamentStages.id, {
      onDelete: 'cascade',
    }),
    teamId: text('team_id')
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
    updatedAt: isoTimestamp('updated_at')
      .notNull()
      .$defaultFn(defaultNow),
  },
  (t) => [
    index('tournament_standings_overrides_tournament_id_idx').on(t.tournamentId),
  ]
)

export const playerMatchStats = sqliteTable('player_match_stats', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  matchId: text('match_id')
    .notNull()
    .references(() => matches.id, { onDelete: 'cascade' }),
  playerId: text('player_id')
    .notNull()
    .references(() => players.id, { onDelete: 'cascade' }),
  teamId: text('team_id').references(() => teams.id, { onDelete: 'set null' }),
  mapName: text('map_name'),
  elims: integer('elims').notNull().default(0),
  deaths: integer('deaths'),
  assists: integer('assists').notNull().default(0),
  damage: integer('damage').notNull().default(0),
  rating: real('rating'),
  adr: real('adr'),
  kastPct: real('kast_pct'),
  hsPct: real('hs_pct'),
  openingKills: integer('opening_kills'),
  openingDeaths: integer('opening_deaths'),
  awpKills: integer('awp_kills'),
  utilityDamage: integer('utility_damage'),
  flashAssists: integer('flash_assists'),
  clutchesWon: integer('clutches_won'),
  extraStats: text('extra_stats', { mode: 'json' }).$type<Record<string, number | string | boolean> | null>(),
  isMvp: integer('is_mvp', { mode: 'boolean' }).notNull().default(false),
}, (t) => [
  index('player_match_stats_match_id_idx').on(t.matchId),
  index('player_match_stats_player_id_idx').on(t.playerId),
])

/**
 * Per-tournament aggregated career stats for a player (with proof/source URL).
 */
export const playerTournamentStats = sqliteTable('player_tournament_stats', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  playerId: text('player_id')
    .notNull()
    .references(() => players.id, { onDelete: 'cascade' }),
  tournamentId: text('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  teamId: text('team_id').references(() => teams.id, { onDelete: 'set null' }),
  orgId: text('org_id').references(() => orgs.id, { onDelete: 'set null' }),
  matchesPlayed: integer('matches_played').notNull().default(0),
  elims: integer('elims').notNull().default(0),
  deaths: integer('deaths'),
  assists: integer('assists').notNull().default(0),
  damage: integer('damage').notNull().default(0),
  mvps: integer('mvps').notNull().default(0),
  rating: real('rating'),
  adr: real('adr'),
  kastPct: real('kast_pct'),
  hsPct: real('hs_pct'),
  openingKills: integer('opening_kills'),
  openingDeaths: integer('opening_deaths'),
  awpKills: integer('awp_kills'),
  utilityDamage: integer('utility_damage'),
  flashAssists: integer('flash_assists'),
  clutchesWon: integer('clutches_won'),
  extraStats: text('extra_stats', { mode: 'json' }).$type<Record<string, number | string | boolean> | null>(),
  teamPlacement: integer('team_placement'),
  prizeShareInr: integer('prize_share_inr').notNull().default(0),
  sourceUrl: text('source_url'),
  notes: text('notes'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  index('player_tournament_stats_player_id_idx').on(t.playerId),
  index('player_tournament_stats_tournament_id_idx').on(t.tournamentId),
  index('player_tournament_stats_org_id_idx').on(t.orgId),
])

export const ewcSeasonSettings = sqliteTable('ewc_season_settings', {
  seasonYear: integer('season_year').primaryKey(),
  clubChampionshipPrizeUsd: integer('club_championship_prize_usd').notNull().default(0),
  clubChampionshipPrizeInr: integer('club_championship_prize_inr').notNull().default(0),
  note: text('note'),
  updatedByEmail: text('updated_by_email'),
  updatedAt: isoTimestamp('updated_at')
    .notNull()
    .$defaultFn(defaultNow),
})

export const earningsLedger = sqliteTable('earnings_ledger', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  tournamentId: text('tournament_id')
    .notNull()
    .references(() => tournaments.id, { onDelete: 'cascade' }),
  orgId: text('org_id').references(() => orgs.id, { onDelete: 'set null' }),
  teamId: text('team_id').references(() => teams.id, { onDelete: 'set null' }),
  playerId: text('player_id').references(() => players.id, { onDelete: 'set null' }),
  placementLabel: text('placement_label'),
  amountUsd: integer('amount_usd').notNull().default(0),
  amountInr: integer('amount_inr').notNull().default(0),
  note: text('note'),
  sourceUrl: text('source_url'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
}, (t) => [
  index('idx_earnings_org').on(t.orgId),
  index('idx_earnings_team').on(t.teamId),
  index('idx_earnings_player').on(t.playerId),
  index('idx_earnings_tournament').on(t.tournamentId),
])
