import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, isNull, lt } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import {
  creatorAudienceMetrics,
  creatorPlatformConnections,
  creatorPlatformOAuthStates,
  orgCreators,
} from '../db/schema/esports'
import {
  extractKickSlug,
  extractTwitchLogin,
  extractYouTubeTarget,
  getKickAppToken,
  getTwitchAppToken,
} from './stream-telemetry'

type ConnectedPlatform = 'twitch' | 'kick'
type AudiencePlatform = 'youtube' | ConnectedPlatform
type AudienceMetricType = 'subscribers' | 'followers' | 'paid_subscribers'

interface OAuthTokenResponse {
  access_token?: string
  refresh_token?: string
  expires_in?: number
}

interface AudiencePlatformSummary {
  platform: AudiencePlatform
  configured: boolean
  checked: number
  updated: number
  failed: number
  skippedReason?: string
  issues?: string[]
}

export interface CreatorAudienceSyncResult {
  syncedAt: string
  platforms: AudiencePlatformSummary[]
  totalUpdated: number
}

let encryptionKeyPromise: ReturnType<typeof crypto.subtle.importKey> | null = null

function getEncryptionKey() {
  if (!encryptionKeyPromise) {
    const secret = process.env.CREATOR_AUDIENCE_ENCRYPTION_KEY?.trim()
    if (!secret || secret.length < 32) {
      throw new Error('Set CREATOR_AUDIENCE_ENCRYPTION_KEY to a secret of at least 32 characters.')
    }
    encryptionKeyPromise = crypto.subtle
      .digest('SHA-256', new TextEncoder().encode(secret))
      .then((digest) =>
        crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, [
          'encrypt',
          'decrypt',
        ])
      )
  }
  return encryptionKeyPromise
}

async function encryptSecret(value: string): Promise<string> {
  const iv = randomBytes(12)
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await getEncryptionKey(),
    new TextEncoder().encode(value)
  )
  return `${iv.toString('base64url')}.${Buffer.from(ciphertext).toString('base64url')}`
}

async function decryptSecret(value: string): Promise<string> {
  const [encodedIv, encodedCiphertext] = value.split('.')
  if (!encodedIv || !encodedCiphertext) {
    throw new Error('Stored creator platform credential is invalid.')
  }
  const plaintext = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: new Uint8Array(Buffer.from(encodedIv, 'base64url')),
    },
    await getEncryptionKey(),
    new Uint8Array(Buffer.from(encodedCiphertext, 'base64url'))
  )
  return new TextDecoder().decode(plaintext)
}

function hashState(state: string): string {
  return createHash('sha256').update(state).digest('hex')
}

function getOAuthConfig(platform: ConnectedPlatform) {
  if (platform === 'twitch') {
    const clientId = process.env.TWITCH_CLIENT_ID?.trim() ?? ''
    const clientSecret = process.env.TWITCH_CLIENT_SECRET?.trim() ?? ''
    const redirectUri = process.env.TWITCH_AUDIENCE_REDIRECT_URI?.trim() ?? ''
    if (!clientId || !clientSecret || !redirectUri) {
      throw new Error(
        'Set TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, and TWITCH_AUDIENCE_REDIRECT_URI to connect Twitch creators.'
      )
    }
    return { clientId, clientSecret, redirectUri }
  }

  const clientId = process.env.KICK_CLIENT_ID?.trim() ?? ''
  const clientSecret = process.env.KICK_CLIENT_SECRET?.trim() ?? ''
  const redirectUri = process.env.KICK_AUDIENCE_REDIRECT_URI?.trim() ?? ''
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error(
      'Set KICK_CLIENT_ID, KICK_CLIENT_SECRET, and KICK_AUDIENCE_REDIRECT_URI to connect Kick creators.'
    )
  }
  return { clientId, clientSecret, redirectUri }
}

function requiredCount(value: unknown, label: string): number {
  const count = Number(value)
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new Error(`${label} was not available from the platform API.`)
  }
  return count
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected platform API error.'
}

async function responseJson<T>(response: Response, provider: string): Promise<T> {
  if (!response.ok) {
    throw new Error(`${provider} request failed with HTTP ${response.status}.`)
  }
  return (await response.json()) as T
}

async function upsertAudienceMetric(params: {
  creatorId: string
  platform: AudiencePlatform
  metricType: AudienceMetricType
  count: number
  source: string
}) {
  const db = getDb()
  await db
    .insert(creatorAudienceMetrics)
    .values({
      ...params,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [creatorAudienceMetrics.creatorId, creatorAudienceMetrics.platform],
      set: {
        metricType: params.metricType,
        count: params.count,
        source: params.source,
        updatedAt: new Date(),
      },
    })
}

