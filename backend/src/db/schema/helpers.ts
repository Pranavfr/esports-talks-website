import { customType } from 'drizzle-orm/sqlite-core'

/**
 * Stores timestamps as ISO-8601 UTC strings in SQLite/D1 (`TEXT`) while exposing
 * standard JS `Date` objects in TypeScript, preserving full compatibility with
 * PostgreSQL `timestamptz` service code and exported ISO dumps.
 */
export const isoTimestamp = customType<{
  data: Date
  driverData: string
}>({
  dataType() {
    return 'text'
  },
  toDriver(value: Date | string | number): string {
    if (value instanceof Date) return value.toISOString()
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString()
  },
  fromDriver(value: string | number | Date): Date {
    if (value instanceof Date) return value
    if (typeof value === 'number') return new Date(value)
    return new Date(value)
  },
})

export function defaultUuid() {
  return crypto.randomUUID()
}

export function defaultNow() {
  return new Date()
}
