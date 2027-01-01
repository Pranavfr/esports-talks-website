import { z } from 'zod'
import { GAME_ENGINE_VALUES, GAME_PLATFORM_VALUES } from './game-engines'
import { ALL_CMS_PERMISSIONS, type CmsPermission } from './rbac'

const httpUrlSchema = z
  .string()
  .trim()
  .url('Must be a valid URL starting with http:// or https://')
  .refine(
    (v) => v.startsWith('http://') || v.startsWith('https://'),
    'URL must start with http:// or https://'
  )

const optionalUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (v) => v === null || v.startsWith('http://') || v.startsWith('https://'),
    'Proof/Source URL must start with http:// or https://'
  )

const optionalSocialUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : undefined))
  .refine(
    (v) =>
      v === undefined || v.startsWith('http://') || v.startsWith('https://'),
    'Social URL must start with http:// or https://'
  )

export const galleryImageSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, 'Gallery image URL is required')
    .refine(
      (v) =>
        v.startsWith('http://') ||
        v.startsWith('https://') ||
        v.startsWith('/'),
      'Gallery image URL must start with http://, https://, or /'
    ),
  caption: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
})

export const galleryUrlsSchema = z.array(galleryImageSchema).max(40).default([])

export const GAME_TRANSITION_VALUES = ['warp', 'portal', 'glitch', 'slice', 'video', 'none'] as const

export const videoItemSchema = z.object({
  url: httpUrlSchema,
  title: z.string().trim().max(120).optional(),
  caption: z.string().trim().max(240).optional(),
})

export const videoUrlsSchema = z.array(videoItemSchema).max(24).default([])

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim())
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const createGameSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(50).optional(),
  name: z.string().trim().min(2, 'Game name is required').max(120),
  shortName: z.string().trim().min(2, 'Short name is required').max(30),
  description: z.string().trim().max(500).optional().nullable(),
  engineType: z.enum(GAME_ENGINE_VALUES),
  platformType: z.enum(GAME_PLATFORM_VALUES).default('pc'),
  regionFocus: z.enum(['IN', 'GLOBAL', 'BOTH']),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid hex color'),
  logoUrl: optionalUrlSchema,
  bannerUrl: optionalUrlSchema,
  galleryUrls: galleryUrlsSchema,
  transitionAnimation: z.enum(GAME_TRANSITION_VALUES).default('warp'),
  transitionVideoUrl: optionalUrlSchema,
  transitionDurationMs: z.coerce.number().int().min(0).max(30000).default(0),
  videoUrls: videoUrlsSchema,
  rolesSchema: z
    .array(z.string().trim().min(1))
    .min(1, 'Provide at least 1 valid role for this game'),
  mapPool: z.array(z.string().trim().min(1)).default([]),
  elimPoints: z.number().int().min(0).max(20).default(1),
  placementPoints: z.record(z.string(), z.number().int().min(0)).default({
    '1': 10,
    '2': 6,
    '3': 5,
    '4': 4,
    '5': 3,
    '6': 2,
    '7': 1,
    '8': 1,
  }),
  isActive: z.boolean().default(true),
})

export const createTierSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(40).optional(),
  name: z.string().trim().min(2).max(60),
  shortLabel: z.string().trim().min(1).max(20),
  description: z.string().trim().max(300).optional().nullable(),
  badgeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#A855F7'),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
})

export const socialProfilesSchema = z
  .object({
    kick: optionalSocialUrlSchema,
    instagram: optionalSocialUrlSchema,
    youtube: optionalSocialUrlSchema,
    x: optionalSocialUrlSchema,
    twitch: optionalSocialUrlSchema,
    liquipedia: optionalSocialUrlSchema,
  })
  .optional()
  .transform((v) => v ?? {})

export const createOrgSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(80).optional(),
  name: z.string().trim().min(2, 'Organization name is required').max(120),
  shortCode: z.string().trim().min(1, 'Short tag is required').max(16),
  region: z.string().trim().min(2).max(30).default('IN'),
  country: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().min(2).max(60).default('India')
  ),
  foundedYear: z.number().int().min(1995).max(2035).optional().nullable(),
  disbandedYear: z.number().int().min(1995).max(2035).optional().nullable(),
  headquarters: z.string().trim().max(120).optional().nullable(),
  ceo: z.string().trim().max(120).optional().nullable(),
  founders: z.array(z.string().trim().min(1)).default([]),
  sponsors: z.array(z.string().trim().min(1)).default([]),
  logoUrl: optionalUrlSchema,
  bannerUrl: optionalUrlSchema,
  galleryUrls: galleryUrlsSchema,
  websiteUrl: optionalUrlSchema,
  bio: z.string().trim().max(2000).optional().nullable(),
  socials: socialProfilesSchema,
  status: z.enum(['active', 'inactive', 'disbanded']).default('active'),
  aliases: z.array(z.string().trim().min(1)).default([]),
  gameIds: z.array(z.string().uuid()).default([]),
})

export const createTeamSchema = z.object({
  id: z.string().uuid().optional(),
  orgId: z.string().uuid().optional().nullable(),
  gameId: z.string().uuid('Select a valid game'),
  slug: z.string().trim().min(2).max(80).optional(),
  name: z.string().trim().min(2, 'Team name is required').max(120),
  tag: z.string().trim().min(1, 'Team tag is required').max(16),
  region: z.string().trim().min(2).max(30).default('IN'),
  logoUrl: optionalUrlSchema,
  galleryUrls: galleryUrlsSchema,
  status: z.enum(['active', 'inactive', 'disbanded']).default('active'),
  powerRating: z.number().int().min(0).max(10000).default(1000),
  totalEarningsInr: z.number().int().min(0).default(0),
  bio: z.string().trim().max(2000).optional().nullable(),
})

