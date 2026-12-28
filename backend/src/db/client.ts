import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema/index'

const globalForDb = globalThis as unknown as {
  __etPgPool?: Pool
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim()
  return Boolean(
    url &&
      !url.includes('your-project.supabase.co') &&
      !url.includes('[YOUR-DATABASE-PASSWORD]')
  )
}

export function getDb() {
  const url = process.env.DATABASE_URL?.trim()
  if (!url) {
    throw new Error('DATABASE_URL is not configured')
  }

  if (!globalForDb.__etPgPool) {
    const parsedUrl = new URL(url)
    parsedUrl.searchParams.delete('sslmode')
    const cleanUrl = parsedUrl.toString()
    const isSupabase =
      parsedUrl.hostname.includes('supabase.co') ||
      parsedUrl.hostname.includes('supabase.com')

    globalForDb.__etPgPool = new Pool({
      connectionString: cleanUrl,
      max: process.env.VERCEL ? 1 : 2,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 15000,
      allowExitOnIdle: Boolean(process.env.VERCEL),
      statement_timeout: 10000,
      ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
    })
    globalForDb.__etPgPool.on('error', (err) => {
      console.error('[pg-pool] idle client error:', err.message)
    })
  }

  return drizzle(globalForDb.__etPgPool, { schema })
}

export type Database = ReturnType<typeof getDb>
