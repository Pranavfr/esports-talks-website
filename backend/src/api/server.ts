import fs from 'node:fs'
import path from 'node:path'
import { serve } from '@hono/node-server'

const rootEnv = path.resolve(process.cwd(), '../.env')
if (fs.existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv)
}
const rootEnvLocal = path.resolve(process.cwd(), '../.env.local')
if (fs.existsSync(rootEnvLocal)) {
  process.loadEnvFile(rootEnvLocal)
}

import { app } from './app'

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