export const createPlayerSchema = z
  .object({
    id: z.string().uuid().optional(),
    gameId: z.string().uuid('Select a valid game'),
    currentOrgId: z.string().uuid().optional().nullable(),
    currentTeamId: z.string().uuid().optional().nullable(),
    slug: z.string().trim().min(2).max(80).optional(),
    ign: z.string().trim().min(1, 'Player IGN is required').max(60),
    realName: z.string().trim().max(120).optional().nullable(),
    nationality: z.string().trim().min(2).max(60).default('India'),
    dateOfBirth: z.string().trim().max(30).optional().nullable(),
    role: z.string().trim().min(1, 'Role is required').max(60),
    status: z
      .enum(['active', 'benched', 'loaned', 'free_agent', 'retired'])
      .default('active'),
    photoUrl: optionalUrlSchema,
    galleryUrls: galleryUrlsSchema,
    videoUrls: videoUrlsSchema,
    bio: z.string().trim().max(2000).optional().nullable(),
    socials: socialProfilesSchema,
    statsMode: z
      .enum(['hybrid', 'tracked_only', 'manual_override'])
      .default('hybrid'),
    baselineElims: z.number().int().min(0).default(0),
    baselineMatches: z.number().int().min(0).default(0),
    baselineCutoffDate: z.string().trim().max(40).optional().nullable(),
    statsSourceNote: z.string().trim().max(1000).optional().nullable(),
    statsSourceUrls: z.array(httpUrlSchema).default([]),
    gearConfig: z
      .object({
        device: z.string().trim().optional(),
        mouse: z.string().trim().optional(),
        dpi: z.string().trim().optional(),
        sensitivityCode: z.string().trim().optional(),
        gyroSensitivity: z.string().trim().optional(),
        crosshairCode: z.string().trim().optional(),
        controlLayout: z.string().trim().optional(),
        resolution: z.string().trim().optional(),
      })
      .default({}),
  })

export const switchPlayerOrgSchema = z
  .object({
    playerId: z.string().uuid(),
    toOrgId: z.string().uuid().optional().nullable(),
    toTeamId: z.string().uuid().optional().nullable(),
    role: z.string().trim().min(1),
    tenureType: z
      .enum(['permanent', 'loan', 'stand_in', 'trial'])
      .default('permanent'),
    moveMode: z
      .enum(['replace', 'loan_out', 'benched_secondary', 'return_to_parent'])
      .default('replace'),
    rosterStatus: z.enum(['active', 'benched', 'loaned_out']).optional(),
    credibility: z.enum(['official', 'confirmed', 'rumor']).default('official'),
    effectiveDate: z.string().trim().optional(),
    summary: z.string().trim().min(5, 'Summary is required').max(300),
    sourceUrl: optionalUrlSchema,
    postToTransfers: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.credibility !== 'rumor' && !data.sourceUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sourceUrl'],
        message:
          'Proof / announcement URL is required for Official or Confirmed roster changes.',
      })
    }
    if (
      data.moveMode === 'loan_out' &&
      data.tenureType !== 'loan' &&
      data.tenureType !== 'stand_in'
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['tenureType'],
        message:
          'Loan Out dual-org moves require Tenure Type to be Loan or Stand-In (or choose Benched dual-org mode).',
      })
    }
    if (
      (data.moveMode === 'loan_out' || data.moveMode === 'benched_secondary') &&
      !data.toOrgId &&
      !data.toTeamId
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['toOrgId'],
        message: 'Select a destination organization/team for a dual-org move.',
      })
    }
  })

export const manualTenureSchema = z.object({
  playerId: z.string().uuid(),
  orgId: z.string().uuid().optional().nullable(),
  teamId: z.string().uuid().optional().nullable(),
  orgNameSnapshot: z
    .string()
    .trim()
    .min(2, 'Organization/Team name is required')
    .max(120),
  role: z.string().trim().min(1).max(60),
  tenureType: z
    .enum(['permanent', 'loan', 'stand_in', 'trial'])
    .default('permanent'),
  rosterStatus: z.enum(['active', 'benched', 'loaned_out']).default('active'),
  joinedAt: z.string().trim().min(4, 'Start date is required'),
  leftAt: z.string().trim().optional().nullable(),
  sourceUrl: httpUrlSchema,
  notes: z.string().trim().max(500).optional().nullable(),
})

export const endTenureSchema = z.object({
  playerId: z.string().uuid(),
  tenureId: z.string().uuid().optional(),
  orgId: z.string().uuid().optional(),
  leftAt: z.string().trim().optional().nullable(),
  sourceUrl: optionalUrlSchema,
  summary: z.string().trim().max(300).optional(),
  postToTransfers: z.boolean().default(true),
})

export const playerTournamentStatSchema = z.object({
  playerId: z.string().uuid(),
  tournamentId: z.string().uuid(),
  teamId: z.string().uuid().optional().nullable(),
  orgId: z.string().uuid().optional().nullable(),
  matchesPlayed: z.number().int().min(1, 'Matches played must be >= 1'),
  elims: z.number().int().min(0),
  deaths: z.number().int().min(0).optional().nullable(),
  assists: z.number().int().min(0).default(0),
  damage: z.number().int().min(0).default(0),
  mvps: z.number().int().min(0).default(0),
  rating: z.number().min(0).max(5).optional().nullable(),
  adr: z.number().min(0).max(500).optional().nullable(),
  kastPct: z.number().min(0).max(100).optional().nullable(),
  hsPct: z.number().min(0).max(100).optional().nullable(),
  openingKills: z.number().int().min(0).optional().nullable(),
  openingDeaths: z.number().int().min(0).optional().nullable(),
  awpKills: z.number().int().min(0).optional().nullable(),
  utilityDamage: z.number().int().min(0).optional().nullable(),
  flashAssists: z.number().int().min(0).optional().nullable(),
  clutchesWon: z.number().int().min(0).optional().nullable(),
  extraStats: z.record(z.string(), z.union([z.number(), z.string(), z.boolean()])).optional().nullable(),
  teamPlacement: z.number().int().min(1).max(200).optional().nullable(),
  prizeShareInr: z.number().int().min(0).default(0),
  sourceUrl: httpUrlSchema,
  notes: z.string().trim().max(400).optional().nullable(),
})

