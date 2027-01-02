import { NextResponse } from 'next/server'
import { and, desc, eq, ne, sql } from 'drizzle-orm'
import {
  adminUsers,
  articles,
  auditLogs,
  cmsAiKeys,
  contributorApplications,
  games,
  getDb,
  hasPermission,
  isDatabaseConfigured,
  mediaAssets,
  orgCreators,
  orgs,
  players,
  reviewQueue,
  teams,
  tournaments,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

function canViewOps(actor: NonNullable<Awaited<ReturnType<typeof getCmsActor>>>) {
  return (
    actor.role === 'super_admin' ||
    actor.role === 'managing_editor' ||
    actor.role === 'team_coordinator' ||
    hasPermission(actor, 'view_team_analytics') ||
    hasPermission(actor, 'manage_users')
  )
}

function toIso(v: Date | string | null | undefined): string | null {
  if (!v) return null
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.toISOString()
  return String(v)
}

function toMs(v: Date | string | null | undefined): number {
  if (!v) return 0
  const d = v instanceof Date ? v : new Date(v)
  return Number.isNaN(d.getTime()) ? 0 : d.getTime()
}

export async function GET() {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!canViewOps(actor)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'Database not configured' }, { status: 500 })

  const db = getDb()
  const now = Date.now()
  const DAY = 24 * 60 * 60 * 1000
  const iso10m = new Date(now - 10 * 60 * 1000).toISOString()
  const iso1d = new Date(now - DAY).toISOString()
  const iso7d = new Date(now - 7 * DAY).toISOString()
  const iso14d = new Date(now - 14 * DAY).toISOString()
  const iso30d = new Date(now - 30 * DAY).toISOString()
  const ms7d = now - 7 * DAY

  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const isoTodayStart = startOfToday.toISOString()

  const mcpExpr = sql`(lower(${auditLogs.action}) like 'mcp:%' or lower(${auditLogs.action}) like 'ai_%' or lower(${auditLogs.action}) like '%mcp%')`
  const createExpr = sql`(lower(${auditLogs.action}) like '%create%' or lower(${auditLogs.action}) like '%add%')`
  const deleteExpr = sql`(lower(${auditLogs.action}) like '%delete%' or lower(${auditLogs.action}) like '%archive%' or lower(${auditLogs.action}) like '%remove%')`
  const reviewExpr = sql`(lower(${auditLogs.action}) like '%review%')`

  const [
    userRows,
    keyRows,
    [auditTotals],
    actorAggRows,
    dailyAggRows,
    entityAggRows,
    topActionRows,
    recentAuditRows,
    reviewAggRows,
    [pendingReviewSummary],
    pendingPermRows,
    appRows,
    gameRows,
    teamGameAgg,
    playerGameAgg,
    tourneyGameAgg,
    [playerGrowth],
    [orgGrowth],
    [teamGrowth],
    [tourneyGrowth],
    [articleGrowth],
    [creatorGrowth],
    [mediaGrowth],
  ] = await Promise.all([
    db
      .select({
        id: adminUsers.id,
        email: adminUsers.email,
        displayName: adminUsers.displayName,
        publicName: adminUsers.publicName,
        role: adminUsers.role,
        assignedGameIds: adminUsers.assignedGameIds,
        allGamesAccess: adminUsers.allGamesAccess,
        requireApproval: adminUsers.requireApproval,
        canPublishDirectly: adminUsers.canPublishDirectly,
        isActive: adminUsers.isActive,
        sessionVersion: adminUsers.sessionVersion,
        totpEnabled: adminUsers.totpEnabled,
        lockedUntil: adminUsers.lockedUntil,
        failedLoginAttempts: adminUsers.failedLoginAttempts,
        passwordHash: adminUsers.passwordHash,
        inviteToken: adminUsers.inviteToken,
        inviteExpiresAt: adminUsers.inviteExpiresAt,
        lastLoginAt: adminUsers.lastLoginAt,
      })
      .from(adminUsers),
    db
      .select({
        id: cmsAiKeys.id,
        ownerEmail: cmsAiKeys.ownerEmail,
        isActive: cmsAiKeys.isActive,
        revokedAt: cmsAiKeys.revokedAt,
        usageCount: cmsAiKeys.usageCount,
        lastUsedAt: cmsAiKeys.lastUsedAt,
      })
      .from(cmsAiKeys),
    db
      .select({
        edits1d: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso1d} then 1 else 0 end)`,
        edits7d: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso7d} then 1 else 0 end)`,
        edits30d: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso30d} then 1 else 0 end)`,
        editsTotal: sql<number>`count(*)`,
        mcp1d: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso1d} and ${mcpExpr} then 1 else 0 end)`,
        mcp7d: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso7d} and ${mcpExpr} then 1 else 0 end)`,
        mcp30d: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso30d} and ${mcpExpr} then 1 else 0 end)`,
        mcpTotal: sql<number>`sum(case when ${mcpExpr} then 1 else 0 end)`,
        creates30d: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso30d} and ${createExpr} then 1 else 0 end)`,
        deletes30d: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso30d} and ${deleteExpr} then 1 else 0 end)`,
        reviews30d: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso30d} and ${reviewExpr} then 1 else 0 end)`,
      })
      .from(auditLogs),
    db
      .select({
        email: sql<string>`lower(${auditLogs.actorEmail})`,
        d1: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso1d} then 1 else 0 end)`,
        d7: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso7d} then 1 else 0 end)`,
        d30: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso30d} then 1 else 0 end)`,
        total: sql<number>`count(*)`,
        mcp30d: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso30d} and ${mcpExpr} then 1 else 0 end)`,
        deletes10m: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso10m} and ${deleteExpr} then 1 else 0 end)`,
      })
      .from(auditLogs)
      .groupBy(sql`lower(${auditLogs.actorEmail})`),
    db
      .select({
        day: sql<string>`substr(${auditLogs.createdAt}, 1, 10)`,
        total: sql<number>`count(*)`,
        mcp: sql<number>`sum(case when ${mcpExpr} then 1 else 0 end)`,
        creates: sql<number>`sum(case when ${createExpr} then 1 else 0 end)`,
        deletes: sql<number>`sum(case when ${deleteExpr} then 1 else 0 end)`,
      })
      .from(auditLogs)
      .where(sql`${auditLogs.createdAt} >= ${iso14d}`)
      .groupBy(sql`substr(${auditLogs.createdAt}, 1, 10)`),
    db
      .select({
        entityType: auditLogs.entityType,
        count30d: sql<number>`sum(case when ${auditLogs.createdAt} >= ${iso30d} then 1 else 0 end)`,
        countTotal: sql<number>`count(*)`,
      })
      .from(auditLogs)
      .groupBy(auditLogs.entityType),
    db
      .select({
        action: auditLogs.action,
        cnt: sql<number>`count(*)`,
      })
      .from(auditLogs)
      .where(sql`${auditLogs.createdAt} >= ${iso30d}`)
      .groupBy(auditLogs.action)
      .orderBy(desc(sql`count(*)`))
      .limit(14),
    // Metadata only — NO beforeData/afterData bulk payload!
    db
      .select({
        id: auditLogs.id,
        actorEmail: auditLogs.actorEmail,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(40),
    db
      .select({
        email: sql<string>`lower(${reviewQueue.submittedByEmail})`,
        status: reviewQueue.status,
        cnt: sql<number>`count(*)`,
      })
      .from(reviewQueue)
      .groupBy(sql`lower(${reviewQueue.submittedByEmail})`, reviewQueue.status),
    db
      .select({
        cnt: sql<number>`count(*)`,
        oldest: sql<string | null>`min(${reviewQueue.createdAt})`,
      })
      .from(reviewQueue)
      .where(and(eq(reviewQueue.status, 'pending'), ne(reviewQueue.entityType, 'permission_request'))),
    db
      .select()
      .from(reviewQueue)
      .where(and(eq(reviewQueue.status, 'pending'), eq(reviewQueue.entityType, 'permission_request')))
      .orderBy(desc(reviewQueue.createdAt)),
    db
      .select({ status: contributorApplications.status })
      .from(contributorApplications),
    db
      .select({ id: games.id, name: games.name, shortName: games.shortName, slug: games.slug })
      .from(games),
    db
      .select({
        gameId: teams.gameId,
        total: sql<number>`count(*)`,
        updated14d: sql<number>`sum(case when ${teams.createdAt} >= ${iso14d} then 1 else 0 end)`,
      })
      .from(teams)
      .groupBy(teams.gameId),
    db
      .select({
        gameId: players.gameId,
        total: sql<number>`count(*)`,
        updated14d: sql<number>`sum(case when ${players.createdAt} >= ${iso14d} then 1 else 0 end)`,
      })
      .from(players)
      .groupBy(players.gameId),
    db
      .select({
        gameId: tournaments.gameId,
        total: sql<number>`count(*)`,
        updated14d: sql<number>`sum(case when ${tournaments.createdAt} >= ${iso14d} then 1 else 0 end)`,
      })
      .from(tournaments)
      .groupBy(tournaments.gameId),
    db
      .select({
        total: sql<number>`count(*)`,
        today: sql<number>`sum(case when ${players.createdAt} >= ${isoTodayStart} then 1 else 0 end)`,
        d7: sql<number>`sum(case when ${players.createdAt} >= ${iso7d} then 1 else 0 end)`,
        d30: sql<number>`sum(case when ${players.createdAt} >= ${iso30d} then 1 else 0 end)`,
      })
      .from(players),
    db
      .select({
        total: sql<number>`count(*)`,
        today: sql<number>`sum(case when ${orgs.createdAt} >= ${isoTodayStart} then 1 else 0 end)`,
        d7: sql<number>`sum(case when ${orgs.createdAt} >= ${iso7d} then 1 else 0 end)`,
        d30: sql<number>`sum(case when ${orgs.createdAt} >= ${iso30d} then 1 else 0 end)`,
      })
      .from(orgs),
    db
      .select({
        total: sql<number>`count(*)`,
        today: sql<number>`sum(case when ${teams.createdAt} >= ${isoTodayStart} then 1 else 0 end)`,
        d7: sql<number>`sum(case when ${teams.createdAt} >= ${iso7d} then 1 else 0 end)`,
        d30: sql<number>`sum(case when ${teams.createdAt} >= ${iso30d} then 1 else 0 end)`,
      })
      .from(teams),
    db
      .select({
        total: sql<number>`count(*)`,
        today: sql<number>`sum(case when ${tournaments.createdAt} >= ${isoTodayStart} then 1 else 0 end)`,
        d7: sql<number>`sum(case when ${tournaments.createdAt} >= ${iso7d} then 1 else 0 end)`,
        d30: sql<number>`sum(case when ${tournaments.createdAt} >= ${iso30d} then 1 else 0 end)`,
      })
      .from(tournaments),
    db
      .select({
        total: sql<number>`count(*)`,
        today: sql<number>`sum(case when ${articles.updatedAt} >= ${isoTodayStart} then 1 else 0 end)`,
        d7: sql<number>`sum(case when ${articles.updatedAt} >= ${iso7d} then 1 else 0 end)`,
        d30: sql<number>`sum(case when ${articles.updatedAt} >= ${iso30d} then 1 else 0 end)`,
      })
      .from(articles),
    db
      .select({
        total: sql<number>`count(*)`,
        today: sql<number>`sum(case when ${orgCreators.createdAt} >= ${isoTodayStart} then 1 else 0 end)`,
        d7: sql<number>`sum(case when ${orgCreators.createdAt} >= ${iso7d} then 1 else 0 end)`,
        d30: sql<number>`sum(case when ${orgCreators.createdAt} >= ${iso30d} then 1 else 0 end)`,
      })
      .from(orgCreators),
    db
      .select({
        total: sql<number>`count(*)`,
        today: sql<number>`sum(case when ${mediaAssets.createdAt} >= ${isoTodayStart} then 1 else 0 end)`,
        d7: sql<number>`sum(case when ${mediaAssets.createdAt} >= ${iso7d} then 1 else 0 end)`,
        d30: sql<number>`sum(case when ${mediaAssets.createdAt} >= ${iso30d} then 1 else 0 end)`,
      })
      .from(mediaAssets),
  ])

  const gameNameById = new Map(gameRows.map((g) => [g.id, g.shortName || g.name]))
  const userByEmail = new Map(userRows.map((u) => [u.email.toLowerCase(), u]))

  // Index MCP keys by owner email
  const keysByEmail = new Map<
    string,
    { id: string; isActive: boolean; usageCount: number; lastUsedAt: string | null }[]
  >()
  for (const k of keyRows) {
    const email = (k.ownerEmail || '').toLowerCase()
    const list = keysByEmail.get(email) ?? []
    list.push({
      id: k.id,
      isActive: Boolean(k.isActive) && !k.revokedAt,
      usageCount: k.usageCount ?? 0,
      lastUsedAt: toIso(k.lastUsedAt),
    })
    keysByEmail.set(email, list)
  }

  // Review queue stats per submitter
  const queueStats = new Map<
    string,
    { approved: number; rejected: number; returned: number; pending: number }
  >()
  for (const r of reviewAggRows) {
    const st = queueStats.get(r.email) ?? { approved: 0, rejected: 0, returned: 0, pending: 0 }
    const c = Number(r.cnt) || 0
    if (r.status === 'approved') st.approved += c
    else if (r.status === 'rejected') st.rejected += c
    else if (r.status === 'returned') st.returned += c
    else if (r.status === 'pending') st.pending += c
    queueStats.set(r.email, st)
  }

  const pendingReviewsTotal = Number(pendingReviewSummary?.cnt) || 0
  const oldestPendingMs = toMs(pendingReviewSummary?.oldest)

  const pendingPermissionRequests = pendingPermRows.map((q) => {
    const email = (q.submittedByEmail || '').toLowerCase()
    const p = (q.payload ?? {}) as Record<string, unknown>
    const u = userByEmail.get(email)
    const gIds = Array.isArray(p.requestedGameIds) ? (p.requestedGameIds as string[]) : []
    return {
      id: q.id,
      submittedByEmail: q.submittedByEmail,
      submittedByName: u?.publicName || u?.displayName || q.submittedByEmail,
      currentRole: String(p.currentRole || u?.role || 'contributor'),
      requestedPermissions: Array.isArray(p.requestedPermissions)
        ? (p.requestedPermissions as string[])
        : [],
      requestedGameIds: gIds,
      requestedGameNames: gIds.map((gid) => gameNameById.get(gid) ?? gid),
      allGamesRequested: Boolean(p.allGamesRequested),
      reason: typeof p.reason === 'string' ? p.reason : null,
      createdAt: toIso(q.createdAt),
    }
  })

  // Per-contributor edit counts from SQL
  const editsByEmail = new Map(
    actorAggRows.map((r) => [
      r.email,
      {
        d1: Number(r.d1) || 0,
        d7: Number(r.d7) || 0,
        d30: Number(r.d30) || 0,
        total: Number(r.total) || 0,
        mcp30d: Number(r.mcp30d) || 0,
        deletes10m: Number(r.deletes10m) || 0,
      },
    ])
  )

  const editsToday = Number(auditTotals?.edits1d) || 0
  const edits7d = Number(auditTotals?.edits7d) || 0
  const edits30d = Number(auditTotals?.edits30d) || 0
  const editsTotalAllTime = Number(auditTotals?.editsTotal) || 0
  const mcpCalls1d = Number(auditTotals?.mcp1d) || 0
  const mcpCalls7d = Number(auditTotals?.mcp7d) || 0
  const mcpCalls30d = Number(auditTotals?.mcp30d) || 0
  const mcpCallsTotal = Number(auditTotals?.mcpTotal) || 0
  const creates30d = Number(auditTotals?.creates30d) || 0
  const deletes30d = Number(auditTotals?.deletes30d) || 0
  const reviews30d = Number(auditTotals?.reviews30d) || 0
  const updates30d = Math.max(0, edits30d - creates30d - deletes30d - reviews30d)

  // Build continuous 14-day timeline
  const dailyMap = new Map(
    dailyAggRows.map((d) => [
      d.day,
      {
        total: Number(d.total) || 0,
        mcp: Number(d.mcp) || 0,
        creates: Number(d.creates) || 0,
        deletes: Number(d.deletes) || 0,
      },
    ])
  )
  const dailyActivity: {
    date: string
    label: string
    total: number
    cms: number
    mcp: number
    creates: number
    deletes: number
  }[] = []
  for (let i = 13; i >= 0; i--) {
    const dt = new Date(now - i * DAY)
    const key = dt.toISOString().slice(0, 10)
    const hit = dailyMap.get(key) ?? { total: 0, mcp: 0, creates: 0, deletes: 0 }
    dailyActivity.push({
      date: key,
      label: dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      total: hit.total,
      cms: Math.max(0, hit.total - hit.mcp),
      mcp: hit.mcp,
      creates: hit.creates,
      deletes: hit.deletes,
    })
  }

  // Recent lightweight audit events (diffs fetched on click via /api/audit/diff)
  const recentAuditEvents = recentAuditRows.map((a) => {
    const u = userByEmail.get((a.actorEmail || '').toLowerCase())
    return {
      id: a.id,
      actorEmail: a.actorEmail,
      actorName: u?.publicName || u?.displayName || a.actorEmail,
      action: a.action,
      entityType: a.entityType,
      entityId: a.entityId ?? null,
      createdAt: toIso(a.createdAt),
      canRevert:
        Boolean(a.entityId) &&
        ['admin_user', 'player', 'org', 'team', 'tournament', 'game'].includes(a.entityType),
    }
  })

  // Build contributor scorecard
  let active7d = 0
  let unactivatedInvites = 0
  let twoFactorEnabled = 0
  let twoFactorMissingAdmins = 0
  let lockedAccounts = 0
  let mcpConnectedCount = 0
  let mcpKeyUnusedCount = 0
  let mcpNotConnectedCount = 0
  const alerts: {
    id: string
    severity: 'critical' | 'warning' | 'info'
    title: string
    detail: string
    email?: string
  }[] = []

  if (oldestPendingMs > 0 && now - oldestPendingMs > DAY) {
    const hrs = Math.round((now - oldestPendingMs) / (60 * 60 * 1000))
    alerts.push({
      id: 'stale-queue',
      severity: hrs > 48 ? 'critical' : 'warning',
      title: `Stale Review Queue (${pendingReviewsTotal} pending)`,
      detail: `Oldest item has been waiting ${hrs} hours for review.`,
    })
  }
  if (pendingPermissionRequests.length > 0) {
    alerts.push({
      id: 'perm-requests',
      severity: 'info',
      title: `${pendingPermissionRequests.length} Permission Request(s) waiting`,
      detail: 'Contributors requested extra permissions or games from My Profile.',
    })
  }

  const contributors = userRows
    .map((u) => {
      const email = u.email.toLowerCase()
      const e = editsByEmail.get(email) ?? {
        d1: 0,
        d7: 0,
        d30: 0,
        total: 0,
        mcp30d: 0,
        deletes10m: 0,
      }
      const q = queueStats.get(email) ?? { approved: 0, rejected: 0, returned: 0, pending: 0 }
      const keys = keysByEmail.get(email) ?? []
      const mcpCalls = keys.reduce((s, k) => s + k.usageCount, 0)
      const mcpActive = keys.some((k) => k.isActive)
      const mcpKeyId = keys[0]?.id ?? null
      const mcpKeyCount = keys.length
      let mcpLastUsedAt: string | null = null
      let mcpLastUsedMs = 0
      for (const k of keys) {
        if (k.lastUsedAt) {
          const ms = toMs(k.lastUsedAt)
          if (ms > mcpLastUsedMs) {
            mcpLastUsedMs = ms
            mcpLastUsedAt = k.lastUsedAt
          }
        }
      }
      const mcpConnected = mcpCalls > 0 || Boolean(mcpLastUsedAt)
      const mcpStatus: 'connected' | 'key_unused' | 'not_connected' = mcpConnected
        ? 'connected'
        : mcpKeyCount > 0
          ? 'key_unused'
          : 'not_connected'
      if (u.isActive) {
        if (mcpStatus === 'connected') mcpConnectedCount += 1
        else if (mcpStatus === 'key_unused') mcpKeyUnusedCount += 1
        else mcpNotConnectedCount += 1
      }

      const reviewedCount = q.approved + q.rejected + q.returned
      const approvalRate = reviewedCount > 0 ? Math.round((q.approved / reviewedCount) * 100) : null

      const lastLoginMs = toMs(u.lastLoginAt)
      const inviteExpMs = toMs(u.inviteExpiresAt)
      const hasPassword = Boolean(u.passwordHash)
      const totpOn = Boolean(u.totpEnabled)
      const lockedMs = toMs(u.lockedUntil)
      const isLocked = lockedMs > now
      if (totpOn) twoFactorEnabled += 1
      else if (u.role === 'super_admin' && u.isActive) twoFactorMissingAdmins += 1
      if (isLocked) lockedAccounts += 1

      if (isLocked) {
        alerts.push({
          id: `locked-${u.id}`,
          severity: 'critical',
          title: `Account Locked (5 Failed Logins) — ${u.publicName || u.displayName}`,
          detail: `Temporarily locked until ${new Date(lockedMs).toLocaleTimeString()}.`,
          email: u.email,
        })
      }

      let inviteStatus: 'active' | 'invite_pending' | 'expired' | 'disabled' = 'active'
      if (!u.isActive) inviteStatus = 'disabled'
      else if (!hasPassword && u.inviteToken) {
        inviteStatus = inviteExpMs > 0 && inviteExpMs < now ? 'expired' : 'invite_pending'
        unactivatedInvites += 1
      } else if (!hasPassword) {
        inviteStatus = 'invite_pending'
        unactivatedInvites += 1
      }

      if (u.isActive && (e.d7 > 0 || lastLoginMs >= ms7d)) active7d += 1

      let trustScore = 50
      if (approvalRate !== null)
        trustScore = Math.round(approvalRate * 0.65 + Math.min(35, e.d30 * 1.5))
      else
        trustScore = Math.min(
          100,
          45 + Math.min(40, e.d30 * 2) + (u.role === 'super_admin' ? 15 : 0)
        )
      if (!u.isActive) trustScore = 0

      const promoteReady =
        u.role === 'contributor' && q.approved >= 10 && (approvalRate ?? 0) >= 85
      const inactive7d = u.isActive && hasPassword && e.d7 === 0 && lastLoginMs < ms7d
      const lowApproval = reviewedCount >= 3 && (approvalRate ?? 100) < 60

      if (e.deletes10m >= 3) {
        alerts.push({
          id: `mass-del-${u.id}`,
          severity: 'critical',
          title: `Mass Delete/Archive Spike — ${u.publicName || u.displayName}`,
          detail: `${e.deletes10m} delete/archive actions in the last 10 minutes.`,
          email: u.email,
        })
      }
      if (lowApproval) {
        alerts.push({
          id: `low-acc-${u.id}`,
          severity: 'warning',
          title: `Low Approval Rate — ${u.publicName || u.displayName}`,
          detail: `${approvalRate}% approved across ${reviewedCount} reviewed submissions.`,
          email: u.email,
        })
      }

      return {
        id: u.id,
        email: u.email,
        displayName: u.displayName,
        publicName: u.publicName,
        role: u.role,
        assignedGameIds: u.assignedGameIds ?? [],
        assignedGameNames: (u.assignedGameIds ?? []).map((gid) => gameNameById.get(gid) ?? gid),
        allGamesAccess: Boolean(u.allGamesAccess),
        requireApproval: Boolean(u.requireApproval),
        canPublishDirectly: Boolean(u.canPublishDirectly),
        isActive: Boolean(u.isActive),
        sessionVersion: u.sessionVersion ?? 1,
        totpEnabled: totpOn,
        isLocked,
        failedLoginAttempts: u.failedLoginAttempts ?? 0,
        inviteStatus,
        lastLoginAt: toIso(u.lastLoginAt),
        edits1d: e.d1,
        edits7d: e.d7,
        edits30d: e.d30,
        editsTotal: e.total,
        mcpEdits30d: e.mcp30d,
        approved: q.approved,
        rejected: q.rejected,
        returned: q.returned,
        pending: q.pending,
        approvalRate,
        trustScore,
        mcpCalls,
        mcpActive,
        mcpKeyId,
        mcpKeyCount,
        mcpLastUsedAt,
        mcpConnected,
        mcpStatus,
        flags: {
          promoteReady,
          inactive7d,
          lowApproval,
        },
      }
    })
    .sort((a, b) => b.edits7d - a.edits7d || b.edits30d - a.edits30d || b.trustScore - a.trustScore)

  const funnel = {
    applied: appRows.length,
    approved: appRows.filter((a) => a.status === 'approved').length,
    accountsCreated: userRows.length,
    passwordSet: userRows.filter((u) => Boolean(u.passwordHash)).length,
    madeFirstEdit: userRows.filter((u) => (editsByEmail.get(u.email.toLowerCase())?.total ?? 0) > 0).length,
    active7d,
  }

  const teamsByGame = new Map(teamGameAgg.map((r) => [r.gameId, { total: Number(r.total) || 0, upd: Number(r.updated14d) || 0 }]))
  const playersByGame = new Map(playerGameAgg.map((r) => [r.gameId, { total: Number(r.total) || 0, upd: Number(r.updated14d) || 0 }]))
  const tourneysByGame = new Map(tourneyGameAgg.map((r) => [r.gameId, { total: Number(r.total) || 0, upd: Number(r.updated14d) || 0 }]))

  const gameCoverage = gameRows
    .map((g) => {
      const assignedEditors = userRows.filter(
        (u) => u.isActive && (u.allGamesAccess || (u.assignedGameIds ?? []).includes(g.id))
      ).length
      const tInfo = teamsByGame.get(g.id) ?? { total: 0, upd: 0 }
      const pInfo = playersByGame.get(g.id) ?? { total: 0, upd: 0 }
      const trInfo = tourneysByGame.get(g.id) ?? { total: 0, upd: 0 }
      const edits14d = tInfo.upd + pInfo.upd + trInfo.upd
      const entityTotal = tInfo.total + pInfo.total + trInfo.total
      const health: 'healthy' | 'low' | 'neglected' =
        edits14d >= 5 ? 'healthy' : edits14d >= 1 ? 'low' : 'neglected'
      return {
        id: g.id,
        name: g.name,
        shortName: g.shortName,
        slug: g.slug,
        assignedEditors,
        teams: tInfo.total,
        players: pInfo.total,
        tournaments: trInfo.total,
        edits14d,
        entityTotal,
        health,
      }
    })
    .sort((a, b) => b.entityTotal - a.entityTotal || b.edits14d - a.edits14d)

  const neglectedGamesCount = gameCoverage.filter(
    (g) => g.entityTotal > 0 && g.health === 'neglected'
  ).length

  if (mcpKeyUnusedCount + mcpNotConnectedCount > 0) {
    alerts.push({
      id: 'mcp-not-connected',
      severity: 'warning',
      title: `${mcpKeyUnusedCount + mcpNotConnectedCount} active user(s) have not used MCP yet`,
      detail: `${mcpConnectedCount} connected (≥1 command), ${mcpKeyUnusedCount} key unused, ${mcpNotConnectedCount} no key. Auto-reminder fires every 12 hours.`,
    })
  }

  if (neglectedGamesCount > 0) {
    alerts.push({
      id: 'neglected-games',
      severity: 'info',
      title: `${neglectedGamesCount} active game(s) had 0 edits in 14 days`,
      detail: 'Check Game Coverage tab to assign contributors or run an MCP refresh.',
    })
  }

  const contentGrowth = [
    { label: 'Players', today: Number(playerGrowth?.today) || 0, d7: Number(playerGrowth?.d7) || 0, d30: Number(playerGrowth?.d30) || 0, total: Number(playerGrowth?.total) || 0 },
    { label: 'Organizations', today: Number(orgGrowth?.today) || 0, d7: Number(orgGrowth?.d7) || 0, d30: Number(orgGrowth?.d30) || 0, total: Number(orgGrowth?.total) || 0 },
    { label: 'Teams', today: Number(teamGrowth?.today) || 0, d7: Number(teamGrowth?.d7) || 0, d30: Number(teamGrowth?.d30) || 0, total: Number(teamGrowth?.total) || 0 },
    { label: 'Tournaments', today: Number(tourneyGrowth?.today) || 0, d7: Number(tourneyGrowth?.d7) || 0, d30: Number(tourneyGrowth?.d30) || 0, total: Number(tourneyGrowth?.total) || 0 },
    { label: 'News Articles', today: Number(articleGrowth?.today) || 0, d7: Number(articleGrowth?.d7) || 0, d30: Number(articleGrowth?.d30) || 0, total: Number(articleGrowth?.total) || 0 },
    { label: 'Creators', today: Number(creatorGrowth?.today) || 0, d7: Number(creatorGrowth?.d7) || 0, d30: Number(creatorGrowth?.d30) || 0, total: Number(creatorGrowth?.total) || 0 },
    { label: 'Media Assets', today: Number(mediaGrowth?.today) || 0, d7: Number(mediaGrowth?.d7) || 0, d30: Number(mediaGrowth?.d30) || 0, total: Number(mediaGrowth?.total) || 0 },
  ]

  const entityBreakdown = entityAggRows
    .map((r) => ({
      entityType: r.entityType,
      count30d: Number(r.count30d) || 0,
      countTotal: Number(r.countTotal) || 0,
    }))
    .sort((a, b) => b.count30d - a.count30d || b.countTotal - a.countTotal)
    .slice(0, 12)

  const topActions = topActionRows.map((r) => ({
    action: r.action,
    count: Number(r.cnt) || 0,
    isMcp: /mcp|ai_/i.test(r.action),
  }))

  return NextResponse.json({
    kpis: {
      totalContributors: userRows.length,
      active7d,
      pendingReviews: pendingReviewsTotal,
      oldestPendingHours:
        oldestPendingMs > 0 ? Math.round((now - oldestPendingMs) / (60 * 60 * 1000)) : 0,
      pendingPermissionRequests: pendingPermissionRequests.length,
      unactivatedInvites,
      editsToday,
      edits7d,
      edits30d,
      editsTotalAllTime,
      mcpCalls1d,
      mcpCalls7d,
      mcpCalls30d,
      mcpCallsTotal,
      neglectedGames: neglectedGamesCount,
      twoFactorEnabled,
      twoFactorMissingAdmins,
      lockedAccounts,
      mcpConnectedCount,
      mcpKeyUnusedCount,
      mcpNotConnectedCount,
      alertsCount: alerts.length,
    },
    operationsBreakdown: {
      creates30d,
      updates30d,
      deletes30d,
      reviews30d,
      mcp30d: mcpCalls30d,
    },
    dailyActivity,
    contentGrowth,
    entityBreakdown,
    topActions,
    alerts,
    funnel,
    contributors,
    pendingPermissionRequests,
    gameCoverage,
    recentAuditEvents,
    canMutate: actor.role === 'super_admin' || hasPermission(actor, 'manage_users'),
    isSuperAdmin: actor.role === 'super_admin',
  })
}
