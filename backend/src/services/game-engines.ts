export const GAME_ENGINE_VALUES = [
  'battle_royale',
  'series_bracket',
  'moba_5v5',
  'team_match',
  'solo_1v1',
  'league_points',
] as const

export type GameEngineType = (typeof GAME_ENGINE_VALUES)[number]

export interface GameEngineMeta {
  value: GameEngineType
  label: string
  shortLabel: string
  scoringModel: 'lobby_points' | 'head_to_head'
  defaultRoles: string[]
  defaultMaps: string[]
  description: string
}

export const GAME_ENGINE_OPTIONS: GameEngineMeta[] = [
  {
    value: 'battle_royale',
    label: 'Battle Royale (Lobby Points)',
    shortLabel: 'Battle Royale',
    scoringModel: 'lobby_points',
    defaultRoles: ['IGL', 'Assaulter', 'Entry Fragger', 'Support', 'Sniper'],
    defaultMaps: ['Erangel', 'Miramar', 'Sanhok', 'Rondo'],
    description:
      'Multi-team lobby standings calculated from placement + elimination points (BGMI, PUBG Mobile, Free Fire, Apex).',
  },
  {
    value: 'series_bracket',
    label: '5v5 Tactical Shooter (BO1–BO5)',
    shortLabel: '5v5 Tactical',
    scoringModel: 'head_to_head',
    defaultRoles: ['Duelist', 'Controller', 'Initiator', 'Sentinel', 'Flex'],
    defaultMaps: ['Ascent', 'Bind', 'Haven', 'Lotus', 'Sunset'],
    description:
      'Head-to-head BO1/BO3/BO5 map series & brackets (Valorant, CS2, Rainbow Six).',
  },
  {
    value: 'moba_5v5',
    label: '5v5 MOBA Arena (Draft & Lanes)',
    shortLabel: '5v5 MOBA',
    scoringModel: 'head_to_head',
    defaultRoles: ['EXP Lane', 'Gold Lane', 'Jungle', 'Mid Lane', 'Roam'],
    defaultMaps: ['Land of Dawn', "Summoner's Rift", 'Dota Arena', 'Theia'],
    description:
      'Lane/draft 5v5 head-to-head series & brackets (MLBB, Dota 2, Honor of Kings, LoL, Pokemon Unite).',
  },
  {
    value: 'team_match',
    label: 'Team Arena / Multiplayer (3v3–6v6)',
    shortLabel: 'Team Arena',
    scoringModel: 'head_to_head',
    defaultRoles: ['Slayer', 'Objective', 'Support', 'Anchor', 'Flex'],
    defaultMaps: ['Hardpoint', 'Search & Destroy', 'Control'],
    description:
      'Squad head-to-head round or mode sets (CODM MP, Rocket League, Brawl Stars, Overwatch 2).',
  },
  {
    value: 'solo_1v1',
    label: '1v1 Duel / Fighting / Sports',
    shortLabel: '1v1 Duel',
    scoringModel: 'head_to_head',
    defaultRoles: ['Solo Competitor', 'Captain', 'Coach'],
    defaultMaps: ['Main Stage', 'Winners Bracket', 'Losers Bracket'],
    description:
      '1v1 head-to-head sets & brackets (Tekken 8, Street Fighter 6, EA FC, eFootball, Clash Royale).',
  },
  {
    value: 'league_points',
    label: 'Point Circuit / Race / Autobattler',
    shortLabel: 'Point Circuit',
    scoringModel: 'lobby_points',
    defaultRoles: ['Driver', 'Solo Competitor', 'Strategist', 'Reserve'],
    defaultMaps: ['Race 1', 'Sprint', 'Feature Race'],
    description:
      'Multi-entrant placement + bonus points per round or race (F1 Esports, TFT, Trackmania, Chess Circuit).',
  },
]

const ENGINE_MAP = new Map<GameEngineType, GameEngineMeta>(
  GAME_ENGINE_OPTIONS.map((opt) => [opt.value, opt])
)

export function normalizeGameEngine(
  value: string | null | undefined
): GameEngineType {
  if (value && ENGINE_MAP.has(value as GameEngineType)) {
    return value as GameEngineType
  }
  return 'battle_royale'
}

export function getGameEngineMeta(
  value: string | null | undefined
): GameEngineMeta {
  return ENGINE_MAP.get(normalizeGameEngine(value))!
}

export const GAME_PLATFORM_VALUES = [
  'mobile',
  'pc',
  'console',
  'cross_platform',
] as const

export type GamePlatformType = (typeof GAME_PLATFORM_VALUES)[number]

export interface GamePlatformMeta {
  value: GamePlatformType
  label: string
  shortLabel: string
  description: string
}

export const GAME_PLATFORM_OPTIONS: GamePlatformMeta[] = [
  {
    value: 'pc',
    label: 'PC Oriented',
    shortLabel: 'PC',
    description: 'Primary esports circuit played on PC (e.g. CS2, VALORANT, Dota 2, LoL).',
  },
  {
    value: 'mobile',
    label: 'Mobile Oriented',
    shortLabel: 'Mobile',
    description: 'Primary esports circuit played on Mobile devices (e.g. BGMI, MLBB, Free Fire, Brawl Stars).',
  },
  {
    value: 'console',
    label: 'Console Oriented',
    shortLabel: 'Console',
    description: 'Primary esports circuit played on Console (e.g. Gran Turismo 7, Smash Ultimate, Pokémon VGC).',
  },
  {
    value: 'cross_platform',
    label: 'Cross-Platform (PC / Console / Mobile)',
    shortLabel: 'Cross-Platform',
    description: 'Competitive play spans multiple platforms or input ecosystems (e.g. Fortnite, Rocket League, TEKKEN 8).',
  },
]

const PLATFORM_MAP = new Map<GamePlatformType, GamePlatformMeta>(
  GAME_PLATFORM_OPTIONS.map((opt) => [opt.value, opt])
)

export function normalizeGamePlatform(
  value: string | null | undefined
): GamePlatformType {
  if (value && PLATFORM_MAP.has(value as GamePlatformType)) {
    return value as GamePlatformType
  }
  return 'pc'
}

export function getGamePlatformMeta(
  value: string | null | undefined
): GamePlatformMeta {
  return PLATFORM_MAP.get(normalizeGamePlatform(value))!
}

export function isHeadToHeadEngine(value: string | null | undefined): boolean {
  return getGameEngineMeta(value).scoringModel === 'head_to_head'
}

export function isLobbyPointsEngine(value: string | null | undefined): boolean {
  return getGameEngineMeta(value).scoringModel === 'lobby_points'
}
