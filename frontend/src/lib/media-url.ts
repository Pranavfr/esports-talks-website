const SITE_BG_CDN_BASE =
  process.env.NEXT_PUBLIC_SITE_BG_CDN_URL?.trim().replace(/\/$/, '') || ''

/**
 * Resolves large lossless background PNGs from Cloudflare R2 custom CDN domain
 * when NEXT_PUBLIC_SITE_BG_CDN_URL is configured (e.g. https://cdn.esportstalks.com).
 * Falls back transparently to local /public paths when unset, so live images never break.
 */
export function siteBgUrl(localPath: string): string {
  if (
    !SITE_BG_CDN_BASE ||
    SITE_BG_CDN_BASE.includes('.r2.dev') ||
    !localPath.startsWith('/') ||
    !localPath.toLowerCase().endsWith('.png')
  ) {
    return localPath
  }
  const file = localPath.slice(1)
  return `${SITE_BG_CDN_BASE}/site-bg/${encodeURIComponent(file)}`
}
