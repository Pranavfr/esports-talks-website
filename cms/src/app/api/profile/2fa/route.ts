import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import {
  adminUsers,
  buildOtpAuthUri,
  generateBackupCodes,
  generateTotpSecret,
  getDb,
  isDatabaseConfigured,
  verifyTotpCode,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isDatabaseConfigured()) return NextResponse.json({ enabled: false })
  const db = getDb()
  const [row] = await db
    .select({ totpEnabled: adminUsers.totpEnabled, totpBackupCodes: adminUsers.totpBackupCodes })
    .from(adminUsers)
    .where(eq(adminUsers.email, actor.email.toLowerCase()))
    .limit(1)
  return NextResponse.json({
    enabled: Boolean(row?.totpEnabled),
    backupCodesRemaining: Array.isArray(row?.totpBackupCodes) ? row.totpBackupCodes.length : 0,
  })
}

export async function POST() {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'DB not configured' }, { status: 500 })

  const secret = generateTotpSecret()
  const otpauthUri = buildOtpAuthUri(secret, actor.email)
  const db = getDb()
  await db
    .update(adminUsers)
    .set({ totpSecret: secret, totpEnabled: false })
    .where(eq(adminUsers.email, actor.email.toLowerCase()))

  return NextResponse.json({ ok: true, secret, otpauthUri })
}

export async function PUT(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'DB not configured' }, { status: 500 })

  const body = (await req.json().catch(() => ({}))) as { code?: string }
  const code = String(body.code ?? '').trim()
  const db = getDb()
  const [row] = await db
    .select({ id: adminUsers.id, totpSecret: adminUsers.totpSecret })
    .from(adminUsers)
    .where(eq(adminUsers.email, actor.email.toLowerCase()))
    .limit(1)
  if (!row?.totpSecret) {
    return NextResponse.json({ error: 'Generate a 2FA secret first.' }, { status: 400 })
  }
  if (!verifyTotpCode(row.totpSecret, code)) {
    return NextResponse.json({ error: 'Invalid 6-digit code. Try again.' }, { status: 400 })
  }

  const backup = generateBackupCodes(8)
  await db
    .update(adminUsers)
    .set({ totpEnabled: true, totpBackupCodes: backup.hashed })
    .where(eq(adminUsers.id, row.id))

  return NextResponse.json({ ok: true, enabled: true, backupCodes: backup.plain })
}

export async function DELETE(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'DB not configured' }, { status: 500 })

  const body = (await req.json().catch(() => ({}))) as { code?: string }
  const db = getDb()
  const [row] = await db
    .select({ id: adminUsers.id, totpSecret: adminUsers.totpSecret, totpEnabled: adminUsers.totpEnabled })
    .from(adminUsers)
    .where(eq(adminUsers.email, actor.email.toLowerCase()))
    .limit(1)
  if (!row?.totpEnabled) {
    return NextResponse.json({ ok: true, enabled: false })
  }
  if (actor.role === 'super_admin') {
    return NextResponse.json(
      { error: '2FA is mandatory for Super Admin accounts and cannot be disabled.' },
      { status: 400 }
    )
  }
  if (!body.code || !row.totpSecret || !verifyTotpCode(row.totpSecret, body.code)) {
    return NextResponse.json({ error: 'Enter your current 6-digit authenticator code to disable 2FA.' }, { status: 400 })
  }

  await db
    .update(adminUsers)
    .set({ totpEnabled: false, totpSecret: null, totpBackupCodes: null })
    .where(eq(adminUsers.id, row.id))

  return NextResponse.json({ ok: true, enabled: false })
}
