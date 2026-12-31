export interface GameCardTheme {
  backdrop: string
  /** CSS border accent on hover / top rail */
  accentHex: string
  /** Subtle RGBA tint for matte gradient wash */
  washRgba: string
  /** Tailwind text color class for game badge / accent */
  textClass: string
  /** Tailwind border color class for subtle top accent rail */
  topRailClass: string
  /** Tailwind hover border class for player pill cards */
  playerHoverBorder: string
}

const BY_SLUG: Record<string, GameCardTheme> = {
  // Battle Royale — Mobile & PC
  bgmi: {
    backdrop: '/home-bgmi-card-bg.webp',
    accentHex: '#F59E0B',
    washRgba: 'rgba(245, 158, 11, 0.14)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/80',
    playerHoverBorder: 'hover:border-amber-400/45',
  },
  pubgm: {
    backdrop: '/home-bgmi-card-bg.webp',
    accentHex: '#F59E0B',
    washRgba: 'rgba(245, 158, 11, 0.14)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/80',
    playerHoverBorder: 'hover:border-amber-400/45',
  },
  pubg: {
    backdrop: '/home-bgmi-card-bg.webp',
    accentHex: '#EAB308',
    washRgba: 'rgba(234, 179, 8, 0.13)',
    textClass: 'text-yellow-300',
    topRailClass: 'border-t-yellow-400/80',
    playerHoverBorder: 'hover:border-yellow-400/45',
  },
  'new-state-mobile': {
    backdrop: '/home-bgmi-card-bg.webp',
    accentHex: '#FBBF24',
    washRgba: 'rgba(251, 191, 36, 0.12)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/75',
    playerHoverBorder: 'hover:border-amber-400/40',
  },
  'free-fire': {
    backdrop: '/games-bg/free-fire.webp',
    accentHex: '#F97316',
    washRgba: 'rgba(249, 115, 22, 0.16)',
    textClass: 'text-orange-300',
    topRailClass: 'border-t-orange-500/85',
    playerHoverBorder: 'hover:border-orange-400/50',
  },
  apex: {
    backdrop: '/games-bg/apex.webp',
    accentHex: '#EF4444',
    washRgba: 'rgba(239, 68, 68, 0.16)',
    textClass: 'text-red-300',
    topRailClass: 'border-t-red-500/85',
    playerHoverBorder: 'hover:border-red-400/50',
  },
  fortnite: {
    backdrop: '/games-bg/fortnite.webp',
    accentHex: '#A78BFA',
    washRgba: 'rgba(139, 92, 246, 0.16)',
    textClass: 'text-violet-300',
    topRailClass: 'border-t-violet-400/85',
    playerHoverBorder: 'hover:border-violet-400/50',
  },

  // Tactical Shooters
  valorant: {
    backdrop: '/home-val-card-bg.webp',
    accentHex: '#FB7185',
    washRgba: 'rgba(244, 63, 94, 0.15)',
    textClass: 'text-rose-300',
    topRailClass: 'border-t-rose-500/85',
    playerHoverBorder: 'hover:border-rose-400/50',
  },
  cs2: {
    backdrop: '/home-cs2-card-bg.webp',
    accentHex: '#FBBF24',
    washRgba: 'rgba(245, 158, 11, 0.14)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-500/80',
    playerHoverBorder: 'hover:border-amber-400/45',
  },
  r6: {
    backdrop: '/games-bg/r6.webp',
    accentHex: '#38BDF8',
    washRgba: 'rgba(56, 189, 248, 0.14)',
    textClass: 'text-sky-300',
    topRailClass: 'border-t-sky-400/80',
    playerHoverBorder: 'hover:border-sky-400/45',
  },
  cod: {
    backdrop: '/games-bg/cod.webp',
    accentHex: '#34D399',
    washRgba: 'rgba(16, 185, 129, 0.14)',
    textClass: 'text-emerald-300',
    topRailClass: 'border-t-emerald-400/80',
    playerHoverBorder: 'hover:border-emerald-400/45',
  },
  codm: {
    backdrop: '/games-bg/cod.webp',
    accentHex: '#4ADE80',
    washRgba: 'rgba(34, 197, 94, 0.14)',
    textClass: 'text-emerald-300',
    topRailClass: 'border-t-emerald-400/80',
    playerHoverBorder: 'hover:border-emerald-400/45',
  },
  warzone: {
    backdrop: '/games-bg/cod.webp',
    accentHex: '#10B981',
    washRgba: 'rgba(16, 185, 129, 0.14)',
    textClass: 'text-emerald-300',
    topRailClass: 'border-t-emerald-500/80',
    playerHoverBorder: 'hover:border-emerald-400/45',
  },
  ow2: {
    backdrop: '/games-bg/ow2.webp',
    accentHex: '#FB923C',
    washRgba: 'rgba(251, 146, 60, 0.15)',
    textClass: 'text-orange-300',
    topRailClass: 'border-t-orange-400/85',
    playerHoverBorder: 'hover:border-orange-400/50',
  },
  'marvel-rivals': {
    backdrop: '/games-bg/ow2.webp',
    accentHex: '#F43F5E',
    washRgba: 'rgba(244, 63, 94, 0.14)',
    textClass: 'text-rose-300',
    topRailClass: 'border-t-rose-400/80',
    playerHoverBorder: 'hover:border-rose-400/45',
  },
  crossfire: {
    backdrop: '/games-bg/cod.webp',
    accentHex: '#F59E0B',
    washRgba: 'rgba(245, 158, 11, 0.13)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/75',
    playerHoverBorder: 'hover:border-amber-400/40',
  },
  standoff2: {
    backdrop: '/home-cs2-card-bg.webp',
    accentHex: '#FBBF24',
    washRgba: 'rgba(251, 191, 36, 0.13)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/75',
    playerHoverBorder: 'hover:border-amber-400/40',
  },
  'standoff-2': {
    backdrop: '/home-cs2-card-bg.webp',
    accentHex: '#FBBF24',
    washRgba: 'rgba(251, 191, 36, 0.13)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/75',
    playerHoverBorder: 'hover:border-amber-400/40',
  },
  'halo-infinite': {
    backdrop: '/games-bg/r6.webp',
    accentHex: '#22D3EE',
    washRgba: 'rgba(34, 211, 238, 0.14)',
    textClass: 'text-cyan-300',
    topRailClass: 'border-t-cyan-400/80',
    playerHoverBorder: 'hover:border-cyan-400/45',
  },
  fragpunk: {
    backdrop: '/home-val-card-bg.webp',
    accentHex: '#F472B6',
    washRgba: 'rgba(244, 114, 182, 0.14)',
    textClass: 'text-pink-300',
    topRailClass: 'border-t-pink-400/80',
    playerHoverBorder: 'hover:border-pink-400/45',
  },
  'the-finals': {
    backdrop: '/games-bg/apex.webp',
    accentHex: '#FB7185',
    washRgba: 'rgba(251, 113, 133, 0.14)',
    textClass: 'text-rose-300',
    topRailClass: 'border-t-rose-400/80',
    playerHoverBorder: 'hover:border-rose-400/45',
  },
  deadlock: {
    backdrop: '/games-bg/dota2.webp',
    accentHex: '#F59E0B',
    washRgba: 'rgba(245, 158, 11, 0.13)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/75',
    playerHoverBorder: 'hover:border-amber-400/40',
  },

  // MOBAs
  lol: {
    backdrop: '/home-lol-card-bg.webp',
    accentHex: '#38BDF8',
    washRgba: 'rgba(14, 165, 233, 0.15)',
    textClass: 'text-sky-300',
    topRailClass: 'border-t-sky-400/85',
    playerHoverBorder: 'hover:border-sky-400/50',
  },
  'wild-rift': {
    backdrop: '/home-lol-card-bg.webp',
    accentHex: '#38BDF8',
    washRgba: 'rgba(56, 189, 248, 0.14)',
    textClass: 'text-sky-300',
    topRailClass: 'border-t-sky-400/80',
    playerHoverBorder: 'hover:border-sky-400/45',
  },
  tft: {
    backdrop: '/home-lol-card-bg.webp',
    accentHex: '#FBBF24',
    washRgba: 'rgba(251, 191, 36, 0.13)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/75',
    playerHoverBorder: 'hover:border-amber-400/40',
  },
  dota2: {
    backdrop: '/games-bg/dota2.webp',
    accentHex: '#EF4444',
    washRgba: 'rgba(220, 38, 38, 0.16)',
    textClass: 'text-red-300',
    topRailClass: 'border-t-red-500/85',
    playerHoverBorder: 'hover:border-red-400/50',
  },
  mlbb: {
    backdrop: '/games-bg/mlbb.webp',
    accentHex: '#60A5FA',
    washRgba: 'rgba(59, 130, 246, 0.16)',
    textClass: 'text-blue-300',
    topRailClass: 'border-t-blue-400/85',
    playerHoverBorder: 'hover:border-blue-400/50',
  },
  hok: {
    backdrop: '/games-bg/hok.webp',
    accentHex: '#FBBF24',
    washRgba: 'rgba(245, 158, 11, 0.15)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/85',
    playerHoverBorder: 'hover:border-amber-400/50',
  },
  aov: {
    backdrop: '/games-bg/hok.webp',
    accentHex: '#F59E0B',
    washRgba: 'rgba(245, 158, 11, 0.14)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/80',
    playerHoverBorder: 'hover:border-amber-400/45',
  },
  pu: {
    backdrop: '/games-bg/mlbb.webp',
    accentHex: '#FACC15',
    washRgba: 'rgba(250, 204, 21, 0.14)',
    textClass: 'text-yellow-300',
    topRailClass: 'border-t-yellow-400/80',
    playerHoverBorder: 'hover:border-yellow-400/45',
  },
  'smite-2': {
    backdrop: '/games-bg/hok.webp',
    accentHex: '#FBBF24',
    washRgba: 'rgba(251, 191, 36, 0.14)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/80',
    playerHoverBorder: 'hover:border-amber-400/45',
  },

  // Sports, Racing & Strategy
  'rocket-league': {
    backdrop: '/games-bg/rocket-league.webp',
    accentHex: '#3B82F6',
    washRgba: 'rgba(59, 130, 246, 0.16)',
    textClass: 'text-blue-300',
    topRailClass: 'border-t-blue-500/85',
    playerHoverBorder: 'hover:border-blue-400/50',
  },
  eafc: {
    backdrop: '/games-bg/eafc.webp',
    accentHex: '#22C55E',
    washRgba: 'rgba(34, 197, 94, 0.15)',
    textClass: 'text-emerald-300',
    topRailClass: 'border-t-emerald-400/85',
    playerHoverBorder: 'hover:border-emerald-400/50',
  },
  efootball: {
    backdrop: '/games-bg/eafc.webp',
    accentHex: '#3B82F6',
    washRgba: 'rgba(59, 130, 246, 0.15)',
    textClass: 'text-blue-300',
    topRailClass: 'border-t-blue-400/85',
    playerHoverBorder: 'hover:border-blue-400/50',
  },
  'nba-2k': {
    backdrop: '/games-bg/eafc.webp',
    accentHex: '#F97316',
    washRgba: 'rgba(249, 115, 22, 0.14)',
    textClass: 'text-orange-300',
    topRailClass: 'border-t-orange-400/80',
    playerHoverBorder: 'hover:border-orange-400/45',
  },
  tm: {
    backdrop: '/games-bg/rocket-league.webp',
    accentHex: '#10B981',
    washRgba: 'rgba(16, 185, 129, 0.14)',
    textClass: 'text-emerald-300',
    topRailClass: 'border-t-emerald-400/80',
    playerHoverBorder: 'hover:border-emerald-400/45',
  },
  rennsport: {
    backdrop: '/games-bg/rocket-league.webp',
    accentHex: '#38BDF8',
    washRgba: 'rgba(56, 189, 248, 0.14)',
    textClass: 'text-sky-300',
    topRailClass: 'border-t-sky-400/80',
    playerHoverBorder: 'hover:border-sky-400/45',
  },
  f1: {
    backdrop: '/games-bg/rocket-league.webp',
    accentHex: '#EF4444',
    washRgba: 'rgba(239, 68, 68, 0.14)',
    textClass: 'text-red-300',
    topRailClass: 'border-t-red-400/80',
    playerHoverBorder: 'hover:border-red-400/45',
  },

  // Fighting Games
  sf6: {
    backdrop: '/games-bg/fighting.webp',
    accentHex: '#EC4899',
    washRgba: 'rgba(236, 72, 153, 0.16)',
    textClass: 'text-pink-300',
    topRailClass: 'border-t-pink-500/85',
    playerHoverBorder: 'hover:border-pink-400/50',
  },
  'tekken-8': {
    backdrop: '/games-bg/fighting.webp',
    accentHex: '#F43F5E',
    washRgba: 'rgba(244, 63, 94, 0.16)',
    textClass: 'text-rose-300',
    topRailClass: 'border-t-rose-500/85',
    playerHoverBorder: 'hover:border-rose-400/50',
  },
  'fatal-fury': {
    backdrop: '/games-bg/fighting.webp',
    accentHex: '#F59E0B',
    washRgba: 'rgba(245, 158, 11, 0.15)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/85',
    playerHoverBorder: 'hover:border-amber-400/50',
  },
  mk1: {
    backdrop: '/games-bg/fighting.webp',
    accentHex: '#F97316',
    washRgba: 'rgba(249, 115, 22, 0.15)',
    textClass: 'text-orange-300',
    topRailClass: 'border-t-orange-400/80',
    playerHoverBorder: 'hover:border-orange-400/45',
  },
  ggst: {
    backdrop: '/games-bg/fighting.webp',
    accentHex: '#EF4444',
    washRgba: 'rgba(239, 68, 68, 0.15)',
    textClass: 'text-red-300',
    topRailClass: 'border-t-red-400/80',
    playerHoverBorder: 'hover:border-red-400/45',
  },
  ssbu: {
    backdrop: '/games-bg/fighting.webp',
    accentHex: '#F472B6',
    washRgba: 'rgba(244, 114, 182, 0.14)',
    textClass: 'text-pink-300',
    topRailClass: 'border-t-pink-400/80',
    playerHoverBorder: 'hover:border-pink-400/45',
  },
  '2xko': {
    backdrop: '/games-bg/fighting.webp',
    accentHex: '#84CC16',
    washRgba: 'rgba(132, 204, 22, 0.15)',
    textClass: 'text-lime-300',
    topRailClass: 'border-t-lime-400/85',
    playerHoverBorder: 'hover:border-lime-400/50',
  },

  // Mobile Strategy / Supercell / Others
  'clash-of-clans': {
    backdrop: '/games-bg/hok.webp',
    accentHex: '#F59E0B',
    washRgba: 'rgba(245, 158, 11, 0.14)',
    textClass: 'text-amber-300',
    topRailClass: 'border-t-amber-400/80',
    playerHoverBorder: 'hover:border-amber-400/45',
  },
  'clash-royale': {
    backdrop: '/games-bg/mlbb.webp',
    accentHex: '#60A5FA',
    washRgba: 'rgba(96, 165, 250, 0.15)',
    textClass: 'text-blue-300',
    topRailClass: 'border-t-blue-400/80',
    playerHoverBorder: 'hover:border-blue-400/45',
  },
  'brawl-stars': {
    backdrop: '/games-bg/fortnite.webp',
    accentHex: '#FACC15',
    washRgba: 'rgba(250, 204, 21, 0.15)',
    textClass: 'text-yellow-300',
    topRailClass: 'border-t-yellow-400/85',
    playerHoverBorder: 'hover:border-yellow-400/50',
  },
  chess: {
    backdrop: '/games-bg/hok.webp',
    accentHex: '#E5E7EB',
    washRgba: 'rgba(229, 231, 235, 0.10)',
    textClass: 'text-zinc-200',
    topRailClass: 'border-t-zinc-300/70',
    playerHoverBorder: 'hover:border-zinc-300/40',
  },
  sc2: {
    backdrop: '/games-bg/r6.webp',
    accentHex: '#60A5FA',
    washRgba: 'rgba(59, 130, 246, 0.15)',
    textClass: 'text-blue-300',
    topRailClass: 'border-t-blue-400/80',
    playerHoverBorder: 'hover:border-blue-400/45',
  },
  naraka: {
    backdrop: '/games-bg/dota2.webp',
    accentHex: '#F43F5E',
    washRgba: 'rgba(244, 63, 94, 0.14)',
    textClass: 'text-rose-300',
    topRailClass: 'border-t-rose-400/80',
    playerHoverBorder: 'hover:border-rose-400/45',
  },
}