export async function startCreatorPlatformOAuth(
  creatorId: string,
  platform: ConnectedPlatform
): Promise<string> {
  if (!isDatabaseConfigured()) throw new Error('Creator audience database is not configured.')
  const config = getOAuthConfig(platform)
  const db = getDb()
  const [creator] = await db
    .select({ id: orgCreators.id, socials: orgCreators.socials })
    .from(orgCreators)
    .where(and(eq(orgCreators.id, creatorId), isNull(orgCreators.archivedAt)))
    .limit(1)
  if (!creator) throw new Error('Creator not found.')
  const target =
    platform === 'twitch'
      ? extractTwitchLogin(creator.socials?.twitch)
      : extractKickSlug(creator.socials?.kick)
  if (!target) throw new Error(`Add a valid ${platform} profile URL to this creator before connecting it.`)

  await getEncryptionKey()
  const state = randomBytes(32).toString('base64url')
  const codeVerifier = platform === 'kick' ? randomBytes(32).toString('base64url') : null
  await db.delete(creatorPlatformOAuthStates).where(
    lt(creatorPlatformOAuthStates.expiresAt, new Date())
  )
  await db.insert(creatorPlatformOAuthStates).values({
    stateHash: hashState(state),
    creatorId,
    platform,
    codeVerifierEncrypted: codeVerifier ? await encryptSecret(codeVerifier) : null,
    expiresAt: new Date(Date.now() + 10 * 60_000),
  })

  const authorizationUrl = new URL(
    platform === 'twitch'
      ? 'https://id.twitch.tv/oauth2/authorize'
      : 'https://id.kick.com/oauth/authorize'
  )
  authorizationUrl.searchParams.set('client_id', config.clientId)
  authorizationUrl.searchParams.set('redirect_uri', config.redirectUri)
  authorizationUrl.searchParams.set('response_type', 'code')
  authorizationUrl.searchParams.set('state', state)
  authorizationUrl.searchParams.set(
    'scope',
    platform === 'twitch'
      ? 'moderator:read:followers'
      : 'channel:read user:read'
  )
  if (platform === 'kick' && codeVerifier) {
    const challenge = createHash('sha256')
      .update(codeVerifier)
      .digest('base64url')
    authorizationUrl.searchParams.set('code_challenge', challenge)
    authorizationUrl.searchParams.set('code_challenge_method', 'S256')
  }
  return authorizationUrl.toString()
}

