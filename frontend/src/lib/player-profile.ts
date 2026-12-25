export function playerProfileHref(gameSlug: string, playerSlug: string): string {
  return `/player/${encodeURIComponent(playerSlug)}?game=${encodeURIComponent(gameSlug)}`
}

const NON_ELIM_GAMES = new Set([
  'chess',
  'eafc',
  'efootball',
  'nba2k',
  'tm',
  'iracing',
  'gt7',
  'f1',
  'sf6',
  't8',
  'mk1',
  'ssbu',
  'ggst',
  'sc2',
  'wc3',
  'aoe2',
  'tft',
  'hs',
  'cr',
  'coc',
])

export function isNonElimGame(gameSlug?: string | null): boolean {
  return Boolean(gameSlug && NON_ELIM_GAMES.has(gameSlug.toLowerCase()))
}