export const createTournamentSchema = z
  .object({
    id: z.string().uuid().optional(),
    gameId: z.string().uuid('Select a valid game'),
    slug: z.string().trim().min(2).max(100).optional(),
    seriesSlug: z.string().trim().max(60).optional().nullable(),
    editionYear: z.number().int().min(2015).max(2035).optional().nullable(),
    name: z.string().trim().min(3, 'Tournament name is required').max(160),
    shortName: z.string().trim().min(2, 'Short name is required').max(40),
    tier: z.string().trim().min(1, 'Tier is required'),
    status: z.enum(['draft', 'upcoming', 'live', 'completed']),
    region: z.string().trim().min(2).max(30).default('IN'),
    organizer: z.string().trim().min(2, 'Organizer is required').max(120),
    venue: z.string().trim().max(120).default('Online'),
    isLan: z.boolean().default(false),
    isOfficialCircuit: z.boolean().default(false),
    prizePoolInr: z.number().int().min(0).default(0),
    prizePoolUsd: z.number().int().min(0).default(0),
    peakViewers: z.number().int().min(0).default(0),
    avgViewers: z.number().int().min(0).default(0),
    hoursWatched: z.number().int().min(0).default(0),
    airtimeMinutes: z.number().int().min(0).default(0),
    viewershipSource: z.string().trim().max(80).optional().nullable(),
    logoUrl: optionalUrlSchema,
    bannerUrl: optionalUrlSchema,
    galleryUrls: galleryUrlsSchema,
    formatSummary: z.string().trim().max(1000).optional().nullable(),
    sourceUrl: optionalUrlSchema,
    sourceUrls: z
      .array(
        z.object({
          label: z.string().trim().min(1).max(60),
          url: httpUrlSchema,
          kind: z.enum(['official', 'liquipedia', 'hltv', 'vlr', 'escharts', 'other']).optional(),
        })
      )
      .max(20)
      .optional(),
    liveStreamUrl: optionalUrlSchema,
    scoringRules: z
      .object({
        elimPoints: z.number().int().min(0).max(50),
        placementPoints: z.record(z.string(), z.number().int().min(0)),
        mode: z.enum(['br', 'extraction', 'custom']).optional(),
        customFields: z
          .array(
            z.object({
              key: z.string().trim().min(1).max(60),
              label: z.string().trim().min(1).max(80),
              pointsPerUnit: z.number().optional(),
              type: z.enum(['number', 'boolean', 'text']).optional(),
            })
          )
          .max(24)
          .optional(),
      })
      .optional(),
    startsAt: z.string().trim().optional().nullable(),
    endsAt: z.string().trim().optional().nullable(),
    isFeatured: z.boolean().default(false),
    standingsMode: z.enum(['auto', 'manual']).optional(),
    pointsTableLayout: z.enum(['broadcast', 'compact']).optional(),
    pointsTableStageLabel: z.string().trim().max(80).optional().nullable(),
    pointsTableLastMatchLabel: z.string().trim().max(24).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'completed' && !data.sourceUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sourceUrl'],
        message:
          'A verification / source URL is required for Past (Completed) tournaments.',
      })
    }
  })

export const tournamentPlacementSchema = z.object({
  tournamentId: z.string().uuid(),
  teamId: z.string().uuid(),
  finalPlacement: z.number().int().min(1).max(200),
  prizeWonInr: z.number().int().min(0).default(0),
  prizeWonUsd: z.number().int().min(0).default(0),
  circuitPointsEarned: z.number().int().min(0).default(0),
  seedType: z.enum(['invited', 'qualified']).default('qualified'),
  sourceUrl: httpUrlSchema,
})

export const bulkAddTournamentTeamsSchema = z.object({
  tournamentId: z.string().uuid(),
  teamIds: z.array(z.string().uuid()).default([]),
  orgIds: z.array(z.string().uuid()).default([]),
  seedType: z.enum(['invited', 'qualified']).default('qualified'),
  stageId: z.string().uuid().nullable().optional(),
})

export const massSaveTournamentDeskSchema = z.object({
  tournamentId: z.string().uuid(),
  sourceUrl: httpUrlSchema,
  teams: z.array(
    z.object({
      teamId: z.string().uuid(),
      seedType: z.enum(['invited', 'qualified']).default('qualified'),
      finalPlacement: z.number().int().min(1).max(200).nullable(),
      prizeWonInr: z.number().int().min(0).default(0),
      prizeWonUsd: z.number().int().min(0).default(0),
      circuitPointsEarned: z.number().int().min(0).default(0),
    })
  ),
  playerStats: z.array(
    z.object({
      playerId: z.string().uuid(),
      teamId: z.string().uuid().nullable(),
      matchesPlayed: z.number().int().min(0).default(0),
      elims: z.number().int().min(0).default(0),
      assists: z.number().int().min(0).default(0),
      damage: z.number().int().min(0).default(0),
      mvps: z.number().int().min(0).default(0),
      teamPlacement: z.number().int().min(1).max(200).nullable().optional(),
      notes: z.string().trim().max(300).optional().nullable(),
    })
  ),
})

const cmsPermissionEnum = z.enum(
  ALL_CMS_PERMISSIONS as [CmsPermission, ...CmsPermission[]]
)

export const adminUserUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  email: z.string().trim().email('Valid email required'),
  displayName: z.string().trim().min(2).max(80),
  publicName: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  password: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : undefined))
    .refine(
      (v) => v === undefined || v.length >= 6,
      'Admin password must be at least 6 characters'
    ),
  role: z.enum([
    'super_admin',
    'team_coordinator',
    'managing_editor',
    'stats_lead',
    'game_lead',
    'game_reviewer',
    'game_editor',
    'tournament_scorer',
    'rostermania_editor',
    'media_curator',
    'contributor',
    'writer',
  ]),
  assignedGameIds: z.array(z.string().uuid()).default([]),
  allGamesAccess: z.boolean().default(false),
  customPermissions: z.array(cmsPermissionEnum).default([]),
  revokedPermissions: z.array(cmsPermissionEnum).default([]),
  canPublishDirectly: z.boolean().default(true),
  requireApproval: z.boolean().default(false),
  isActive: z.boolean().default(true),
})

