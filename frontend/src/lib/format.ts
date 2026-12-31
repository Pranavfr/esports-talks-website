export const PAGE_SIZE = 24

export function formatPrizePool(inr?: number | null, usd?: number | null): string | null {
  if (inr && inr > 0) {
    if (inr >= 10_000_000) {
      return `₹${(inr / 10_000_000).toFixed(2).replace(/\.00$/, '')} Cr`
    }
    if (inr >= 100_000) {
      return `₹${(inr / 100_000).toFixed(2).replace(/\.00$/, '')} L`
    }
    return `₹${inr.toLocaleString('en-IN')}`
  }
  if (usd && usd > 0) {
    return `$${usd.toLocaleString('en-US')}`
  }
  return null
}

export function formatDateShort(value?: string | Date | null): string | null {
  if (!value) return null
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateRange(start?: string | null, end?: string | null): string | null {
  const s = formatDateShort(start)
  const e = formatDateShort(end)
  if (s && e) return `${s} – ${e}`
  return s ?? e ?? null
}

export function estimateReadTime(markdown?: string | null): string {
  if (!markdown) return '1 min read'
  const words = markdown.trim().split(/\s+/).filter(Boolean).length
  const mins = Math.max(1, Math.round(words / 200))
  return `${mins} min read`
}

export function paginate<T>(items: T[], pageParam?: string | string[], pageSize = PAGE_SIZE) {
  const raw = Array.isArray(pageParam) ? pageParam[0] : pageParam
  const parsed = Number.parseInt(raw ?? '1', 10)
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const currentPage = Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, totalPages) : 1
  const start = (currentPage - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    currentPage,
    totalPages,
    totalItems: items.length,
  }
}

export function getInitials(name?: string | null): string {
  if (!name) return 'ET'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ET'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export function toEmbedUrl(rawUrl?: string | null, platform?: string | null): string | null {
  if (!rawUrl) return null
  try {
    const url = new URL(rawUrl)
    const host = url.hostname.toLowerCase()
    if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      if (url.pathname.startsWith('/embed/')) return rawUrl
      const v = url.searchParams.get('v')
      if (v) return `https://www.youtube-nocookie.com/embed/${v}?rel=0&modestbranding=1`
      if (url.pathname.startsWith('/live/')) {
        const id = url.pathname.split('/live/')[1]?.split('/')[0]
        if (id) return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`
      }
      if (url.pathname.startsWith('/shorts/')) {
        const id = url.pathname.split('/shorts/')[1]?.split('/')[0]
        if (id) return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`
      }
      return null
    }
    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0]
      if (id) return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`
      return null
    }
    if (host.includes('twitch.tv')) {
      if (host === 'player.twitch.tv') return rawUrl
      const channel = url.pathname.replace('/', '').split('/')[0]
      if (channel) {
        const parents = new Set<string>(['esportstalks.com', 'www.esportstalks.com'])
        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
        if (siteUrl) {
          try {
            parents.add(new URL(siteUrl).hostname)
          } catch {
            // ignore invalid NEXT_PUBLIC_SITE_URL
          }
        }
        if (process.env.NODE_ENV !== 'production') {
          parents.add('localhost')
        }
        const parentParams = [...parents]
          .map((p) => `parent=${encodeURIComponent(p)}`)
          .join('&')
        return `https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&${parentParams}`
      }
    }
    if (platform?.toLowerCase() === 'youtube' && !rawUrl.includes('/embed/')) {
      return rawUrl
    }
    return rawUrl
  } catch {
    return null
  }
}
