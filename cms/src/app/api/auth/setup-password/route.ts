import { createHash, timingSafeEqual } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import {
  adminUsers,
  auditLogs,
  getDb,
  hashAdminPassword,
  isDatabaseConfigured,
} from '@esportstalks/backend'
import { createSessionToken, getSessionCookieName } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 500 })
  }
  const body = (await req.json().catch(() => ({}))) as {
    email?: string
    inviteToken?: string
    password?: string
    publicName?: string | null
    bio?: string | null
  }

  const email = (body.email ?? '').trim().toLowerCase()
  const inviteToken = (body.inviteToken ?? '').trim()
  const password = body.password ?? ''

  if (!email || !inviteToken) {
    return NextResponse.json({ error: 'Invalid or missing invite link.' }, { status: 400 })
  }
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: 'Password must be between 8 and 128 characters.' },
      { status: 400 }
    )
  }

  const db = getDb()
  const [user] = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, email))
    .limit(1)

  const incomingHash = createHash('sha256').update(inviteToken).digest('hex')
  const storedHash = user?.inviteToken ?? ''
  const hashesMatch =
    storedHash.length === incomingHash.length &&
    timingSafeEqual(Buffer.from(storedHash), Buffer.from(incomingHash))

  if (!user || !user.inviteToken || !hashesMatch) {
    return NextResponse.json(
      { error: 'This setup link is invalid or has already been used.' },
      { status: 403 }
    )
  }

  if (user.inviteExpiresAt && new Date(user.inviteExpiresAt).getTime() < Date.now()) {
    return NextResponse.json(
      { error: 'This setup link has expired. Ask an admin for a fresh invite link.' },
      { status: 403 }
    )
  }

  const publicName =
    typeof body.publicName === 'string' && body.publicName.trim()
      ? body.publicName.trim().slice(0, 80)
      : user.publicName
  const bio =
    typeof body.bio === 'string' && body.bio.trim()
      ? body.bio.trim().slice(0, 400)
      : user.bio

  await db
    .update(adminUsers)
    .set({
      passwordHash: hashAdminPassword(password),
      inviteToken: null,
      inviteExpiresAt: null,
      publicName,
      bio,
      lastLoginAt: new Date(),
    })
    .where(eq(adminUsers.id, user.id))

  await db
    .insert(auditLogs)
    .values({
      actorId: user.id,
      actorEmail: user.email,
      action: 'setup_password_completed',
      entityType: 'admin_user',
      entityId: user.id,
      details: { via: 'invite_link', publicName: publicName ?? null },
    })
    .catch(() => {})

  const sessionToken = createSessionToken(user.email)
  const res = NextResponse.json({ ok: true, redirectTo: '/profile' })
  res.cookies.set(getSessionCookieName(), sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
  return res
}
