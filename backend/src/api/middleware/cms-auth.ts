import crypto from 'node:crypto'
import type { Context } from 'hono'
import { getCookie } from 'hono/cookie'
import { resolveAdminActorByEmail } from '../../services/cms-ops.js'
import type { AdminActor } from '../../services/rbac.js'

export const CMS_COOKIE_NAME = 'et_cms_session'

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

export function createSessionToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 })
  ).toString('base64url')
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url')
  return `${payload}.${sig}`
}

export function verifySessionToken(
  token: string | undefined
): { email: string } | null {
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
    ) as { email?: string; exp?: number }
    if (!parsed.email || !parsed.exp || parsed.exp < Date.now()) return null
    return { email: parsed.email }
  } catch {
    return null
  }
}

export async function getCmsActorFromContext(
  c: Context
): Promise<AdminActor | null> {
  const authHeader = c.req.header('authorization')
  const bearer = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : undefined
  const token = bearer || getCookie(c, CMS_COOKIE_NAME)
  const session = verifySessionToken(token)
  if (!session) return null
  try {
    return await resolveAdminActorByEmail(session.email)
  } catch {
    return null
  }
}