export const createCreatorSchema = z.object({
  id: z.string().uuid().optional(),
  orgId: z.string().uuid().optional().nullable(),
  primaryGameId: z.string().uuid().optional().nullable(),
  linkedPlayerId: z.string().uuid().optional().nullable(),
  slug: z.string().trim().min(2).max(90).optional(),
  name: z.string().trim().min(2, 'Creator handle / name is required').max(120),
  realName: z.string().trim().max(120).optional().nullable(),
  category: z
    .enum([
      'Content Creator',
      'Streamer',
      'YouTuber',
      'Coach / Analyst',
      'Caster',
    ])
    .default('Content Creator'),
  nationality: z.string().trim().min(2).max(60).default('India'),
  photoUrl: optionalUrlSchema,
  galleryUrls: galleryUrlsSchema,
  bio: z.string().trim().max(2000).optional().nullable(),
  socials: socialProfilesSchema,
  primaryPlatform: z.enum(['youtube', 'twitch', 'kick']).optional().nullable(),
  peakViewersWeek: z.number().int().min(0).default(0),
  peakViewersMonth: z.number().int().min(0).default(0),
  avgViewersWeek: z.number().int().min(0).default(0),
  avgViewersMonth: z.number().int().min(0).default(0),
  hoursWatchedWeek: z.number().int().min(0).default(0),
  hoursWatchedMonth: z.number().int().min(0).default(0),
  isFeaturedTrending: z.boolean().default(false),
  status: z.enum(['active', 'former', 'hiatus']).default('active'),
  sourceUrl: optionalUrlSchema,
})

export const recordCreatorViewershipSchema = z.object({
  creatorId: z.string().uuid(),
  platform: z.enum(['youtube', 'twitch', 'kick']),
  periodType: z.enum(['daily', 'weekly', 'monthly']).default('weekly'),
  periodStart: z.string().trim().min(4).max(32),
  peakViewers: z.number().int().min(0).default(0),
  avgViewers: z.number().int().min(0).default(0),
  hoursWatched: z.number().int().min(0).default(0),
  followersCount: z.number().int().min(0).default(0),
  source: z.string().trim().max(60).default('manual'),
})

export const recordEarningsEntrySchema = z.object({
  tournamentId: z.string().uuid(),
  orgId: z.string().uuid().optional().nullable(),
  teamId: z.string().uuid().optional().nullable(),
  playerId: z.string().uuid().optional().nullable(),
  placementLabel: z.string().trim().max(40).optional().nullable(),
  amountUsd: z.number().int().min(0).default(0),
  amountInr: z.number().int().min(0).default(0),
  note: z.string().trim().max(240).optional().nullable(),
  sourceUrl: optionalUrlSchema,
})

export const archiveEntitySchema = z.object({
  entityType: z.enum(['org', 'team', 'player', 'creator', 'tournament', 'codex_entry']),
  id: z.string().uuid(),
  restore: z.boolean().default(false),
})

export const removeCreatorFromOrgSchema = z.object({
  orgId: z.string().uuid(),
  creatorId: z.string().uuid(),
})

export const saveRankingSnapshotSchema = z.object({
  gameId: z.string().uuid(),
  boardType: z.enum(['teams', 'players']).default('teams'),
  circuitName: z.string().trim().min(2).max(80),
  snapshotLabel: z.string().trim().min(2).max(80),
  decayPercent: z.number().int().min(0).max(100).default(75),
  entries: z
    .array(
      z.object({
        teamId: z.string().uuid().nullable().optional(),
        playerId: z.string().uuid().nullable().optional(),
        rank: z.number().int().min(1).max(200),
        previousRank: z.number().int().min(1).max(200).nullable().optional(),
        points: z.number().int().min(0),
        eventsCount: z.number().int().min(0).default(1),
      })
    )
    .min(1, 'Add at least 1 ranking entry'),
})

export const upsertLiveStreamSchema = z.object({
  id: z.string().uuid().optional(),
  tournamentId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(2).max(160),
  platform: z.enum(['youtube', 'twitch', 'kick', 'loco']).default('youtube'),
  channelName: z.string().trim().min(1).max(100),
  embedUrl: httpUrlSchema,
  streamUrl: httpUrlSchema,
  isOfficial: z.boolean().default(true),
  isLive: z.boolean().default(true),
  currentViewers: z.number().int().min(0).default(0),
  peakViewers: z.number().int().min(0).default(0),
})

export const upsertNavItemSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().trim().min(1).max(40),
  href: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine(
      (v) => v.startsWith('/') || v.startsWith('http://') || v.startsWith('https://'),
      'Navigation href must start with /, http://, or https://'
    ),
  location: z.enum(['header', 'footer']).default('header'),
  badgeText: z.string().trim().max(24).optional().nullable(),
  sortOrder: z.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
  openInNewTab: z.boolean().default(false),
})

export const stageAdvancementZoneSchema = z.object({
  fromRank: z.number().int().min(1).max(200),
  toRank: z.number().int().min(1).max(200),
  label: z.string().trim().min(1).max(60),
  color: z.enum(['emerald', 'amber', 'rose', 'purple', 'sky']).default('emerald'),
})

export const tournamentStageUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  tournamentId: z.string().uuid(),
  name: z.string().trim().min(2, 'Stage name required').max(80),
  stageType: z
    .enum(['lobby_points', 'bracket', 'swiss', 'group_stage'])
    .default('lobby_points'),
  qualifyCount: z.number().int().min(1).max(128).nullable().optional(),
  advancementZones: z.array(stageAdvancementZoneSchema).max(12).nullable().optional(),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
})

