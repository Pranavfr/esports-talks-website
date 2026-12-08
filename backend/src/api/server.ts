import fs from 'node:fs'
import path from 'node:path'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serve } from '@hono/node-server'

const rootEnv = path.resolve(process.cwd(), '../.env')
if (fs.existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv)
}
import { isDatabaseConfigured } from '../db/client'
import { isR2Configured } from '../storage/r2'
import { cmsApi } from './cms-routes'
import {
  getPublicShellData,
  getPublishedArticles,
  getTournamentsList,
  getTeamsList,
  getPlayersList,
  getTeamRankings,
  getTransfersList,
  getLiveStreamsList,
} from '../services/store'

const app = new Hono()

app.use(
  '*',
  cors({
    origin: (origin) => origin || '*',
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
    database: isDatabaseConfigured() ? 'postgres' : 'demo',
    mediaStorage: isR2Configured() ? 'cloudflare-r2' : 'unconfigured',
    timestamp: new Date().toISOString(),
  })
})

app.get('/api/v1/shell', async (c) => c.json(await getPublicShellData()))
app.get('/api/v1/articles', async (c) => {
  const game = c.req.query('game')
  return c.json(await getPublishedArticles(game))
})
app.get('/api/v1/tournaments', async (c) => {
  const game = c.req.query('game')
  return c.json(await getTournamentsList(game))
})
app.get('/api/v1/teams', async (c) => {
  const game = c.req.query('game')
  return c.json(await getTeamsList(game))
})
app.get('/api/v1/players', async (c) => {
  const game = c.req.query('game')
  return c.json(await getPlayersList(game))
})
app.get('/api/v1/rankings', async (c) => {
  const game = c.req.query('game') ?? 'bgmi'
  return c.json(await getTeamRankings(game))
})
app.get('/api/v1/transfers', async (c) => {
  const game = c.req.query('game')
  return c.json(await getTransfersList(game))
})
app.get('/api/v1/live', async (c) => c.json(await getLiveStreamsList()))

app.route('/api', cmsApi)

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
