import fs from 'node:fs'
import path from 'node:path'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serve } from '@hono/node-server'

const rootEnv = path.resolve(process.cwd(), '../.env')
if (fs.existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv)
}
const rootEnvLocal = path.resolve(process.cwd(), '../.env.local')
if (fs.existsSync(rootEnvLocal)) {
  process.loadEnvFile(rootEnvLocal)
}

import { isDatabaseConfigured } from '../db/client'
import { isR2Configured } from '../storage/r2'
import { publicRoutes } from './routes/public'
import { cmsRoutes } from './routes/cms'
import { aiRoutes } from './routes/ai'

const app = new Hono()

const BLOCKED_API_BOT_RE =
  /(python-requests|python-urllib|aiohttp|scrapy|curl\/|wget\/|httrack|go-http-client|libwww-perl|mj12bot|ahrefsbot|semrushbot|bytespider|gptbot|ccbot|claudebot)/i
const API_WINDOW_MS = 60_000
const PUBLIC_API_LIMIT = 60
const apiRateStore = new Map<string, { count: number; resetAt: number }>()

const DEFAULT_ALLOWED_ORIGINS = [
  'https://esportstalks.com',
  'https://www.esportstalks.com',
  'https://admin.esportstalks.com',
  'https://esportstalks.in',
  'https://www.esportstalks.in',
]

function getAllowedOrigins(): Set<string> {
  const allowed = new Set(DEFAULT_ALLOWED_ORIGINS)
  for (const envUrl of [process.env.FRONTEND_URL, process.env.CMS_URL]) {
    if (!envUrl) continue
    try {
      allowed.add(new URL(envUrl.trim()).origin)
    } catch {
      // ignore invalid origin URLs
    }
  }
  return allowed
}

const LOCALHOST_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/

app.use('/api/*', async (c, next) => {
  c.header('X-Content-Type-Options', 'nosniff')
  return next()
})

app.use('/api/v1/*', async (c, next) => {
  const ua = c.req.header('user-agent') || ''
  if (BLOCKED_API_BOT_RE.test(ua)) {
    return c.json(
      { error: 'Automated scraping is strictly prohibited. EsportsTalks does not provide a public API.' },
      403
    )
  }

  const fwd = c.req.header('x-forwarded-for')
  const ip = (fwd ? fwd.split(',')[0]?.trim() : c.req.header('x-real-ip')) || 'unknown'
  const now = Date.now()
  if (apiRateStore.size > 5000) {
    for (const [k, v] of apiRateStore) {
      if (v.resetAt <= now) apiRateStore.delete(k)
    }
  }
  const bucket = apiRateStore.get(ip)
  if (!bucket || bucket.resetAt <= now) {
    apiRateStore.set(ip, { count: 1, resetAt: now + API_WINDOW_MS })
  } else {
    bucket.count += 1
    if (bucket.count > PUBLIC_API_LIMIT) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
      c.header('Retry-After', String(retryAfter))
      return c.json(
        { error: 'Rate limit exceeded. Continuous automated requests are not permitted.' },
        429
      )
    }
  }

  c.header('X-Robots-Tag', 'noindex, nofollow, noarchive')
  c.header('X-Content-Type-Options', 'nosniff')
  return next()
})

app.use(
  '*',
  cors({
    origin: (origin) => {
      if (!origin) return null
      const allowed = getAllowedOrigins()
      if (allowed.has(origin)) return origin
      if (process.env.NODE_ENV !== 'production' && LOCALHOST_ORIGIN_RE.test(origin)) {
        return origin
      }
      return null
    },
    credentials: true,
  })
)

app.get('/', (c) => {
  return c.json({
    ok: true,
    service: 'esportstalks-backend',
    endpoints: [
      '/health',
      '/api/v1/shell',
      '/api/v1/articles',
      '/api/v1/tournaments',
      '/api/v1/teams',
      '/api/v1/players',
      '/api/v1/rankings',
      '/api/v1/transfers',
      '/api/v1/live',
    ],
  })
})

app.get('/health', (c) => {
  return c.json({
    ok: true,
    service: 'esportstalks-backend',
    database: isDatabaseConfigured() ? 'cloudflare-d1' : 'unconfigured',
    mediaStorage: isR2Configured() ? 'cloudflare-r2' : 'unconfigured',
    timestamp: new Date().toISOString(),
  })
})

app.route('/api/v1', publicRoutes)
app.route('/api/ai', aiRoutes)
app.route('/api', cmsRoutes)

const port = Number(process.env.BACKEND_PORT ?? 4000)

if (
  !process.env.VERCEL &&
  (import.meta.url === `file://${process.argv[1]}` ||
    process.argv[1]?.endsWith('server.ts'))
) {
  console.log(`EsportsTalks Backend API listening on http://localhost:${port}`)
  serve({ fetch: app.fetch, port })
}

export default app
