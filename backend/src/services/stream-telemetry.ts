import { eq, isNull } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import { creatorViewershipSnapshots, orgCreators } from '../db/schema/esports'

export interface SyncPlatformSummary {
  platform: 'youtube' | 'twitch' | 'kick'
  configured: boolean
  checked: number
  liveNow: number
  updated: number
  skippedReason?: string
}

export interface StreamTelemetrySyncResult {
  syncedAt: string
  platforms: SyncPlatformSummary[]
  totalUpdated: number
}

function getIsoWeekStart(d = new Date()): string {
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  const day = utc.getUTCDay() || 7
  utc.setUTCDate(utc.getUTCDate() - day + 1)
  return utc.toISOString().slice(0, 10)
}

function getMonthStart(d = new Date()): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`
}

export function extractTwitchLogin(url?: string | null): string | null {
  if (!url) return null
  const m = url.match(/twitch\.tv\/([a-zA-Z0-9_]+)/i)
  if (!m) return null
  const login = m[1].toLowerCase()
  if (['videos', 'directory', 'settings', 'downloads'].includes(login)) return null
  return login
}

export function extractKickSlug(url?: string | null): string | null {
  if (!url) return null
  const m = url.match(/kick\.com\/([a-zA-Z0-9_-]+)/i)
  if (!m) return null
  const slug = m[1].toLowerCase()
  if (['categories', 'browse', 'following', 'dashboard'].includes(slug)) return null
  return slug
}

export function extractYouTubeTarget(url?: string | null): { type: 'channel' | 'handle'; value: string } | null {
  if (!url) return null
  const ch = url.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]+)/i)
  if (ch) return { type: 'channel', value: ch[1] }
  const handle = url.match(/youtube\.com\/@([a-zA-Z0-9_.-]+)/i)
  if (handle) return { type: 'handle', value: handle[1] }
  return null
}

async function recordLivePeak(params: {
  creatorId: string
  platform: 'youtube' | 'twitch' | 'kick'
  liveViewers: number
  source: string
  currentWeekPeak: number
  currentMonthPeak: number
  currentPrimaryPlatform?: string | null
}) {
  if (params.liveViewers <= 0) return false
  const db = getDb()
  const weekStart = getIsoWeekStart()
  const monthStart = getMonthStart()

  const newWeekPeak = Math.max(params.currentWeekPeak, params.liveViewers)
  const newMonthPeak = Math.max(params.currentMonthPeak, params.liveViewers)

  await db
    .update(orgCreators)
    .set({
      ...(params.currentPrimaryPlatform ? {} : { primaryPlatform: params.platform }),
      peakViewersWeek: newWeekPeak,
      peakViewersMonth: newMonthPeak,
    })
    .where(eq(orgCreators.id, params.creatorId))

  // Log snapshot row for weekly/monthly history
  await db.insert(creatorViewershipSnapshots).values([
    {
      creatorId: params.creatorId,
      platform: params.platform,
      periodType: 'weekly',
      periodStart: weekStart,
      peakViewers: newWeekPeak,
      avgViewers: params.liveViewers,
      hoursWatched: 0,
      followersCount: 0,
      source: params.source,
    },
    {
      creatorId: params.creatorId,
      platform: params.platform,
      periodType: 'monthly',
      periodStart: monthStart,
      peakViewers: newMonthPeak,
      avgViewers: params.liveViewers,
      hoursWatched: 0,
      followersCount: 0,
      source: params.source,
    },
  ])

  return true
}

let cachedTwitchToken: { token: string; expiresAt: number } | null = null
let cachedKickToken: { token: string; expiresAt: number } | null = null

export async function getTwitchAppToken(
  clientId: string,
  clientSecret: string
): Promise<string | null> {
  if (cachedTwitchToken && Date.now() < cachedTwitchToken.expiresAt - 60_000) {
    return cachedTwitchToken.token
  }
  const res = await fetch(
    `https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(clientId)}&client_secret=${encodeURIComponent(clientSecret)}&grant_type=client_credentials`,
    { method: 'POST' }
  )
  if (!res.ok) return null
  const json = (await res.json()) as { access_token?: string; expires_in?: number }
  if (!json.access_token) return null
  cachedTwitchToken = {
    token: json.access_token,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
  }
  return json.access_token
}

export async function getKickAppToken(
  clientId: string,
  clientSecret: string
): Promise<string | null> {
  if (cachedKickToken && Date.now() < cachedKickToken.expiresAt - 60_000) {
    return cachedKickToken.token
  }
  const res = await fetch('https://id.kick.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
  })
  if (!res.ok) return null
  const json = (await res.json()) as { access_token?: string; expires_in?: number }
  if (!json.access_token) return null
  cachedKickToken = {
    token: json.access_token,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
  }
  return json.access_token
}

export async function syncCreatorStreamTelemetry(
  env: Partial<
    Record<
      | 'YOUTUBE_API_KEY'
      | 'TWITCH_CLIENT_ID'
      | 'TWITCH_CLIENT_SECRET'
      | 'KICK_API_TOKEN'
      | 'KICK_CLIENT_ID'
      | 'KICK_CLIENT_SECRET',
      string
    >
  > = {}
): Promise<StreamTelemetrySyncResult> {
  const syncedAt = new Date().toISOString()
  if (!isDatabaseConfigured()) {
    return { syncedAt, platforms: [], totalUpdated: 0 }
  }

  const db = getDb()
  const creators = await db
    .select()
    .from(orgCreators)
    .where(isNull(orgCreators.archivedAt))

  const ytKey = (env.YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY || '').trim()
  const twClientId = (env.TWITCH_CLIENT_ID || process.env.TWITCH_CLIENT_ID || '').trim()
  const twClientSecret = (env.TWITCH_CLIENT_SECRET || process.env.TWITCH_CLIENT_SECRET || '').trim()
  const kickStaticToken = (env.KICK_API_TOKEN || process.env.KICK_API_TOKEN || '').trim()
  const kickClientId = (env.KICK_CLIENT_ID || process.env.KICK_CLIENT_ID || '').trim()
  const kickClientSecret = (env.KICK_CLIENT_SECRET || process.env.KICK_CLIENT_SECRET || '').trim()

  const platforms: SyncPlatformSummary[] = []
  let totalUpdated = 0

  // ------------------------------------------------------------------
  // 1. TWITCH HELIX API (batches up to 100 logins per single API call)
  // ------------------------------------------------------------------
  if (!twClientId || !twClientSecret) {
    platforms.push({
      platform: 'twitch',
      configured: false,
      checked: 0,
      liveNow: 0,
      updated: 0,
      skippedReason: 'Set TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET to enable Twitch auto-sync.',
    })
  } else {
    const twTargets = creators
      .map((c) => ({ creator: c, login: extractTwitchLogin(c.socials?.twitch) }))
      .filter((x): x is { creator: (typeof creators)[number]; login: string } => Boolean(x.login))

    let liveNow = 0
    let updated = 0
    const token = await getTwitchAppToken(twClientId, twClientSecret)
    if (!token) {
      platforms.push({
        platform: 'twitch',
        configured: true,
        checked: twTargets.length,
        liveNow: 0,
        updated: 0,
        skippedReason: 'Twitch OAuth token request failed. Verify client ID/secret.',
      })
    } else {
      const byLogin = new Map(twTargets.map((t) => [t.login, t.creator]))
      const logins = Array.from(byLogin.keys())
      for (let i = 0; i < logins.length; i += 100) {
        const chunk = logins.slice(i, i + 100)
        const qs = chunk.map((l) => `user_login=${encodeURIComponent(l)}`).join('&')
        const res = await fetch(`https://api.twitch.tv/helix/streams?${qs}`, {
          headers: {
            'Client-Id': twClientId,
            Authorization: `Bearer ${token}`,
          },
        })
        if (!res.ok) continue
        const data = (await res.json()) as { data?: { user_login: string; viewer_count: number }[] }
        for (const stream of data.data ?? []) {
          const creator = byLogin.get(stream.user_login.toLowerCase())
          if (!creator) continue
          liveNow++
          const ok = await recordLivePeak({
            creatorId: creator.id,
            platform: 'twitch',
            liveViewers: Number(stream.viewer_count ?? 0),
            source: 'twitch_api',
            currentWeekPeak: creator.peakViewersWeek ?? 0,
            currentMonthPeak: creator.peakViewersMonth ?? 0,
            currentPrimaryPlatform: creator.primaryPlatform,
          })
          if (ok) {
            updated++
            totalUpdated++
          }
        }
      }
      platforms.push({
        platform: 'twitch',
        configured: true,
        checked: twTargets.length,
        liveNow,
        updated,
      })
    }
  }

  // ------------------------------------------------------------------
  // 2. YOUTUBE DATA API v3 (checks channel live streams efficiently)
  // ------------------------------------------------------------------
  if (!ytKey) {
    platforms.push({
      platform: 'youtube',
      configured: false,
      checked: 0,
      liveNow: 0,
      updated: 0,
      skippedReason: 'Set YOUTUBE_API_KEY (YouTube Data API v3) to enable YouTube auto-sync.',
    })
  } else {
    const ytTargets = creators
      .map((c) => ({ creator: c, target: extractYouTubeTarget(c.socials?.youtube) }))
      .filter(
        (x): x is { creator: (typeof creators)[number]; target: { type: 'channel' | 'handle'; value: string } } =>
          Boolean(x.target)
      )
      .slice(0, 25) // Protect free daily quota (10,000 units/day)

    let liveNow = 0
    let updated = 0
    for (const item of ytTargets) {
      let channelId = item.target.type === 'channel' ? item.target.value : null
      if (!channelId) {
        const chRes = await fetch(
          `https://www.googleapis.com/youtube/v3/channels?part=id&forHandle=${encodeURIComponent(item.target.value)}&key=${encodeURIComponent(ytKey)}`
        )
        if (chRes.ok) {
          const chJson = (await chRes.json()) as { items?: { id: string }[] }
          channelId = chJson.items?.[0]?.id ?? null
        }
      }
      if (!channelId) continue

      const sRes = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=id&channelId=${encodeURIComponent(channelId)}&eventType=live&type=video&maxResults=1&key=${encodeURIComponent(ytKey)}`
      )
      if (!sRes.ok) continue
      const sJson = (await sRes.json()) as { items?: { id?: { videoId?: string } }[] }
      const videoId = sJson.items?.[0]?.id?.videoId
      if (!videoId) continue

      const vRes = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=liveStreamingDetails&id=${encodeURIComponent(videoId)}&key=${encodeURIComponent(ytKey)}`
      )
      if (!vRes.ok) continue
      const vJson = (await vRes.json()) as {
        items?: { liveStreamingDetails?: { concurrentViewers?: string } }[]
      }
      const viewers = Number(vJson.items?.[0]?.liveStreamingDetails?.concurrentViewers ?? 0)
      if (viewers <= 0) continue

      liveNow++
      const ok = await recordLivePeak({
        creatorId: item.creator.id,
        platform: 'youtube',
        liveViewers: viewers,
        source: 'youtube_api',
        currentWeekPeak: item.creator.peakViewersWeek ?? 0,
        currentMonthPeak: item.creator.peakViewersMonth ?? 0,
        currentPrimaryPlatform: item.creator.primaryPlatform,
      })
      if (ok) {
        updated++
        totalUpdated++
      }
    }
    platforms.push({
      platform: 'youtube',
      configured: true,
      checked: ytTargets.length,
      liveNow,
      updated,
    })
  }

  // ------------------------------------------------------------------
  // 3. KICK OFFICIAL PUBLIC API (KICK_CLIENT_ID+SECRET or KICK_API_TOKEN)
  // ------------------------------------------------------------------
  const resolvedKickToken =
    kickStaticToken ||
    (kickClientId && kickClientSecret
      ? (await getKickAppToken(kickClientId, kickClientSecret)) ?? ''
      : '')

  if (!resolvedKickToken) {
    platforms.push({
      platform: 'kick',
      configured: Boolean(kickClientId && kickClientSecret),
      checked: 0,
      liveNow: 0,
      updated: 0,
      skippedReason:
        kickClientId && kickClientSecret
          ? 'Kick OAuth client_credentials request failed. Verify KICK_CLIENT_ID and KICK_CLIENT_SECRET.'
          : 'Set KICK_CLIENT_ID + KICK_CLIENT_SECRET (or KICK_API_TOKEN) to enable Kick auto-sync.',
    })
  } else {
    const kickTargets = creators
      .map((c) => ({ creator: c, slug: extractKickSlug(c.socials?.kick) }))
      .filter((x): x is { creator: (typeof creators)[number]; slug: string } => Boolean(x.slug))

    let liveNow = 0
    let updated = 0
    const bySlug = new Map(kickTargets.map((t) => [t.slug, t.creator]))
    const slugs = Array.from(bySlug.keys())
    for (let i = 0; i < slugs.length; i += 50) {
      const chunk = slugs.slice(i, i + 50)
      const qs = chunk.map((s) => `slug=${encodeURIComponent(s)}`).join('&')
      const res = await fetch(`https://api.kick.com/public/v1/channels?${qs}`, {
        headers: {
          Authorization: `Bearer ${resolvedKickToken}`,
          Accept: 'application/json',
        },
      })
      if (!res.ok) continue
      const json = (await res.json()) as {
        data?: { slug?: string; stream?: { is_live?: boolean; viewer_count?: number } }[]
      }
      for (const ch of json.data ?? []) {
        const slug = ch.slug?.toLowerCase()
        if (!slug) continue
        const creator = bySlug.get(slug)
        if (!creator || !ch.stream?.is_live) continue
        const viewers = Number(ch.stream.viewer_count ?? 0)
        if (viewers <= 0) continue

        liveNow++
        const ok = await recordLivePeak({
          creatorId: creator.id,
          platform: 'kick',
          liveViewers: viewers,
          source: 'kick_api',
          currentWeekPeak: creator.peakViewersWeek ?? 0,
          currentMonthPeak: creator.peakViewersMonth ?? 0,
          currentPrimaryPlatform: creator.primaryPlatform,
        })
        if (ok) {
          updated++
          totalUpdated++
        }
      }
    }
    platforms.push({
      platform: 'kick',
      configured: true,
      checked: kickTargets.length,
      liveNow,
      updated,
    })
  }

  return { syncedAt, platforms, totalUpdated }
}
