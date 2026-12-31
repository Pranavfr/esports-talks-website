import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import {
  adminUsers,
  ALL_CMS_PERMISSIONS,
  cmsNotifications,
  getDb,
  isDatabaseConfigured,
  reviewQueue,
  type CmsPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 500 })
  }

  const body = (await req.json().catch(() => ({}))) as {
    requestedPermissions?: string[]
    requestedGameIds?: string[]
    allGamesRequested?: boolean
    reason?: string
  }

  const allowedSet = new Set<string>(ALL_CMS_PERMISSIONS)
  const requestedPermissions = Array.isArray(body.requestedPermissions)
    ? Array.from(new Set(body.requestedPermissions.filter((p) => allowedSet.has(p)))) as CmsPermission[]
    : []
  const allGamesRequested = Boolean(body.allGamesRequested)
  const requestedGameIds =
    !allGamesRequested && Array.isArray(body.requestedGameIds)
      ? Array.from(new Set(body.requestedGameIds.filter((g) => typeof g === 'string' && g.trim())))
      : []
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : ''

  if (requestedPermissions.length === 0 && requestedGameIds.length === 0 && !allGamesRequested) {
    return NextResponse.json(
      { error: 'Select at least one permission or game to request.' },
      { status: 400 }
    )
  }

  const db = getDb()
  const [item] = await db
    .insert(reviewQueue)
    .values({
      submittedById: actor.id,
      submittedByEmail: actor.email,
      entityType: 'permission_request',
      entityId: actor.id,
      action: 'create',
      payload: {
        currentRole: actor.role,
        requestedPermissions,
        requestedGameIds,
        allGamesRequested,
        reason: reason || null,
      },
      status: 'pending',
    })
    .returning()

  // Notify super_admins in-app so the request shows up in their inbox immediately
  try {
    const admins = await db
      .select({ id: adminUsers.id, email: adminUsers.email })
      .from(adminUsers)
      .where(eq(adminUsers.role, 'super_admin'))
    if (admins.length > 0) {
      const summaryParts: string[] = []
      if (requestedPermissions.length > 0) {
        summaryParts.push(`${requestedPermissions.length} permission(s)`)
      }
      if (allGamesRequested) {
        summaryParts.push('All Games access')
      } else if (requestedGameIds.length > 0) {
        summaryParts.push(`${requestedGameIds.length} game(s)`)
      }
      await db.insert(cmsNotifications).values(
        admins.map((a) => ({
          recipientUserId: a.id,
          recipientEmail: a.email,
          senderEmail: actor.email,
          sourceType: 'review_feedback',
          category: 'permission_request',
          severity: 'info',
          title: `Permission Request from ${actor.displayName}`,
          message: `Requested ${summaryParts.join(' & ')}.${reason ? ` Note: "${reason}"` : ''}`,
          actionUrl: '/team',
        }))
      )
    }
  } catch {
    // Non-blocking notification
  }

  return NextResponse.json({
    ok: true,
    request: {
      id: item.id,
      status: item.status,
      createdAt: item.createdAt,
      requestedPermissions,
      requestedGameIds,
      allGamesRequested,
      reason: reason || null,
    },
  })
}