export async function finishCreatorPlatformOAuth(
  platform: ConnectedPlatform,
  state: string,
  code: string
): Promise<void> {
  if (!isDatabaseConfigured()) throw new Error('Creator audience database is not configured.')
  const db = getDb()
  const [pending] = await db
    .delete(creatorPlatformOAuthStates)
    .where(eq(creatorPlatformOAuthStates.stateHash, hashState(state)))
    .returning()
  if (!pending || pending.platform !== platform) {
    throw new Error('OAuth state is invalid or expired. Start the connection again.')
  }
  if (pending.expiresAt.getTime() <= Date.now()) {
    throw new Error('OAuth state is invalid or expired. Start the connection again.')
  }

  const config = getOAuthConfig(platform)
  const form = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: config.clientId,
    client_secret: config.clientSecret,
    redirect_uri: config.redirectUri,
    code,
  })
  if (platform === 'kick') {
    if (!pending.codeVerifierEncrypted) {
      throw new Error('Kick OAuth verification data is missing. Start the connection again.')
    }
    form.set('code_verifier', await decryptSecret(pending.codeVerifierEncrypted))
  }

  const token = await responseJson<OAuthTokenResponse>(
    await fetch(
      platform === 'twitch'
        ? 'https://id.twitch.tv/oauth2/token'
        : 'https://id.kick.com/oauth/token',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form,
      }
    ),
    `${platform} token exchange`
  )
  if (!token.access_token) throw new Error(`${platform} did not return an access token.`)

  const profileResponse = await fetch(
    platform === 'twitch'
      ? 'https://api.twitch.tv/helix/users'
      : 'https://api.kick.com/public/v1/users',
    {
      headers: {
        Authorization: `Bearer ${token.access_token}`,
        ...(platform === 'twitch' ? { 'Client-Id': config.clientId } : {}),
      },
    }
  )
  const profile = await responseJson<{
    data?: Array<{ id?: string; user_id?: number | string }>
  }>(profileResponse, `${platform} profile verification`)
  const providerUserId =
    platform === 'twitch'
      ? profile.data?.[0]?.id
      : profile.data?.[0]?.user_id?.toString()
  if (!providerUserId) throw new Error(`Could not verify the connected ${platform} account.`)

  if (platform === 'kick') {
    const [creator] = await db
      .select({ socials: orgCreators.socials })
      .from(orgCreators)
      .where(eq(orgCreators.id, pending.creatorId))
      .limit(1)
    const slug = extractKickSlug(creator?.socials?.kick)
    if (!slug) throw new Error('The creator no longer has a valid Kick profile URL.')
    const channel = await responseJson<{
      data?: Array<{ broadcaster_user_id?: number | string }>
    }>(
      await fetch(
        `https://api.kick.com/public/v1/channels?slug=${encodeURIComponent(slug)}`,
        { headers: { Authorization: `Bearer ${token.access_token}` } }
      ),
      'Kick channel verification'
    )
    if (channel.data?.[0]?.broadcaster_user_id?.toString() !== providerUserId) {
      throw new Error('Authorize the Kick account that owns this creator channel.')
    }
  }

  const now = new Date()
  const encryptedAccessToken = await encryptSecret(token.access_token)
  const encryptedRefreshToken = token.refresh_token
    ? await encryptSecret(token.refresh_token)
    : null
  const tokenExpiresAt = token.expires_in
    ? new Date(Date.now() + token.expires_in * 1000)
    : null
  await db
    .insert(creatorPlatformConnections)
    .values({
      creatorId: pending.creatorId,
      platform,
      providerUserId,
      accessTokenEncrypted: encryptedAccessToken,
      refreshTokenEncrypted: encryptedRefreshToken,
      tokenExpiresAt,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [creatorPlatformConnections.creatorId, creatorPlatformConnections.platform],
      set: {
        providerUserId,
        accessTokenEncrypted: encryptedAccessToken,
        refreshTokenEncrypted: encryptedRefreshToken,
        tokenExpiresAt,
        updatedAt: now,
      },
    })
}

async function getConnectedAccessToken(
  connection: typeof creatorPlatformConnections.$inferSelect
): Promise<string> {
  const expiresAt = connection.tokenExpiresAt
    ? connection.tokenExpiresAt.getTime()
    : Number.POSITIVE_INFINITY
  if (expiresAt > Date.now() + 60_000) {
    return decryptSecret(connection.accessTokenEncrypted)
  }
  if (!connection.refreshTokenEncrypted) {
    if (expiresAt > Date.now()) return decryptSecret(connection.accessTokenEncrypted)
    throw new Error(`${connection.platform} authorization expired. Reconnect this creator account.`)
  }

  const platform = connection.platform
  const config = getOAuthConfig(platform)
  const refreshToken = await decryptSecret(connection.refreshTokenEncrypted)
  const form = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: config.clientId,
    client_secret: config.clientSecret,
    refresh_token: refreshToken,
  })
  const refreshed = await responseJson<OAuthTokenResponse>(
    await fetch(
      platform === 'twitch'
        ? 'https://id.twitch.tv/oauth2/token'
        : 'https://id.kick.com/oauth/token',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form,
      }
    ),
    `${platform} token refresh`
  )
  if (!refreshed.access_token) throw new Error(`${platform} did not return a refreshed access token.`)
  const now = new Date()
  const nextRefreshToken = refreshed.refresh_token ?? refreshToken
  const encryptedAccessToken = await encryptSecret(refreshed.access_token)
  const encryptedRefreshToken = await encryptSecret(nextRefreshToken)
  await getDb()
    .update(creatorPlatformConnections)
    .set({
      accessTokenEncrypted: encryptedAccessToken,
      refreshTokenEncrypted: encryptedRefreshToken,
      tokenExpiresAt: refreshed.expires_in
        ? new Date(Date.now() + refreshed.expires_in * 1000)
        : null,
      updatedAt: now,
    })
    .where(eq(creatorPlatformConnections.id, connection.id))
  return refreshed.access_token
}

