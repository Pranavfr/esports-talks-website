import crypto from 'node:crypto'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { eq } from 'drizzle-orm'
import {
  adminUsers,
  getDb,
  isDatabaseConfigured,
  resolveAdminActorByEmail,
  type AdminActor,
} from '@esportstalks/backend'

const COOKIE_NAME = 'et_cms_session'

function getSessionSecret(): string {
  const configured = process.env.CMS_SESSION_SECRET?.trim()
  if (configured) return configured
  if (process.env.NODE_ENV === 'production') {
    throw new Error('CMS_SESSION_SECRET must be configured in production')
  }
  return 'esportstalks-local-dev-session-secret'
}

export function verifyAdminPassword(password: string): boolean {
  const expected =
    process.env.CMS_ADMIN_PASSWORD?.trim() ||
    (process.env.NODE_ENV === 'production' ? '' : 'esportstalks-dev')
  if (!expected) return false

  const a = Buffer.from(password)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export function createSessionToken(email: string, sessionVersion = 1): string {
  const payload = Buffer.from(
    JSON.stringify({ email, sv: sessionVersion, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 })
  ).toString('base64url')
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url')
  return `${payload}.${sig}`
}

export function verifySessionToken(
  token: string | undefined
): { email: string; sv: number } | null {
  if (!token || !token.includes('.')) return null
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return null

  try {
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(payload)
      .digest('base64url')
    const a = Buffer.from(sig)
    const b = Buffer.from(expectedSig)
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null

    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { email?: string; sv?: number; exp?: number }
    if (!parsed.email || !parsed.exp || parsed.exp < Date.now()) return null
    return { email: parsed.email, sv: typeof parsed.sv === 'number' ? parsed.sv : 1 }
  } catch {
    return null
  }
}

export async function getCmsSession(): Promise<{ email: string; sv: number } | null> {
  const store = await cookies()
  return verifySessionToken(store.get(COOKIE_NAME)?.value)
}

export const getCmsActor = cache(async (): Promise<AdminActor | null> => {
  const session = await getCmsSession()
  if (!session) return null
  try {
    if (isDatabaseConfigured()) {
      const db = getDb()
      const [row] = await db
        .select({ sessionVersion: adminUsers.sessionVersion, isActive: adminUsers.isActive })
        .from(adminUsers)
        .where(eq(adminUsers.email, session.email.toLowerCase()))
        .limit(1)
      if (row) {
        if (!row.isActive) return null
        if ((row.sessionVersion ?? 1) !== session.sv) return null
      }
    }
    return await resolveAdminActorByEmail(session.email)
  } catch {
    return null
  }
})

export function getSessionCookieName() {
  return COOKIE_NAME
}