const matchPlayerStatInputSchema = z.object({
  playerId: z.string().uuid(),
  teamId: z.string().uuid().nullable().optional(),
  mapName: z.string().trim().max(60).nullable().optional(),
  elims: z.number().int().min(0).default(0),
  deaths: z.number().int().min(0).nullable().optional(),
  assists: z.number().int().min(0).default(0),
  damage: z.number().int().min(0).default(0),
  rating: z.number().min(0).max(5).nullable().optional(),
  adr: z.number().min(0).max(500).nullable().optional(),
  kastPct: z.number().min(0).max(100).nullable().optional(),
  hsPct: z.number().min(0).max(100).nullable().optional(),
  openingKills: z.number().int().min(0).nullable().optional(),
  openingDeaths: z.number().int().min(0).nullable().optional(),
  awpKills: z.number().int().min(0).nullable().optional(),
  utilityDamage: z.number().int().min(0).nullable().optional(),
  flashAssists: z.number().int().min(0).nullable().optional(),
  clutchesWon: z.number().int().min(0).nullable().optional(),
  extraStats: z.record(z.string(), z.union([z.number(), z.string(), z.boolean()])).nullable().optional(),
  isMvp: z.boolean().default(false),
})

export const brMatchSaveSchema = z.object({
  matchId: z.string().uuid().optional(),
  tournamentId: z.string().uuid(),
  stageId: z.string().uuid().nullable().optional(),
  groupName: z.string().trim().max(60).nullable().optional(),
  title: z.string().trim().min(2, 'Match title required').max(120),
  mapName: z.string().trim().max(60).nullable().optional(),
  status: z.enum(['scheduled', 'live', 'completed']).default('completed'),
  scheduledAt: z.string().trim().max(60).nullable().optional(),
  streamUrl: optionalUrlSchema,
  entries: z
    .array(
      z.object({
        teamId: z.string().uuid(),
        placement: z.number().int().min(1).max(64),
        elims: z.number().int().min(0).max(100),
        bonusPoints: z.number().int().min(-50).max(200).default(0),
        totalPointsOverride: z.number().int().min(-100).max(100000).optional(),
        scoreBreakdown: z
          .record(z.string(), z.union([z.number(), z.string(), z.boolean()]))
          .nullable()
          .optional(),
      })
    )
    .min(1, 'Add at least 1 team entry'),
  playerStats: z.array(matchPlayerStatInputSchema).default([]),
})

export const saveOverallStandingsSchema = z.object({
  tournamentId: z.string().uuid(),
  stageId: z.string().uuid().nullable().optional(),
  standingsMode: z.enum(['auto', 'manual']).optional(),
  pointsTableLayout: z.enum(['broadcast', 'compact']).optional(),
  pointsTableStageLabel: z.string().trim().max(80).nullable().optional(),
  pointsTableLastMatchLabel: z.string().trim().max(24).nullable().optional(),
  rows: z
    .array(
      z.object({
        teamId: z.string().uuid(),
        rank: z.number().int().min(1).max(200).optional(),
        matchesPlayed: z.number().int().min(0).max(500).default(0),
        wwcd: z.number().int().min(0).max(200).default(0),
        elims: z.number().int().min(0).max(2000).default(0),
        placementPoints: z.number().int().min(0).max(2000).default(0),
        bonusPoints: z.number().int().min(-200).max(1000).default(0),
        totalPoints: z.number().int().min(-200).max(5000).optional(),
        lastMatchPoints: z.number().int().min(-50).max(200).nullable().optional(),
      })
    )
    .min(1, 'Provide at least 1 squad row'),
})

export const concludeTournamentSchema = z.object({
  tournamentId: z.string().uuid(),
  stageId: z.string().uuid().nullable().optional(),
  sourceUrl: optionalUrlSchema,
})

export const publishArticleDraftSchema = z.object({
  id: z.string().uuid(),
})

export const publishTournamentDraftSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['upcoming', 'live', 'completed']).default('upcoming'),
})

export const BRACKET_SECTION_VALUES = [
  'group',
  'swiss',
  'play_in',
  'upper',
  'lower',
  'grand_final',
  'single_elim',
  'third_place',
] as const

const mapSideSchema = z.enum(['CT', 'T', 'ATK', 'DEF'])

const mapTeamStatsSchema = z
  .object({
    bombPlants: z.number().int().min(0).optional(),
    bombDefuses: z.number().int().min(0).optional(),
    pistolWins: z.number().int().min(0).optional(),
    openingKills: z.number().int().min(0).optional(),
    openingDeaths: z.number().int().min(0).optional(),
    clutchesWon: z.number().int().min(0).optional(),
    clutchesAttempted: z.number().int().min(0).optional(),
    avgEconomy: z.number().min(0).optional(),
    ecoWins: z.number().int().min(0).optional(),
    forceWins: z.number().int().min(0).optional(),
    fullBuyWins: z.number().int().min(0).optional(),
    firstBloods: z.number().int().min(0).optional(),
    tradedKills: z.number().int().min(0).optional(),
    flashAssists: z.number().int().min(0).optional(),
    utilityDamage: z.number().int().min(0).optional(),
  })
  .optional()

const mapRoundSchema = z.object({
  roundNumber: z.number().int().min(1).max(200),
  half: z.number().int().min(1).max(20).optional(),
  sideA: mapSideSchema.optional(),
  winner: z.enum(['teamA', 'teamB']),
  winType: z.enum(['elim', 'bomb_detonated', 'bomb_defused', 'time_expired']).optional(),
  bombPlanted: z.boolean().optional(),
  bombDefused: z.boolean().optional(),
  teamAEconomy: z.number().int().min(0).optional(),
  teamBEconomy: z.number().int().min(0).optional(),
  teamALiving: z.number().int().min(0).max(10).optional(),
  teamBLiving: z.number().int().min(0).max(10).optional(),
  buyTypeA: z.string().trim().max(40).optional(),
  buyTypeB: z.string().trim().max(40).optional(),
  note: z.string().trim().max(200).optional(),
})

