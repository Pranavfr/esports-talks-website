import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema/index.js'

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
    const cleanUrl = url.replace(/[?&]sslmode=require/, '')
    const isSupabase =
      cleanUrl.includes('supabase.co') || cleanUrl.includes('supabase.com')

    globalForDb.__etPgPool = new Pool({
      connectionString: cleanUrl,
      max: 5,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 10000,
      ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
    })
  }

  return drizzle(globalForDb.__etPgPool, { schema })
}

export type Database = ReturnType<typeof getDb>
