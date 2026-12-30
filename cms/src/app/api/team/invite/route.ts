import { createHash, randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import {
  adminUsers,
  auditLogs,
  buildContributorWelcomeMessage,
  canManageRole,
  getDb,
  hasPermission,
  isDatabaseConfigured,
  ROLE_DESCRIPTIONS,
  type AdminRole,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasPermission(actor, 'manage_users')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 500 })
  }

  const body = (await req.json().catch(() => ({}))) as { id?: string }
  const id = (body.id ?? '').trim()
  if (!id) return NextResponse.json({ error: 'Missing user id' }, { status: 400 })

  const db = getDb()
  const [target] = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.id, id))
    .limit(1)

  if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  if (!canManageRole(actor.role, target.role)) {
    return NextResponse.json(
      { error: `Hierarchy denied: cannot manage role ${target.role}` },
      { status: 403 }
    )
  }
  if (target.passwordHash) {
    return NextResponse.json(
      { error: 'This user already has a password set. Use Edit / Password to reset it.' },
      { status: 400 }
    )
  }

  const rawToken = randomBytes(24).toString('hex')
  const tokenHash = createHash('sha256').update(rawToken).digest('hex')
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

  await db
    .update(adminUsers)
    .set({ inviteToken: tokenHash, inviteExpiresAt: expires })
    .where(eq(adminUsers.id, target.id))

  await db
    .insert(auditLogs)
    .values({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'invite_link_generated',
      entityType: 'admin_user',
      entityId: target.id,
      details: { targetEmail: target.email, via: 'cms_manual' },
    })
    .catch(() => {})

  const origin = process.env.NEXT_PUBLIC_CMS_URL?.replace(/\/$/, '') || 'https://admin.esportstalks.com'
  const setupUrl = `${origin}/login?invite=${rawToken}&email=${encodeURIComponent(target.email)}`
  const roleLabel = ROLE_DESCRIPTIONS[target.role as AdminRole]?.label ?? target.role
  const { publicProfileUrl, emailSubject, welcomeMessage } = buildContributorWelcomeMessage({
    name: target.publicName || target.displayName,
    username: target.displayName,
    cmsEmail: target.email,
    roleLabel,
    setupUrl,
  })
  return NextResponse.json({
    ok: true,
    setupUrl,
    publicProfileUrl,
    emailSubject,
    welcomeMessage,
    expiresAt: expires.toISOString(),
  })
}
