import { NextRequest, NextResponse } from 'next/server'
import { desc, eq } from 'drizzle-orm'
import {
  cmsNotifications,
  getDb,
  hasPermission,
  isDatabaseConfigured,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (actor.role !== 'super_admin' && !hasPermission(actor, 'send_alerts')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const campaignId = req.nextUrl.searchParams.get('campaignId')?.trim()
  if (!campaignId) {
    return NextResponse.json({ error: 'campaignId is required' }, { status: 400 })
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ read: [], unread: [] })
  }

  const db = getDb()
  const rows = await db
    .select({
      recipientEmail: cmsNotifications.recipientEmail,
      isRead: cmsNotifications.isRead,
      readAt: cmsNotifications.readAt,
      createdAt: cmsNotifications.createdAt,
    })
    .from(cmsNotifications)
    .where(eq(cmsNotifications.campaignId, campaignId))
    .orderBy(desc(cmsNotifications.isRead), cmsNotifications.recipientEmail)

  const read = rows
    .filter((r) => r.isRead)
    .map((r) => ({
      email: r.recipientEmail,
      readAt: r.readAt instanceof Date ? r.readAt.toISOString() : r.readAt ? String(r.readAt) : null,
    }))
  const unread = rows
    .filter((r) => !r.isRead)
    .map((r) => ({
      email: r.recipientEmail,
    }))

  return NextResponse.json({ read, unread, total: rows.length })
}
