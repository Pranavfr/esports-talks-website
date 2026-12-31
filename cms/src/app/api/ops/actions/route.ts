import { NextRequest, NextResponse } from 'next/server'
import { eq, sql } from 'drizzle-orm'
import {
  adminUsers,
  auditLogs,
  cmsAiKeys,
  cmsNotifications,
  games,
  getDb,
  hasPermission,
  isDatabaseConfigured,
  orgs,
  players,
  reviewQueue,
  teams,
  tournaments,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (actor.role !== 'super_admin' && !hasPermission(actor, 'manage_users')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 500 })
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: string
    userId?: string
    mcpKeyId?: string
    reviewItemId?: string
    auditLogId?: string
    decision?: 'approve' | 'deny'
    note?: string
  }

  const db = getDb()

  if (body.action === 'toggle_active' && body.userId) {
    const [u] = await db.select().from(adminUsers).where(eq(adminUsers.id, body.userId)).limit(1)
    if (!u) return NextResponse.json({ error: 'User not found' }, { status: 404 })
    if (u.role === 'super_admin' && actor.role !== 'super_admin') {
      return NextResponse.json({ error: 'Cannot pause a Super Admin.' }, { status: 403 })
    }
    const nextActive = !u.isActive
    await db
      .update(adminUsers)
      .set({
        isActive: nextActive,
        ...(nextActive ? {} : { sessionVersion: sql`${adminUsers.sessionVersion} + 1` }),
      })
      .where(eq(adminUsers.id, u.id))
    return NextResponse.json({ ok: true, isActive: nextActive })
  }

  if (body.action === 'force_logout' && body.userId) {
    const [u] = await db.select().from(adminUsers).where(eq(adminUsers.id, body.userId)).limit(1)
    if (!u) return NextResponse.json({ error: 'User not found' }, { status: 404 })
    await db
      .update(adminUsers)
      .set({ sessionVersion: sql`${adminUsers.sessionVersion} + 1` })
      .where(eq(adminUsers.id, u.id))
    return NextResponse.json({ ok: true, message: `All active sessions revoked for ${u.displayName}.` })
  }

  if (body.action === 'toggle_review_mode' && body.userId) {
    const [u] = await db.select().from(adminUsers).where(eq(adminUsers.id, body.userId)).limit(1)
    if (!u) return NextResponse.json({ error: 'User not found' }, { status: 404 })
    const nextRequireApproval = !u.requireApproval
    await db
      .update(adminUsers)
      .set({
        requireApproval: nextRequireApproval,
        canPublishDirectly: !nextRequireApproval,
      })
      .where(eq(adminUsers.id, u.id))
    return NextResponse.json({ ok: true, requireApproval: nextRequireApproval })
  }

  if (body.action === 'toggle_mcp_key' && body.mcpKeyId) {
    const [k] = await db.select().from(cmsAiKeys).where(eq(cmsAiKeys.id, body.mcpKeyId)).limit(1)
    if (!k) return NextResponse.json({ error: 'MCP key not found' }, { status: 404 })
    const nextActive = !k.isActive
    await db
      .update(cmsAiKeys)
      .set({ isActive: nextActive })
      .where(eq(cmsAiKeys.id, k.id))
    return NextResponse.json({ ok: true, isActive: nextActive })
  }

  if (body.action === 'decide_permission_request' && body.reviewItemId && body.decision) {
    const [item] = await db
      .select()
      .from(reviewQueue)
      .where(eq(reviewQueue.id, body.reviewItemId))
      .limit(1)
    if (!item || item.entityType !== 'permission_request') {
      return NextResponse.json({ error: 'Permission request not found' }, { status: 404 })
    }
    if (item.status !== 'pending') {
      return NextResponse.json({ error: 'Request already processed.' }, { status: 400 })
    }

    const p = (item.payload ?? {}) as {
      requestedPermissions?: string[]
      requestedGameIds?: string[]
      allGamesRequested?: boolean
    }
    const requesterEmail = item.submittedByEmail.toLowerCase()
    const [targetUser] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, requesterEmail))
      .limit(1)

    if (body.decision === 'approve' && targetUser) {
      const mergedPerms = Array.from(
        new Set([...(targetUser.customPermissions ?? []), ...(p.requestedPermissions ?? [])])
      )
      const mergedGames = Array.from(
        new Set([...(targetUser.assignedGameIds ?? []), ...(p.requestedGameIds ?? [])])
      )
      await db
        .update(adminUsers)
        .set({
          customPermissions: mergedPerms,
          assignedGameIds: mergedGames,
          allGamesAccess: Boolean(targetUser.allGamesAccess || p.allGamesRequested),
        })
        .where(eq(adminUsers.id, targetUser.id))
    }

    await db
      .update(reviewQueue)
      .set({
        status: body.decision === 'approve' ? 'approved' : 'rejected',
        reviewedByEmail: actor.email,
        reviewNote: body.note?.trim() || null,
        reviewedAt: new Date(),
      })
      .where(eq(reviewQueue.id, item.id))

    if (targetUser) {
      await db.insert(cmsNotifications).values({
        recipientUserId: targetUser.id,
        recipientEmail: targetUser.email,
        senderEmail: actor.email,
        sourceType: 'review_feedback',
        category: 'permission_request',
        severity: body.decision === 'approve' ? 'success' : 'warning',
        title:
          body.decision === 'approve'
            ? 'Permission Request Approved ✅'
            : 'Permission Request Denied',
        message:
          body.decision === 'approve'
            ? 'Your requested permissions/games are now active on your account. Check My Profile!'
            : body.note?.trim() || 'Your permission request was denied by an admin.',
        actionUrl: '/profile',
      })
    }

    return NextResponse.json({ ok: true })
  }

  if (body.action === 'revert_audit' && body.auditLogId) {
    if (actor.role !== 'super_admin') {
      return NextResponse.json({ error: 'Only Super Admins can revert audit snapshots.' }, { status: 403 })
    }
    const [log] = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.id, body.auditLogId))
      .limit(1)
    if (!log || !log.beforeData || !log.entityId) {
      return NextResponse.json({ error: 'No revertible snapshot found for this entry.' }, { status: 400 })
    }

    const before = { ...(log.beforeData as Record<string, unknown>) }
    delete before.id
    delete before.createdAt
    delete before.updatedAt
    delete before.passwordHash
    delete before.inviteToken

    if (log.entityType === 'admin_user') {
      await db.update(adminUsers).set(before).where(eq(adminUsers.id, log.entityId))
    } else if (log.entityType === 'player') {
      await db.update(players).set(before).where(eq(players.id, log.entityId))
    } else if (log.entityType === 'org') {
      await db.update(orgs).set(before).where(eq(orgs.id, log.entityId))
    } else if (log.entityType === 'team') {
      await db.update(teams).set(before).where(eq(teams.id, log.entityId))
    } else if (log.entityType === 'tournament') {
      await db.update(tournaments).set(before).where(eq(tournaments.id, log.entityId))
    } else if (log.entityType === 'game') {
      await db.update(games).set(before).where(eq(games.id, log.entityId))
    } else {
      return NextResponse.json({ error: `Revert not supported for ${log.entityType}.` }, { status: 400 })
    }

    await db.insert(auditLogs).values({
      actorId: actor.id,
      actorEmail: actor.email,
      action: `revert_${log.entityType}`,
      entityType: log.entityType,
      entityId: log.entityId,
      beforeData: log.afterData ?? null,
      afterData: log.beforeData,
      details: { revertedAuditLogId: log.id },
    })

    return NextResponse.json({ ok: true, message: `Reverted ${log.entityType} snapshot successfully.` })
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}
