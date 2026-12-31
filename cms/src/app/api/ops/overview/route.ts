import { NextResponse } from 'next/server'
import { desc } from 'drizzle-orm'
import {
  adminUsers,
  auditLogs,
  cmsAiKeys,
  contributorApplications,
  games,
  getDb,
  hasPermission,
  isDatabaseConfigured,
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
  const ms1d = now - DAY
  const ms7d = now - 7 * DAY
  const ms14d = now - 14 * DAY
  const ms30d = now - 30 * DAY

  const [userRows, keyRows, queueRows, auditRows, appRows, gameRows, teamRows, playerRows, tourneyRows] =
    await Promise.all([
      db.select().from(adminUsers),
      db.select().from(cmsAiKeys),
      db.select().from(reviewQueue).orderBy(desc(reviewQueue.createdAt)).limit(600),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(600),
      db.select().from(contributorApplications),
      db.select({ id: games.id, name: games.name, shortName: games.shortName, slug: games.slug }).from(games),
      db.select({ id: teams.id, gameId: teams.gameId }).from(teams),
      db.select({ id: players.id, gameId: players.gameId }).from(players),
      db.select({ id: tournaments.id, gameId: tournaments.gameId }).from(tournaments),
    ])

  const gameNameById = new Map(gameRows.map((g) => [g.id, g.shortName || g.name]))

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

  // Index review queue stats by submitter email
  const queueStats = new Map<
    string,
    { approved: number; rejected: number; returned: number; pending: number }
  >()
  let pendingReviewsTotal = 0
  let oldestPendingMs = 0
  const pendingPermissionRequests: {
    id: string
    submittedByEmail: string
    submittedByName: string
    currentRole: string
    requestedPermissions: string[]
    requestedGameIds: string[]
    requestedGameNames: string[]
    allGamesRequested: boolean
    reason: string | null
    createdAt: string | null
  }[] = []

  const userByEmail = new Map(userRows.map((u) => [u.email.toLowerCase(), u]))

  for (const q of queueRows) {
    const email = (q.submittedByEmail || '').toLowerCase()
    const st = queueStats.get(email) ?? { approved: 0, rejected: 0, returned: 0, pending: 0 }
    if (q.status === 'approved') st.approved += 1
    else if (q.status === 'rejected') st.rejected += 1
    else if (q.status === 'returned') st.returned += 1
    else if (q.status === 'pending') {
      st.pending += 1
      if (q.entityType === 'permission_request') {
        const p = (q.payload ?? {}) as Record<string, unknown>
        const u = userByEmail.get(email)
        const gIds = Array.isArray(p.requestedGameIds) ? (p.requestedGameIds as string[]) : []
        pendingPermissionRequests.push({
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
        })
      } else {
        pendingReviewsTotal += 1
        const ms = toMs(q.createdAt)
        if (ms > 0 && (oldestPendingMs === 0 || ms < oldestPendingMs)) {
          oldestPendingMs = ms
        }
      }
    }
    queueStats.set(email, st)
  }

  // Index audit edits by actor email + detect mass deletes/archives + edits today
  const editsByEmail = new Map<string, { d1: number; d7: number; d30: number; total: number; deletes10m: number }>()
  let editsToday = 0
  const recentAuditDiffs: {
    id: string
    actorEmail: string
    actorName: string
    action: string
    entityType: string
    entityId: string | null
    createdAt: string | null
    changes: { field: string; before: string; after: string }[]
    canRevert: boolean
  }[] = []

  const ms10m = now - 10 * 60 * 1000
  const editsPerGame14d = new Map<string, number>()

  for (const a of auditRows) {
    const email = (a.actorEmail || '').toLowerCase()
    const ms = toMs(a.createdAt)
    const bucket = editsByEmail.get(email) ?? { d1: 0, d7: 0, d30: 0, total: 0, deletes10m: 0 }
    bucket.total += 1
    if (ms >= ms1d) {
      bucket.d1 += 1
      editsToday += 1
    }
    if (ms >= ms7d) bucket.d7 += 1
    if (ms >= ms30d) bucket.d30 += 1
    if (ms >= ms10m && /delete|archive|remove/i.test(a.action)) {
      bucket.deletes10m += 1
    }
    editsByEmail.set(email, bucket)

    // Track game edit velocity (best-effort from afterData.gameId)
    if (ms >= ms14d && a.afterData && typeof a.afterData === 'object') {
      const gId = (a.afterData as Record<string, unknown>).gameId
      if (typeof gId === 'string' && gId) {
        editsPerGame14d.set(gId, (editsPerGame14d.get(gId) ?? 0) + 1)
      }
    }

    if (recentAuditDiffs.length < 45) {
      const before = (a.beforeData ?? null) as Record<string, unknown> | null
      const after = (a.afterData ?? null) as Record<string, unknown> | null
      const changes: { field: string; before: string; after: string }[] = []
      const keys = new Set([
        ...(before ? Object.keys(before) : []),
        ...(after ? Object.keys(after) : []),
      ])
      for (const key of keys) {
        if (['passwordHash', 'inviteToken', 'updatedAt', 'createdAt'].includes(key)) continue
        const bv = before ? before[key] : undefined
        const av = after ? after[key] : undefined
        const bs = bv === undefined ? '—' : typeof bv === 'object' ? JSON.stringify(bv) : String(bv)
        const as = av === undefined ? '—' : typeof av === 'object' ? JSON.stringify(av) : String(av)
        if (bs !== as && changes.length < 8) {
          changes.push({
            field: key,
            before: bs.length > 80 ? `${bs.slice(0, 77)}…` : bs,
            after: as.length > 80 ? `${as.slice(0, 77)}…` : as,
          })
        }
      }
      const u = userByEmail.get(email)
      recentAuditDiffs.push({
        id: a.id,
        actorEmail: a.actorEmail,
        actorName: u?.publicName || u?.displayName || a.actorEmail,
        action: a.action,
        entityType: a.entityType,
        entityId: a.entityId ?? null,
        createdAt: toIso(a.createdAt),
        changes,
        canRevert:
          Boolean(before) &&
          Boolean(a.entityId) &&
          ['admin_user', 'player', 'org', 'team', 'tournament', 'game'].includes(a.entityType),
      })
    }
  }

  // Build contributor scorecard
  let active7d = 0
  let unactivatedInvites = 0
  let twoFactorEnabled = 0
  let twoFactorMissingAdmins = 0
  let lockedAccounts = 0
  let mcpConnectedCount = 0
  let mcpKeyUnusedCount = 0
  let mcpNotConnectedCount = 0
  const alerts: { id: string; severity: 'critical' | 'warning' | 'info'; title: string; detail: string; email?: string }[] = []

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
      const e = editsByEmail.get(email) ?? { d1: 0, d7: 0, d30: 0, total: 0, deletes10m: 0 }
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

      // Trust score 0-100
      let trustScore = 50
      if (approvalRate !== null) trustScore = Math.round(approvalRate * 0.65 + Math.min(35, e.d30 * 1.5))
      else trustScore = Math.min(100, 45 + Math.min(40, e.d30 * 2) + (u.role === 'super_admin' ? 15 : 0))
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

  // Onboarding Funnel
  const funnel = {
    applied: appRows.length,
    approved: appRows.filter((a) => a.status === 'approved').length,
    accountsCreated: userRows.length,
    passwordSet: userRows.filter((u) => Boolean(u.passwordHash)).length,
    madeFirstEdit: userRows.filter((u) => (editsByEmail.get(u.email.toLowerCase())?.total ?? 0) > 0).length,
    active7d,
  }

  // Game Coverage Heatmap
  const teamsByGame = new Map<string, number>()
  const playersByGame = new Map<string, number>()
  const tourneysByGame = new Map<string, number>()
  for (const t of teamRows) teamsByGame.set(t.gameId, (teamsByGame.get(t.gameId) ?? 0) + 1)
  for (const p of playerRows) playersByGame.set(p.gameId, (playersByGame.get(p.gameId) ?? 0) + 1)
  for (const tr of tourneyRows) tourneysByGame.set(tr.gameId, (tourneysByGame.get(tr.gameId) ?? 0) + 1)

  const gameCoverage = gameRows
    .map((g) => {
      const assignedEditors = userRows.filter(
        (u) => u.isActive && (u.allGamesAccess || (u.assignedGameIds ?? []).includes(g.id))
      ).length
      const edits14d = editsPerGame14d.get(g.id) ?? 0
      const entityTotal =
        (teamsByGame.get(g.id) ?? 0) +
        (playersByGame.get(g.id) ?? 0) +
        (tourneysByGame.get(g.id) ?? 0)
      const health: 'healthy' | 'low' | 'neglected' =
        edits14d >= 5 ? 'healthy' : edits14d >= 1 ? 'low' : 'neglected'
      return {
        id: g.id,
        name: g.name,
        shortName: g.shortName,
        slug: g.slug,
        assignedEditors,
        teams: teamsByGame.get(g.id) ?? 0,
        players: playersByGame.get(g.id) ?? 0,
        tournaments: tourneysByGame.get(g.id) ?? 0,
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
      neglectedGames: neglectedGamesCount,
      twoFactorEnabled,
      twoFactorMissingAdmins,
      lockedAccounts,
      mcpConnectedCount,
      mcpKeyUnusedCount,
      mcpNotConnectedCount,
      alertsCount: alerts.length,
    },
    alerts,
    funnel,
    contributors,
    pendingPermissionRequests,
    gameCoverage,
    recentAuditDiffs,
    canMutate: actor.role === 'super_admin' || hasPermission(actor, 'manage_users'),
    isSuperAdmin: actor.role === 'super_admin',
  })
}
