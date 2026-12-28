import { sql, type SQLWrapper } from 'drizzle-orm'
import { drizzle as drizzleD1 } from 'drizzle-orm/d1'
import { drizzle as drizzleProxy, type SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy'
import * as schema from './schema/index'

export const DEFAULT_D1_DATABASE_ID = '9c917044-f391-4a44-8f7f-1351a6cb5b32'

export interface D1BindingLike {
  prepare(query: string): unknown
  batch(statements: unknown[]): Promise<unknown[]>
  exec?(query: string): Promise<unknown>
}

export type Database = SqliteRemoteDatabase<typeof schema>

const globalForDb = globalThis as unknown as {
  __etDb?: Database
  __etDbConfigKey?: string
  __etD1Binding?: D1BindingLike
  __etRemoteExecutor?: (
    sql: string,
    params: unknown[],
    method: 'run' | 'all' | 'values' | 'get'
  ) => Promise<{ rows: unknown[] }>
}

function getD1HttpConfig() {
  const accountId = (
    process.env.CLOUDFLARE_ACCOUNT_ID ||
    process.env.R2_ACCOUNT_ID ||
    ''
  ).trim()
  const databaseId = (
    process.env.D1_DATABASE_ID ||
    DEFAULT_D1_DATABASE_ID
  ).trim()
  const apiToken = (process.env.CLOUDFLARE_API_TOKEN || '').trim()
  return { accountId, databaseId, apiToken }
}

export function setD1Binding(binding: D1BindingLike | undefined) {
  globalForDb.__etD1Binding = binding
  globalForDb.__etDb = undefined
  globalForDb.__etDbConfigKey = undefined
}

/**
 * Allows tests or local verification runners to inject an in-memory SQLite executor
 * matching the drizzle-orm/sqlite-proxy callback signature.
 */
export function setTestSqliteExecutor(
  executor:
    | ((
        sql: string,
        params: unknown[],
        method: 'run' | 'all' | 'values' | 'get'
      ) => Promise<{ rows: unknown[] }>)
    | undefined
) {
  globalForDb.__etRemoteExecutor = executor
  globalForDb.__etDb = undefined
  globalForDb.__etDbConfigKey = undefined
}

export function isDatabaseConfigured(): boolean {
  if (globalForDb.__etD1Binding || globalForDb.__etRemoteExecutor) {
    return true
  }
  const { accountId, databaseId, apiToken } = getD1HttpConfig()
  return Boolean(accountId && databaseId && apiToken)
}

function normalizeD1Params(params: unknown[]): unknown[] {
  return params.map((value) => {
    if (value === undefined || value === null) return null
    if (value instanceof Date) return value.toISOString()
    if (typeof value === 'boolean') return value ? 1 : 0
    if (typeof value === 'bigint') return Number(value)
    return value
  })
}

async function executeD1HttpRaw(
  accountId: string,
  databaseId: string,
  apiToken: string,
  sqlText: string,
  params: unknown[],
  method: 'run' | 'all' | 'values' | 'get'
): Promise<{ rows: unknown[] }> {
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/raw`
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sql: sqlText,
      params: normalizeD1Params(params),
    }),
  })

  const payload = (await response.json()) as {
    success?: boolean
    errors?: Array<{ code?: number; message?: string }>
    result?: Array<{
      success?: boolean
      results?: { columns?: string[]; rows?: unknown[][] }
      error?: string
    }>
  }

  if (!response.ok || !payload.success) {
    const errMsg =
      payload.errors?.map((e) => e.message || String(e.code)).join('; ') ||
      `HTTP ${response.status}`
    throw new Error(`Cloudflare D1 query failed: ${errMsg}`)
  }

  const first = payload.result?.[0]
  if (first?.success === false) {
    throw new Error(`Cloudflare D1 SQL error: ${first.error || 'Unknown error'}`)
  }

  const rows = Array.isArray(first?.results?.rows) ? first.results.rows : []
  if (method === 'get') {
    return { rows: rows[0] as unknown[] }
  }
  return { rows }
}

function patchD1Transaction<T extends Database>(db: T): T {
  // Cloudflare D1 HTTP API rejects explicit BEGIN/COMMIT/ROLLBACK statements.
  // Execute the callback with `db` directly; financial/status updates rely on atomic
  // conditional UPDATE ... WHERE ... RETURNING guards and unique constraints.
  ;(db as unknown as { transaction: (fn: (tx: T) => Promise<unknown>) => Promise<unknown> }).transaction =
    async (fn) => fn(db)
  return db
}

export function getDb(): Database {
  if (globalForDb.__etD1Binding) {
    if (!globalForDb.__etDb || globalForDb.__etDbConfigKey !== 'binding') {
      globalForDb.__etDb = patchD1Transaction(
        drizzleD1(globalForDb.__etD1Binding as never, { schema }) as unknown as Database
      )
      globalForDb.__etDbConfigKey = 'binding'
    }
    return globalForDb.__etDb
  }

  if (globalForDb.__etRemoteExecutor) {
    if (!globalForDb.__etDb || globalForDb.__etDbConfigKey !== 'test-executor') {
      const exec = globalForDb.__etRemoteExecutor
      globalForDb.__etDb = patchD1Transaction(
        drizzleProxy(async (sqlText, params, method) => {
          return exec(sqlText, normalizeD1Params(params), method)
        }, { schema })
      )
      globalForDb.__etDbConfigKey = 'test-executor'
    }
    return globalForDb.__etDb
  }

  const { accountId, databaseId, apiToken } = getD1HttpConfig()
  if (!accountId || !databaseId || !apiToken) {
    throw new Error(
      `Cloudflare D1 is not configured (database ${databaseId || DEFAULT_D1_DATABASE_ID}). Set CLOUDFLARE_API_TOKEN (and CLOUDFLARE_ACCOUNT_ID or R2_ACCOUNT_ID) in your environment.`
    )
  }

  const configKey = `http:${accountId}:${databaseId}:${apiToken.slice(0, 8)}`
  if (!globalForDb.__etDb || globalForDb.__etDbConfigKey !== configKey) {
    globalForDb.__etDb = patchD1Transaction(
      drizzleProxy(
        async (sqlText, params, method) =>
          executeD1HttpRaw(accountId, databaseId, apiToken, sqlText, params, method),
        { schema }
      )
    )
    globalForDb.__etDbConfigKey = configKey
  }

  return globalForDb.__etDb
}

/**
 * Case-insensitive LIKE helper for SQLite / Cloudflare D1 (replaces Postgres `ilike`).
 */
export function ciLike(column: SQLWrapper, pattern: string) {
  return sql`lower(${column}) like lower(${pattern})`
}
