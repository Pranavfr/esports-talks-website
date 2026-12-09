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

export function isHeadToHeadEngine(value: string | null | undefined): boolean {
  return getGameEngineMeta(value).scoringModel === 'head_to_head'
}

export function isLobbyPointsEngine(value: string | null | undefined): boolean {
  return getGameEngineMeta(value).scoringModel === 'lobby_points'
}