const mapPlayerStatSchema = z.object({
  playerId: z.string().uuid().optional(),
  ign: z.string().trim().min(1).max(80),
  team: z.enum(['teamA', 'teamB']),
  kills: z.number().int().min(0),
  deaths: z.number().int().min(0),
  assists: z.number().int().min(0).optional(),
  damage: z.number().int().min(0).optional(),
  adr: z.number().min(0).max(500).optional(),
  kastPct: z.number().min(0).max(100).optional(),
  rating: z.number().min(0).max(5).optional(),
  hsPct: z.number().min(0).max(100).optional(),
  openingKills: z.number().int().min(0).optional(),
  openingDeaths: z.number().int().min(0).optional(),
  awpKills: z.number().int().min(0).optional(),
  utilityDamage: z.number().int().min(0).optional(),
  flashAssists: z.number().int().min(0).optional(),
  clutchesWon: z.number().int().min(0).optional(),
  mvps: z.number().int().min(0).optional(),
  extraStats: z.record(z.string(), z.union([z.number(), z.string(), z.boolean()])).optional(),
})

export const matchSeriesDetailsSchema = z
  .object({
    maps: z
      .array(
        z.object({
          map: z.string().trim().min(1).max(60),
          mode: z.string().trim().max(60).optional(),
          teamA: z.number().int().min(0).max(99),
          teamB: z.number().int().min(0).max(99),
          winner: z.enum(['teamA', 'teamB', 'draw']).optional(),
          duration: z.string().trim().max(20).optional(),
          mvp: z.string().trim().max(80).optional(),
          teamAStartingSide: mapSideSchema.optional(),
          teamAHalf1: z.number().int().min(0).max(99).optional(),
          teamAHalf2: z.number().int().min(0).max(99).optional(),
          teamBHalf1: z.number().int().min(0).max(99).optional(),
          teamBHalf2: z.number().int().min(0).max(99).optional(),
          halfScores: z
            .array(
              z.object({
                label: z.string().trim().min(1).max(30),
                teamA: z.number().int().min(0).max(99),
                teamB: z.number().int().min(0).max(99),
                sideA: mapSideSchema.optional(),
              })
            )
            .max(12)
            .optional(),
          overtimes: z
            .array(
              z.object({
                otNumber: z.number().int().min(1).max(20),
                teamA: z.number().int().min(0).max(99),
                teamB: z.number().int().min(0).max(99),
                sideA: mapSideSchema.optional(),
              })
            )
            .max(20)
            .optional(),
          teamStats: z
            .object({
              teamA: mapTeamStatsSchema,
              teamB: mapTeamStatsSchema,
            })
            .optional(),
          rounds: z.array(mapRoundSchema).max(120).optional(),
          playerStats: z.array(mapPlayerStatSchema).max(30).optional(),
          statsSourceUrl: optionalUrlSchema.optional(),
          draft: z
            .object({
              teamAPicks: z.array(z.string().trim().max(60)).max(10).optional(),
              teamABans: z.array(z.string().trim().max(60)).max(10).optional(),
              teamBPicks: z.array(z.string().trim().max(60)).max(10).optional(),
              teamBBans: z.array(z.string().trim().max(60)).max(10).optional(),
            })
            .optional(),
        })
      )
      .default([]),
    bestOf: z.number().int().min(1).max(9).optional(),
    casters: z.array(z.string().trim().max(60)).max(12).optional(),
    round: z.string().trim().max(80).optional(),
    roundOrder: z.number().int().min(0).max(50).optional(),
    bracketSide: z.enum(BRACKET_SECTION_VALUES).optional(),
    slotOrder: z.number().int().min(0).max(200).optional(),
    group: z.string().trim().max(32).nullable().optional(),
    teamATbdLabel: z.string().trim().max(80).nullable().optional(),
    teamBTbdLabel: z.string().trim().max(80).nullable().optional(),
    nextMatchLabel: z.string().trim().max(100).nullable().optional(),
    loserNextLabel: z.string().trim().max(100).nullable().optional(),
    matchUrl: optionalUrlSchema.optional(),
  })
  .default({ maps: [] })

export const seriesMatchSaveSchema = z.object({
  matchId: z.string().uuid().optional(),
  tournamentId: z.string().uuid(),
  stageId: z.string().uuid().nullable().optional(),
  groupName: z.string().trim().max(60).nullable().optional(),
  title: z.string().trim().min(2, 'Match title required').max(120),
  status: z.enum(['scheduled', 'live', 'completed']).default('completed'),
  scheduledAt: z.string().trim().max(60).nullable().optional(),
  streamUrl: optionalUrlSchema,
  teamAId: z.string().uuid().nullable().optional(),
  teamBId: z.string().uuid().nullable().optional(),
  teamAScore: z.number().int().min(0).max(20).default(0),
  teamBScore: z.number().int().min(0).max(20).default(0),
  seriesDetails: matchSeriesDetailsSchema,
  playerStats: z.array(matchPlayerStatInputSchema).default([]),
})

export const saveTournamentFixtureSchema = z.object({
  tournamentId: z.string().uuid(),
  replaceExisting: z.boolean().default(false),
  matches: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        stageName: z.string().trim().min(1).max(80).optional(),
        stageType: z
          .enum(['lobby_points', 'bracket', 'swiss', 'group_stage'])
          .optional(),
        groupName: z.string().trim().max(60).nullable().optional(),
        title: z.string().trim().min(1).max(120),
        status: z.enum(['scheduled', 'live', 'completed']).default('scheduled'),
        streamUrl: optionalUrlSchema.optional(),
        teamAId: z.string().uuid().nullable().optional(),
        teamBId: z.string().uuid().nullable().optional(),
        teamAScore: z.number().int().min(0).max(20).default(0),
        teamBScore: z.number().int().min(0).max(20).default(0),
        seriesDetails: matchSeriesDetailsSchema,
      })
    )
    .min(1, 'Provide at least 1 fixture match')
    .max(200),
})