async function syncYouTube(
  creators: (typeof orgCreators.$inferSelect)[],
  apiKey: string
): Promise<AudiencePlatformSummary> {
  const targets = creators
    .map((creator) => ({ creator, target: extractYouTubeTarget(creator.socials?.youtube) }))
    .filter(
      (item): item is { creator: (typeof creators)[number]; target: NonNullable<typeof item.target> } =>
        Boolean(item.target)
    )
  let updated = 0
  let failed = 0
  const issues: string[] = []
  for (let i = 0; i < targets.length; i += 8) {
    const batch = targets.slice(i, i + 8)
    await Promise.all(
      batch.map(async ({ creator, target }) => {
        try {
          const url = new URL('https://www.googleapis.com/youtube/v3/channels')
          url.searchParams.set('part', 'statistics')
          url.searchParams.set(target.type === 'channel' ? 'id' : 'forHandle', target.value)
          url.searchParams.set('key', apiKey)
          const channel = await responseJson<{
            items?: Array<{
              statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean }
            }>
          }>(await fetch(url), 'YouTube channel statistics')
          const statistics = channel.items?.[0]?.statistics
          if (!statistics || statistics.hiddenSubscriberCount || statistics.subscriberCount == null) {
            failed++
            issues.push(`${creator.name}: subscriber count is hidden or unavailable.`)
            return
          }
          await upsertAudienceMetric({
            creatorId: creator.id,
            platform: 'youtube',
            metricType: 'subscribers',
            count: requiredCount(statistics.subscriberCount, 'YouTube subscriber count'),
            source: 'youtube_data_api',
          })
          updated++
        } catch (error) {
          failed++
          issues.push(`${creator.name}: ${getErrorMessage(error)}`)
        }
      })
    )
  }
  return {
    platform: 'youtube',
    configured: true,
    checked: targets.length,
    updated,
    failed,
    ...(issues.length ? { issues } : {}),
  }
}

async function syncTwitch(
  creators: (typeof orgCreators.$inferSelect)[],
  connections: (typeof creatorPlatformConnections.$inferSelect)[]
): Promise<AudiencePlatformSummary> {
  const clientId = process.env.TWITCH_CLIENT_ID?.trim() ?? ''
  const clientSecret = process.env.TWITCH_CLIENT_SECRET?.trim() ?? ''
  const connectionsByCreator = new Map(
    connections
      .filter((connection) => connection.platform === 'twitch')
      .map((connection) => [connection.creatorId, connection])
  )
  const appToken =
    clientId && clientSecret ? await getTwitchAppToken(clientId, clientSecret) : null

  if (!clientId || (!clientSecret && connectionsByCreator.size === 0)) {
    return {
      platform: 'twitch',
      configured: false,
      checked: 0,
      updated: 0,
      failed: 0,
      skippedReason:
        'Set TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET to enable Twitch follower counts.',
    }
  }

  const targets = creators
    .map((creator) => ({
      creator,
      login: extractTwitchLogin(creator.socials?.twitch),
      connection: connectionsByCreator.get(creator.id),
    }))
    .filter(
      (item): item is {
        creator: (typeof creators)[number]
        login: string
        connection: (typeof creatorPlatformConnections.$inferSelect) | undefined
      } => Boolean(item.login && (item.connection || appToken))
    )
  let updated = 0
  let failed = 0
  const issues: string[] = []
  for (let i = 0; i < targets.length; i += 8) {
    const batch = targets.slice(i, i + 8)
    await Promise.all(
      batch.map(async ({ creator, login, connection }) => {
        try {
          const token = connection
            ? await getConnectedAccessToken(connection)
            : appToken!
          const userUrl = new URL('https://api.twitch.tv/helix/users')
          userUrl.searchParams.set('login', login)
          const user = await responseJson<{ data?: Array<{ id?: string }> }>(
            await fetch(userUrl, {
              headers: { 'Client-Id': clientId, Authorization: `Bearer ${token}` },
            }),
            'Twitch user lookup'
          )
          const broadcasterId = user.data?.[0]?.id
          if (!broadcasterId) throw new Error('Twitch channel was not found.')
          const followersUrl = new URL('https://api.twitch.tv/helix/channels/followers')
          followersUrl.searchParams.set('broadcaster_id', broadcasterId)
          if (connection?.providerUserId) {
            followersUrl.searchParams.set('moderator_id', connection.providerUserId)
          }
          followersUrl.searchParams.set('first', '1')
          const followers = await responseJson<{ total?: number }>(
            await fetch(followersUrl, {
              headers: { 'Client-Id': clientId, Authorization: `Bearer ${token}` },
            }),
            'Twitch follower count'
          )
          await upsertAudienceMetric({
            creatorId: creator.id,
            platform: 'twitch',
            metricType: 'followers',
            count: requiredCount(followers.total, 'Twitch follower count'),
            source: 'twitch_helix_api',
          })
          updated++
        } catch (error) {
          failed++
          issues.push(`${creator.name}: ${getErrorMessage(error)}`)
        }
      })
    )
  }
  return {
    platform: 'twitch',
    configured: true,
    checked: targets.length,
    updated,
    failed,
    ...(issues.length ? { issues } : {}),
  }
}