const DEFAULT_THEME: GameCardTheme = {
  backdrop: '/home-cs2-card-bg.webp',
  accentHex: '#C4B5FD',
  washRgba: 'rgba(139, 92, 246, 0.14)',
  textClass: 'text-[#C4B5FD]',
  topRailClass: 'border-t-[#C4B5FD]/75',
  playerHoverBorder: 'hover:border-[#C4B5FD]/45',
}

export function getGameCardTheme(gameSlug?: string | null): GameCardTheme {
  if (!gameSlug) return DEFAULT_THEME
  const s = gameSlug.toLowerCase().trim()
  if (BY_SLUG[s]) return BY_SLUG[s]
  if (s.includes('pubg') || s.includes('bgmi')) return BY_SLUG.bgmi
  if (s.includes('valorant')) return BY_SLUG.valorant
  if (s.includes('counter-strike') || s.includes('cs2') || s.includes('csgo')) return BY_SLUG.cs2
  if (s.includes('cod') || s.includes('call-of-duty') || s.includes('warzone')) return BY_SLUG.cod
  if (s.includes('free-fire')) return BY_SLUG['free-fire']
  if (s.includes('dota')) return BY_SLUG.dota2
  if (s.includes('league-of-legends') || s.includes('lol')) return BY_SLUG.lol
  if (s.includes('mlbb') || s.includes('mobile-legends')) return BY_SLUG.mlbb
  if (s.includes('honor') || s.includes('hok')) return BY_SLUG.hok
  if (s.includes('fifa') || s.includes('fc') || s.includes('football') || s.includes('soccer')) return BY_SLUG.eafc
  if (s.includes('rocket') || s.includes('racing') || s.includes('f1') || s.includes('gt7') || s.includes('forza')) return BY_SLUG['rocket-league']
  if (s.includes('street-fighter') || s.includes('tekken') || s.includes('mortal-kombat') || s.includes('guilty') || s.includes('fighter') || s.includes('smash') || s.includes('kof')) return BY_SLUG.sf6
  if (s.includes('apex') || s.includes('battlefield')) return BY_SLUG.apex
  if (s.includes('rainbow') || s.includes('r6') || s.includes('halo') || s.includes('quake')) return BY_SLUG.r6
  if (s.includes('overwatch') || s.includes('ow')) return BY_SLUG.ow2
  if (s.includes('fortnite') || s.includes('brawl')) return BY_SLUG.fortnite
  return DEFAULT_THEME
}