export const reviewActionSchema = z.object({
  id: z.string().uuid(),
  decision: z.enum(['approved', 'returned', 'rejected']),
  reviewNote: z.string().trim().max(500).optional().nullable(),
})

export const resubmitReviewItemSchema = z.object({
  id: z.string().uuid(),
  payload: z.record(z.string(), z.unknown()).optional(),
  sourceUrl: optionalUrlSchema,
  resubmitNote: z.string().trim().max(500).optional().nullable(),
})

export const withdrawReviewItemSchema = z.object({
  id: z.string().uuid(),
})

export const sendCmsAlertSchema = z.object({
  audienceType: z.enum([
    'all',
    'users',
    'role',
    'roles',
    'approval_mode',
    'direct_publish',
    'game',
  ]),
  targetEmails: z.array(z.string().trim().email()).default([]),
  targetRole: z.string().trim().max(50).optional().nullable(),
  targetRoles: z.array(z.string().trim().max(50)).default([]),
  targetGameId: z.string().trim().max(120).optional().nullable(),
  excludeEmails: z.array(z.string().trim().email()).default([]),
  includeSelf: z.boolean().default(true),
  category: z.string().trim().min(2).max(50).default('announcement'),
  severity: z.enum(['info', 'success', 'warning', 'critical']).default('info'),
  title: z.string().trim().min(2, 'Title is required').max(140),
  message: z.string().trim().min(2, 'Message is required').max(2000),
  actionUrl: z.string().trim().max(240).optional().nullable(),
  actionLabel: z.string().trim().max(60).optional().nullable(),
})

export const updateAlertRuleSchema = z.object({
  ruleKey: z.string().trim().min(2).max(80),
  isEnabled: z.boolean(),
  config: z.record(z.string(), z.unknown()).optional(),
})

export const markNotificationsReadSchema = z.object({
  ids: z.array(z.string().uuid()).optional(),
  markAll: z.boolean().optional(),
})

export const verifyEntitySchema = z.object({
  entityType: z.enum(['game', 'org', 'player', 'codex_entry']),
  id: z.string().uuid(),
  verified: z.boolean(),
})

export const changeOwnPasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .trim()
    .min(6, 'New password must be at least 6 characters')
    .max(128),
})

export const bulkImportOrgsSchema = z.object({
  skipDuplicates: z.boolean().default(true),
  sourceUrl: optionalUrlSchema,
  rows: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(120),
        shortCode: z.string().trim().min(1).max(16),
        region: z.string().trim().min(2).max(30).default('IN'),
        country: z.preprocess(
          (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
          z.string().trim().min(2).max(60).default('India')
        ),
        foundedYear: z.number().int().min(1995).max(2035).optional().nullable(),
        disbandedYear: z.number().int().min(1995).max(2035).optional().nullable(),
        headquarters: z.string().trim().max(120).optional().nullable(),
        ceo: z.string().trim().max(120).optional().nullable(),
        founders: z.array(z.string().trim().min(1)).default([]),
        sponsors: z.array(z.string().trim().min(1)).default([]),
        websiteUrl: optionalUrlSchema,
        status: z.enum(['active', 'inactive', 'disbanded']).default('active'),
        aliases: z.array(z.string().trim().min(1)).default([]),
        games: z.array(z.string().trim().min(1)).default([]),
      })
    )
    .min(1, 'Provide at least 1 organization row')
    .max(200),
})

export const bulkImportPlayersSchema = z.object({
  skipDuplicates: z.boolean().default(true),
  sourceUrl: optionalUrlSchema,
  rows: z
    .array(
      z.object({
        ign: z.string().trim().min(1).max(60),
        realName: z.string().trim().max(120).optional().nullable(),
        gameId: z.string().uuid(),
        currentOrgId: z.string().uuid().optional().nullable(),
        nationality: z.string().trim().min(2).max(60).default('India'),
        role: z.string().trim().min(1).max(60),
        status: z
          .enum(['active', 'benched', 'loaned', 'free_agent', 'retired'])
          .default('active'),
        baselineElims: z.number().int().min(0).default(0),
        baselineMatches: z.number().int().min(0).default(0),
        statsSourceNote: z.string().trim().max(500).optional().nullable(),
        sourceUrl: optionalUrlSchema,
      })
    )
    .min(1, 'Provide at least 1 player row')
    .max(200),
})

export const bulkImportCreatorsSchema = z.object({
  skipDuplicates: z.boolean().default(true),
  sourceUrl: optionalUrlSchema,
  rows: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(120),
        realName: z.string().trim().max(120).optional().nullable(),
        orgId: z.string().uuid().optional().nullable(),
        primaryGameId: z.string().uuid().optional().nullable(),
        category: z
          .enum([
            'Content Creator',
            'Streamer',
            'YouTuber',
            'Coach / Analyst',
            'Caster',
          ])
          .default('Content Creator'),
        nationality: z.string().trim().min(2).max(60).default('India'),
        bio: z.string().trim().max(2000).optional().nullable(),
        socials: socialProfilesSchema,
        status: z.enum(['active', 'former', 'hiatus']).default('active'),
        sourceUrl: optionalUrlSchema,
      })
    )
    .min(1, 'Provide at least 1 creator row')
    .max(200),
})

export const submitContributorApplicationSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email address is required').max(180),
  discordHandle: z.string().trim().max(100).optional().nullable(),
  socialOrPortfolioUrl: optionalUrlSchema,
  country: z.string().trim().min(2).max(60).default('India'),
  requestedRole: z
    .enum([
      'contributor',
      'team_coordinator',
      'game_editor',
      'tournament_scorer',
      'rostermania_editor',
      'media_curator',
      'writer',
    ])
    .default('contributor'),
  contributionFocus: z
    .array(z.string().trim().min(1))
    .min(1, 'Select at least one area you want to contribute to')
    .max(12),
  targetGameIds: z.array(z.string().uuid()).default([]),
  allGamesRequested: z.boolean().default(false),
  targetOrgsNote: z.string().trim().max(500).optional().nullable(),
  pitchSummary: z
    .string()
    .trim()
    .min(20, 'Please tell us why you want to contribute (at least 20 characters)')
    .max(3000),
  experienceLevel: z
    .enum([
      'beginner',
      'community',
      'experienced_liquipedia',
      'tournament_admin',
    ])
    .default('community'),
  weeklyHours: z.string().trim().max(60).optional().nullable(),
  sampleProofLinks: z.array(httpUrlSchema).max(10).default([]),
})

