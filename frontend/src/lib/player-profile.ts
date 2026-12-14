export function playerProfileHref(gameSlug: string, playerSlug: string): string {
  return `/player/${encodeURIComponent(playerSlug)}?game=${encodeURIComponent(gameSlug)}`
}