async function syncKick(
  creators: (typeof orgCreators.$inferSelect)[],
  connections: (typeof creatorPlatformConnections.$inferSelect)[]
): Promise<AudiencePlatformSummary> {
  const clientId = process.env.KICK_CLIENT_ID?.trim() ?? ''
  const clientSecret = process.env.KICK_CLIENT_SECRET?.trim() ?? ''
  if (!clientId || !clientSecret) {
    return {
      platform: 'kick',
      configured: false,
      checked: 0,
      updated: 0,
      failed: 0,
      skippedReason: 'Set KICK_CLIENT_ID and KICK_CLIENT_SECRET to enable Kick paid-subscriber counts.',
    }
  }
  const connectionsByCreator = new Map(
    connections
      .filter((connection) => connection.platform === 'kick')
      .map((connection) => [connection.creatorId, connection])
  )
  const appToken = await getKickAppToken(clientId, clientSecret)

  const targets = creators
    .map((creator) => ({
      creator,
      slug: extractKickSlug(creator.socials?.kick),
      connection: connectionsByCreator.get(creator.id),
    }))
    .filter(
      (item): item is {
        creator: (typeof creators)[number]
        slug: string
        connection: (typeof creatorPlatformConnections.$inferSelect) | undefined
      } => Boolean(item.slug && (item.connection || appToken))
    )
  let updated = 0
  let failed = 0
  const issues: string[] = []
  for (let i = 0; i < targets.length; i += 8) {
    const batch = targets.slice(i, i + 8)
    await Promise.all(
      batch.map(async ({ creator, slug, connection }) => {
        try {
          const token = connection
            ? await getConnectedAccessToken(connection)
            : appToken!
          const url = new URL('https://api.kick.com/public/v1/channels')
          url.searchParams.set('slug', slug)
          const channel = await responseJson<{
            data?: Array<{ active_subscribers_count?: number }>
          }>(
            await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } }),
            'Kick channel statistics'
          )
          await upsertAudienceMetric({
            creatorId: creator.id,
            platform: 'kick',
            metricType: 'paid_subscribers',
            count: requiredCount(
              channel.data?.[0]?.active_subscribers_count,
              'Kick active paid-subscriber count'
            ),
            source: 'kick_channels_api',
          })
          updated++
        } catch (error) {
          failed++
          issues.push(`${creator.name}: ${getErrorMessage(error)}`)
        }
      })
    )
  }
  return {
    platform: 'kick',
    configured: true,
    checked: targets.length,
    updated,
    failed,
    ...(issues.length ? { issues } : {}),
  }
}

export async function syncCreatorAudienceCounts(): Promise<CreatorAudienceSyncResult> {
  const syncedAt = new Date().toISOString()
  if (!isDatabaseConfigured()) {
    throw new Error('Creator audience database is not configured.')
  }
  const db = getDb()
  const [creators, connections] = await Promise.all([
    db.select().from(orgCreators).where(isNull(orgCreators.archivedAt)),
    db.select().from(creatorPlatformConnections),
  ])
  const ytKey = process.env.YOUTUBE_API_KEY?.trim() ?? ''
  const youtubeTargets = creators.filter((creator) =>
    Boolean(extractYouTubeTarget(creator.socials?.youtube))
  )
  const youtube = ytKey
    ? await syncYouTube(creators, ytKey)
    : {
        platform: 'youtube' as const,
        configured: false,
        checked: 0,
        updated: 0,
        failed: 0,
        skippedReason: 'Set YOUTUBE_API_KEY to enable public YouTube subscriber counts.',
      }
  if (!ytKey && youtubeTargets.length > 0) youtube.checked = youtubeTargets.length

  const [twitch, kick] = await Promise.all([
    syncTwitch(creators, connections),
    syncKick(creators, connections),
  ])
  const platforms = [youtube, twitch, kick]
  return {
    syncedAt,
    platforms,
    totalUpdated: platforms.reduce((sum, item) => sum + item.updated, 0),
  }
}
