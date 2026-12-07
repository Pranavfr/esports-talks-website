import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema/index'

const globalForDb = globalThis as unknown as {
  __etPgClient?: ReturnType<typeof postgres>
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

  if (!globalForDb.__etPgClient) {
    globalForDb.__etPgClient = postgres(url, {
      prepare: false,
      max: 5,
    })
  }

  return drizzle(globalForDb.__etPgClient, { schema })
}

export type Database = ReturnType<typeof getDb>