export const processContributorApplicationSchema = z.object({
  id: z.string().uuid(),
  decision: z.enum(['shortlisted', 'rejected', 'approved']),
  reviewNote: z.string().trim().max(500).optional().nullable(),
  email: z.string().trim().email().optional(),
  displayName: z.string().trim().min(2).max(100).optional(),
  password: z
    .string()
    .trim()
    .min(6, 'Password must be at least 6 characters')
    .max(128)
    .optional(),
  role: z
    .enum([
      'super_admin',
      'team_coordinator',
      'managing_editor',
      'stats_lead',
      'game_lead',
      'game_reviewer',
      'game_editor',
      'tournament_scorer',
      'rostermania_editor',
      'media_curator',
      'contributor',
      'writer',
    ])
    .optional(),
  assignedGameIds: z.array(z.string().uuid()).default([]),
  allGamesAccess: z.boolean().default(false),
  requireApproval: z.boolean().optional(),
  canPublishDirectly: z.boolean().optional(),
})

export const codexFieldDefSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, 'Field key is required')
    .max(60)
    .regex(/^[a-zA-Z0-9_]+$/, 'Field key must be alphanumeric/underscore'),
  label: z.string().trim().min(1, 'Field label is required').max(80),
  type: z.enum(['text', 'number', 'select', 'boolean', 'tags', 'textarea']),
  unit: z.string().trim().max(24).optional(),
  options: z.array(z.string().trim().min(1)).optional(),
  placeholder: z.string().trim().max(120).optional(),
  required: z.boolean().optional(),
  showInTable: z.boolean().optional(),
  group: z.string().trim().max(40).optional(),
})

export const upsertCodexCategorySchema = z.object({
  id: z.string().uuid().optional(),
  gameId: z.string().uuid('Select a valid game'),
  slug: z.string().trim().min(2).max(60).optional(),
  name: z.string().trim().min(2, 'Category name is required').max(80),
  singularName: z.string().trim().min(1).max(40).default('Item'),
  description: z.string().trim().max(500).optional().nullable(),
  iconKey: z
    .enum([
      'crosshair',
      'car',
      'flame',
      'wrench',
      'shield',
      'heart',
      'map',
      'users',
      'sparkles',
      'cpu',
      'box',
    ])
    .default('box'),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Invalid hex color')
    .default('#8B5CF6'),
  subCategories: z.array(z.string().trim().min(1).max(60)).default([]),
  attributeSchema: z.array(codexFieldDefSchema).default([]),
  variantColumns: z.array(z.string().trim().min(1).max(60)).default([]),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
})

export const applyCodexTemplateSchema = z.object({
  gameId: z.string().uuid('Select a valid game'),
  packId: z.string().trim().min(2).max(60),
  overwriteExisting: z.boolean().default(false),
})

export const codexRequirementItemSchema = z.object({
  relation: z.string().trim().min(1, 'Relation label is required').max(60),
  item: z.string().trim().min(1, 'Required item is required').max(120),
  detail: z.string().trim().max(240).optional(),
})

export const codexVariantRowSchema = z.object({
  label: z.string().trim().min(1, 'Row label is required').max(80),
  values: z.record(z.string(), z.string()).default({}),
})

export const codexExtraSpecSchema = z.object({
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(240),
})

export const upsertCodexEntrySchema = z.object({
  id: z.string().uuid().optional(),
  gameId: z.string().uuid('Select a valid game'),
  categoryId: z.string().uuid('Select a valid category'),
  slug: z.string().trim().min(2).max(80).optional(),
  name: z.string().trim().min(1, 'Entry name is required').max(120),
  subCategory: z.string().trim().max(80).optional().nullable(),
  rarityOrTier: z.string().trim().max(80).optional().nullable(),
  patchVersion: z.string().trim().max(60).optional().nullable(),
  summary: z.string().trim().max(500).optional().nullable(),
  descriptionMarkdown: z.string().trim().max(15000).optional().nullable(),
  imageUrl: optionalUrlSchema,
  galleryUrls: galleryUrlsSchema,
  tags: z.array(z.string().trim().min(1).max(60)).default([]),
  attributes: z.record(z.string(), z.unknown()).default({}),
  requirements: z.array(codexRequirementItemSchema).default([]),
  variants: z.array(codexVariantRowSchema).default([]),
  extraSpecs: z
    .union([z.array(codexExtraSpecSchema), z.record(z.string(), z.unknown())])
    .default([]),
  sourceUrl: optionalUrlSchema,
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
})

export const bulkImportCodexEntriesSchema = z.object({
  gameId: z.string().uuid('Select a valid game'),
  categoryId: z.string().uuid('Select a valid category'),
  skipDuplicates: z.boolean().default(true),
  sourceUrl: optionalUrlSchema,
  rows: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        subCategory: z.string().trim().max(80).optional().nullable(),
        rarityOrTier: z.string().trim().max(80).optional().nullable(),
        patchVersion: z.string().trim().max(60).optional().nullable(),
        summary: z.string().trim().max(500).optional().nullable(),
        tags: z.array(z.string().trim().min(1)).default([]),
        attributes: z.record(z.string(), z.unknown()).default({}),
        requirements: z.array(codexRequirementItemSchema).default([]),
        sourceUrl: optionalUrlSchema,
      })
    )
    .min(1, 'Provide at least 1 codex entry row')
    .max(200),
})
