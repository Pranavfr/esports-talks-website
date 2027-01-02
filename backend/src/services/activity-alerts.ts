import { and, asc, desc, eq, gte, inArray, or, sql } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import { cmsAiKeys } from '../db/schema/cms'
import { games } from '../db/schema/index'
import {
  adminUsers,
  articles,
  auditLogs,
  cmsAlertCampaigns,
  cmsAlertRules,
  cmsNotifications,
  reviewQueue,
} from '../db/schema/editorial'
import {
  canAccessGame,
  hasPermission,
  type AdminActor,
  type AdminRole,
  type CmsPermission,
} from './rbac'
import {
  markNotificationsReadSchema,
  resubmitReviewItemSchema,
  sendCmsAlertSchema,
  updateAlertRuleSchema,
  withdrawReviewItemSchema,
} from './validators'

export interface DefaultAlertRuleSpec {
  ruleKey: string
  title: string
  description: string
  category: string
  isEnabled: boolean
  config: Record<string, unknown>
}

export const DEFAULT_ALERT_RULES: DefaultAlertRuleSpec[] = [
  {
    ruleKey: 'returned_task_alert',
    title: 'Returned / Rejected Task Feedback',
    description:
      'Automatically alert approval-mode users whenever a reviewer returns or rejects their submission so they can revise and resubmit from My Activity.',
    category: 'review_feedback',
    isEnabled: true,
    config: { severity: 'warning' },
  },
  {
    ruleKey: 'approval_approved_alert',
    title: 'Approved Submission Confirmation',
    description:
      'Automatically notify contributors when their queued submission is approved and published live.',
    category: 'review_feedback',
    isEnabled: true,
    config: { severity: 'success' },
  },
  {
    ruleKey: 'new_review_submission_alert',
    title: 'Reviewer Queue Intake Alert',
    description:
      'Notify Managing Editors, Game Reviewers, and Super Admins whenever an approval-mode user submits a new item for review.',
    category: 'review_queue',
    isEnabled: false,
    config: { severity: 'info' },
  },
  {
    ruleKey: 'pending_task_reminder',
    title: 'Pending & Unresolved Task Reminder',
    description:
      'Automatically remind contributors who still have returned tasks needing attention, and remind reviewers when pending submissions wait past the hour threshold.',
    category: 'automation',
    isEnabled: false,
    config: { afterHours: 24, cooldownHours: 24, severity: 'warning' },
  },
  {
    ruleKey: 'approval_mode_welcome',
    title: 'Approval Mode Onboarding Guide',
    description:
      'Send a one-time welcome notification to approval-mode contributors explaining how to track pending & returned tasks in My Activity.',
    category: 'onboarding',
    isEnabled: true,
    config: { severity: 'info' },
  },
  {
    ruleKey: 'mcp_connection_reminder',
    title: 'MCP Connection Reminder (Every 12 Hours)',
    description:
      'Automatically remind active CMS team members every 12 hours until they connect their AI tool to EsportsTalks MCP and send at least one command.',
    category: 'automation',
    isEnabled: true,
    config: { cooldownHours: 12, severity: 'warning' },
  },
]

const sweepCache = new Map<string, number>()
const SWEEP_THROTTLE_MS = 5 * 60 * 1000

function assertSuperAdmin(actor: AdminActor) {
  if (actor.role !== 'super_admin') {
    throw new Error('Permission denied: Super Admin access required.')
  }
}

function toMemberActor(row: typeof adminUsers.$inferSelect): AdminActor {
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    role: row.role as AdminRole,
    assignedGameIds: row.assignedGameIds ?? [],
    allGamesAccess: Boolean(row.allGamesAccess),
    customPermissions: (row.customPermissions ?? []) as CmsPermission[],
    revokedPermissions: (row.revokedPermissions ?? []) as CmsPermission[],
    canPublishDirectly: Boolean(row.canPublishDirectly),
    requireApproval: Boolean(row.requireApproval) || row.role === 'contributor',
  }
}

export function extractSubmissionTitle(
  entityType: string,
  payload: Record<string, unknown> | null | undefined
): string {
  const p = payload ?? {}
  return (
    (typeof p.title === 'string' && p.title.trim()) ||
    (typeof p.ign === 'string' && p.ign.trim()) ||
    (typeof p.name === 'string' && p.name.trim()) ||
    (typeof p.shortName === 'string' && p.shortName.trim()) ||
    (typeof p.summary === 'string' && p.summary.trim()) ||
    entityType.replace(/_/g, ' ')
  )
}

export async function ensureDefaultAlertRules() {
  if (!isDatabaseConfigured()) return
  const db = getDb()
  await db
    .insert(cmsAlertRules)
    .values(
      DEFAULT_ALERT_RULES.map((r) => ({
        ruleKey: r.ruleKey,
        title: r.title,
        description: r.description,
        category: r.category,
        isEnabled: r.isEnabled,
        config: r.config,
      }))
    )
    .onConflictDoNothing()
}

async function getAlertRule(ruleKey: string) {
  if (!isDatabaseConfigured()) {
    const def = DEFAULT_ALERT_RULES.find((r) => r.ruleKey === ruleKey)
    return def ? { ...def, updatedByEmail: null, lastTriggeredAt: null, updatedAt: new Date() } : null
  }
  await ensureDefaultAlertRules()
  const db = getDb()
  const [row] = await db
    .select()
    .from(cmsAlertRules)
    .where(eq(cmsAlertRules.ruleKey, ruleKey))
    .limit(1)
  return row ?? null
}

export async function dispatchReviewQueueLifecycleNotifications(params: {
  event: 'submitted' | 'reviewed'
  reviewItem: {
    id: string
    submittedById: string | null
    submittedByEmail: string
    entityType: string
    entityId: string | null
    action: string
    payload: Record<string, unknown>
    status: string
    reviewedByEmail?: string | null
    reviewNote?: string | null
  }
  actorEmail: string
  gameId?: string | null
}) {
  if (!isDatabaseConfigured()) return
  const db = getDb()
  const { event, reviewItem, actorEmail, gameId } = params
  const label = extractSubmissionTitle(reviewItem.entityType, reviewItem.payload)
  const entityLabel = reviewItem.entityType.replace(/_/g, ' ')

  if (event === 'submitted') {
    const rule = await getAlertRule('new_review_submission_alert')
    if (!rule?.isEnabled) return

    const activeUsers = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.isActive, true))

    const resolvedGameId =
      gameId ||
      (typeof reviewItem.payload?.gameId === 'string'
        ? reviewItem.payload.gameId
        : null) ||
      (typeof reviewItem.payload?.primaryGameId === 'string'
        ? reviewItem.payload.primaryGameId
        : null)

    const reviewers = activeUsers.filter((u) => {
      if (u.email.toLowerCase() === actorEmail.toLowerCase()) return false
      const memberActor = toMemberActor(u)
      if (!hasPermission(memberActor, 'review_queue')) return false
      return resolvedGameId ? canAccessGame(memberActor, resolvedGameId) : true
    })

    if (reviewers.length === 0) return

    await db.insert(cmsNotifications).values(
      reviewers.map((rev) => ({
        recipientUserId: rev.id,
        recipientEmail: rev.email.toLowerCase(),
        senderEmail: actorEmail,
        sourceType: 'automation',
        ruleKey: 'new_review_submission_alert',
        category: 'review_queue',
        severity: 'info',
        title: `New ${entityLabel} submission for review`,
        message: `${actorEmail} submitted "${label}" (${reviewItem.action}) into the Review Queue.`,
        actionUrl: '/reviews',
        actionLabel: 'Review Queue',
        metadata: {
          reviewId: reviewItem.id,
          entityType: reviewItem.entityType,
        },
      }))
    )
    await db
      .update(cmsAlertRules)
      .set({ lastTriggeredAt: new Date() })
      .where(eq(cmsAlertRules.ruleKey, 'new_review_submission_alert'))
    return
  }

  // Reviewed event -> notify submitting user
  const decision = reviewItem.status
  if (decision === 'approved') {
    const rule = await getAlertRule('approval_approved_alert')
    if (!rule?.isEnabled) return
    await db.insert(cmsNotifications).values({
      recipientUserId: reviewItem.submittedById,
      recipientEmail: reviewItem.submittedByEmail.toLowerCase(),
      senderEmail: actorEmail,
      sourceType: 'review_feedback',
      ruleKey: 'approval_approved_alert',
      category: 'approval',
      severity: 'success',
      title: `Submission Approved: ${label}`,
      message: `${actorEmail} approved your ${entityLabel} submission${
        reviewItem.reviewNote ? ` — Note: "${reviewItem.reviewNote}"` : '.'
      }`,
      actionUrl: '/activity?tab=submissions',
      actionLabel: 'View Submissions',
      metadata: {
        reviewId: reviewItem.id,
        entityType: reviewItem.entityType,
        decision,
      },
    })
    await db
      .update(cmsAlertRules)
      .set({ lastTriggeredAt: new Date() })
      .where(eq(cmsAlertRules.ruleKey, 'approval_approved_alert'))
    return
  }

  if (decision === 'returned' || decision === 'rejected') {
    const rule = await getAlertRule('returned_task_alert')
    if (!rule?.isEnabled) return
    const actionWord = decision === 'returned' ? 'returned' : 'declined'
    await db.insert(cmsNotifications).values({
      recipientUserId: reviewItem.submittedById,
      recipientEmail: reviewItem.submittedByEmail.toLowerCase(),
      senderEmail: actorEmail,
      sourceType: 'review_feedback',
      ruleKey: 'returned_task_alert',
      category: 'returned_task',
      severity: 'warning',
      title: `Task Returned — Needs Attention: ${label}`,
      message: `${actorEmail} ${actionWord} your ${entityLabel} submission.${
        reviewItem.reviewNote
          ? ` Feedback: "${reviewItem.reviewNote}"`
          : ' Open My Activity to revise and resubmit it.'
      }`,
      actionUrl: '/activity?tab=returned',
      actionLabel: 'Fix & Resubmit',
      metadata: {
        reviewId: reviewItem.id,
        entityType: reviewItem.entityType,
        decision,
      },
    })
    await db
      .update(cmsAlertRules)
      .set({ lastTriggeredAt: new Date() })
      .where(eq(cmsAlertRules.ruleKey, 'returned_task_alert'))
  }
}

export async function getMyActivityData(actor: AdminActor) {
  if (!isDatabaseConfigured()) {
    return {
      logs: [],
      submissions: [],
      stats: {
        totalActions: 0,
        actionsToday: 0,
        actionsLast7d: 0,
        pendingReviews: 0,
        returnedNeedsAttention: 0,
        approvedReviews: 0,
      },
    }
  }
  const db = getDb()
  const cleanEmail = actor.email.toLowerCase()

  const logWhere = actor.id
    ? or(eq(auditLogs.actorEmail, cleanEmail), eq(auditLogs.actorId, actor.id))
    : eq(auditLogs.actorEmail, cleanEmail)

  const reviewWhere = actor.id
    ? or(
        eq(reviewQueue.submittedByEmail, cleanEmail),
        eq(reviewQueue.submittedById, actor.id)
      )
    : eq(reviewQueue.submittedByEmail, cleanEmail)

  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const sevenDaysAgoDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

  const [logs, submissions, [logCounts], reviewStatusCounts] = await Promise.all([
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
      .where(logWhere)
      .orderBy(desc(auditLogs.createdAt))
      .limit(10),
    db
      .select()
      .from(reviewQueue)
      .where(reviewWhere)
      .orderBy(desc(reviewQueue.createdAt))
      .limit(10),
    db
      .select({
        totalActions: sql<number>`count(*)`,
        actionsToday: sql<number>`sum(case when ${auditLogs.createdAt} >= ${startOfToday.toISOString()} then 1 else 0 end)`,
        actionsLast7d: sql<number>`sum(case when ${auditLogs.createdAt} >= ${sevenDaysAgoDate.toISOString()} then 1 else 0 end)`,
      })
      .from(auditLogs)
      .where(logWhere),
    db
      .select({
        status: reviewQueue.status,
        cnt: sql<number>`count(*)`,
      })
      .from(reviewQueue)
      .where(reviewWhere)
      .groupBy(reviewQueue.status),
  ])

  let pendingReviews = 0
  let returnedNeedsAttention = 0
  let approvedReviews = 0
  for (const row of reviewStatusCounts) {
    const c = Number(row.cnt) || 0
    if (row.status === 'pending') pendingReviews += c
    else if (row.status === 'returned' || row.status === 'rejected') returnedNeedsAttention += c
    else if (row.status === 'approved') approvedReviews += c
  }

  return {
    logs,
    submissions,
    stats: {
      totalActions: Number(logCounts?.totalActions) || 0,
      actionsToday: Number(logCounts?.actionsToday) || 0,
      actionsLast7d: Number(logCounts?.actionsLast7d) || 0,
      pendingReviews,
      returnedNeedsAttention,
      approvedReviews,
    },
  }
}

export async function getMyReviewQueueItemById(actor: AdminActor, id: string) {
  if (!isDatabaseConfigured()) {
    throw new Error('Database is not configured')
  }
  const db = getDb()
  const [item] = await db
    .select()
    .from(reviewQueue)
    .where(eq(reviewQueue.id, id))
    .limit(1)

  if (!item) {
    throw new Error('Review submission not found')
  }

  const isOwner =
    item.submittedByEmail.toLowerCase() === actor.email.toLowerCase() ||
    (actor.id && item.submittedById === actor.id)

  if (!isOwner && actor.role !== 'super_admin') {
    throw new Error('Permission denied: you do not own this review submission.')
  }

  return item
}

export async function resubmitReturnedReviewItem(
  actor: AdminActor,
  rawInput: unknown
) {
  const input = resubmitReviewItemSchema.parse(rawInput)
  const db = getDb()

  const [existing] = await db
    .select()
    .from(reviewQueue)
    .where(eq(reviewQueue.id, input.id))
    .limit(1)

  if (!existing) {
    throw new Error('Submission not found')
  }

  const isOwner =
    existing.submittedByEmail.toLowerCase() === actor.email.toLowerCase() ||
    (actor.id && existing.submittedById === actor.id)

  if (!isOwner && actor.role !== 'super_admin') {
    throw new Error('Permission denied: you can only resubmit your own tasks.')
  }

  if (existing.status !== 'returned' && existing.status !== 'rejected') {
    throw new Error(
      `Only returned or declined submissions can be resubmitted (current status: ${existing.status}).`
    )
  }

  const nextPayload = input.payload
    ? { ...(existing.payload ?? {}), ...input.payload }
    : existing.payload
  const nextSourceUrl =
    input.sourceUrl !== undefined ? input.sourceUrl : existing.sourceUrl

  if (existing.entityType === 'article' && existing.entityId) {
    await db
      .update(articles)
      .set({
        status: 'in_review',
        ...(typeof nextPayload?.title === 'string' && nextPayload.title.trim()
          ? { title: nextPayload.title.trim() }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(articles.id, existing.entityId))
  }

  const [updated] = await db
    .update(reviewQueue)
    .set({
      payload: nextPayload,
      sourceUrl: nextSourceUrl ?? null,
      status: 'pending',
      reviewedByEmail: null,
      reviewedAt: null,
      reviewNote: input.resubmitNote
        ? `[Contributor Note] ${input.resubmitNote}`
        : null,
      createdAt: new Date(),
    })
    .where(eq(reviewQueue.id, existing.id))
    .returning()

  await db.insert(auditLogs).values({
    actorId: actor.id,
    actorEmail: actor.email,
    action: 'resubmit_review_item',
    entityType: 'review_queue',
    entityId: existing.id,
    beforeData: {
      status: existing.status,
      reviewNote: existing.reviewNote,
      sourceUrl: existing.sourceUrl,
      payload: existing.payload,
    },
    afterData: {
      status: updated.status,
      sourceUrl: updated.sourceUrl,
      resubmitNote: input.resubmitNote ?? null,
      payload: updated.payload,
    },
  })

  await dispatchReviewQueueLifecycleNotifications({
    event: 'submitted',
    reviewItem: updated,
    actorEmail: actor.email,
  }).catch(() => {})

  return updated
}

export async function withdrawReturnedReviewItem(
  actor: AdminActor,
  rawInput: unknown
) {
  const input = withdrawReviewItemSchema.parse(rawInput)
  const db = getDb()

  const [existing] = await db
    .select()
    .from(reviewQueue)
    .where(eq(reviewQueue.id, input.id))
    .limit(1)

  if (!existing) throw new Error('Submission not found')

  const isOwner =
    existing.submittedByEmail.toLowerCase() === actor.email.toLowerCase() ||
    (actor.id && existing.submittedById === actor.id)

  if (!isOwner && actor.role !== 'super_admin') {
    throw new Error('Permission denied: you can only withdraw your own tasks.')
  }

  const [updated] = await db
    .update(reviewQueue)
    .set({ status: 'withdrawn' })
    .where(eq(reviewQueue.id, existing.id))
    .returning()

  await db.insert(auditLogs).values({
    actorId: actor.id,
    actorEmail: actor.email,
    action: 'withdraw_review_item',
    entityType: 'review_queue',
    entityId: existing.id,
    beforeData: { status: existing.status },
    afterData: { status: 'withdrawn' },
  })

  return updated
}

export async function runPendingTaskReminderSweep(
  targetActor?: AdminActor,
  options?: { ignoreCooldown?: boolean; senderEmail?: string }
) {
  if (!isDatabaseConfigured()) return { sent: 0 }
  const db = getDb()
  const rule = await getAlertRule('pending_task_reminder')
  if (!options?.ignoreCooldown && !rule?.isEnabled) return { sent: 0 }

  const cfg = (rule?.config ?? {}) as Record<string, unknown>
  const afterHours =
    typeof cfg.afterHours === 'number' && cfg.afterHours >= 1
      ? cfg.afterHours
      : 24
  const cooldownHours =
    typeof cfg.cooldownHours === 'number' && cfg.cooldownHours >= 1
      ? cfg.cooldownHours
      : 24
  const severity =
    cfg.severity === 'info' || cfg.severity === 'critical'
      ? cfg.severity
      : 'warning'

  const thresholdDate = new Date(Date.now() - afterHours * 60 * 60 * 1000)
  const cooldownDate = new Date(Date.now() - cooldownHours * 60 * 60 * 1000)
  const sender = options?.senderEmail ?? 'system-automation'

  const recentlyReminded = new Set<string>()
  if (!options?.ignoreCooldown) {
    const recentReminderRows = await db
      .select({
        recipientEmail: cmsNotifications.recipientEmail,
      })
      .from(cmsNotifications)
      .where(
        and(
          eq(cmsNotifications.ruleKey, 'pending_task_reminder'),
          gte(cmsNotifications.createdAt, cooldownDate)
        )
      )
    for (const r of recentReminderRows) {
      recentlyReminded.add(r.recipientEmail.toLowerCase())
    }
  }

  const toInsert: Array<typeof cmsNotifications.$inferInsert> = []

  // 1. Returned tasks older than threshold for contributors
  const staleReturned = await db
    .select()
    .from(reviewQueue)
    .where(
      and(
        inArray(reviewQueue.status, ['returned', 'rejected']),
        sql`coalesce(${reviewQueue.reviewedAt}, ${reviewQueue.createdAt}) <= ${thresholdDate}`
      )
    )

  const returnedByEmail = new Map<string, number>()
  for (const row of staleReturned) {
    const email = row.submittedByEmail.toLowerCase()
    if (targetActor && email !== targetActor.email.toLowerCase()) continue
    returnedByEmail.set(email, (returnedByEmail.get(email) ?? 0) + 1)
  }

  for (const [email, count] of returnedByEmail.entries()) {
    if (recentlyReminded.has(email)) continue
    recentlyReminded.add(email)
    toInsert.push({
      recipientEmail: email,
      senderEmail: sender,
      sourceType: 'automation',
      ruleKey: 'pending_task_reminder',
      category: 'reminder',
      severity,
      title: `${count} returned task${count > 1 ? 's' : ''} awaiting your revision`,
      message: `You have ${count} returned submission${count > 1 ? 's' : ''} waiting for updates for over ${afterHours}h. Open My Activity to revise and resubmit.`,
      actionUrl: '/activity?tab=returned',
      actionLabel: 'Fix Returned Tasks',
      metadata: { count, afterHours },
    })
  }

  // 2. Stale pending review queue items for reviewers
  const stalePending = await db
    .select()
    .from(reviewQueue)
    .where(
      and(
        eq(reviewQueue.status, 'pending'),
        sql`${reviewQueue.createdAt} <= ${thresholdDate}`
      )
    )

  if (stalePending.length > 0) {
    const activeUsers = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.isActive, true))

    for (const u of activeUsers) {
      const email = u.email.toLowerCase()
      if (targetActor && email !== targetActor.email.toLowerCase()) continue
      if (recentlyReminded.has(email)) continue
      const mActor = toMemberActor(u)
      if (!hasPermission(mActor, 'review_queue')) continue
      recentlyReminded.add(email)
      toInsert.push({
        recipientUserId: u.id,
        recipientEmail: email,
        senderEmail: sender,
        sourceType: 'automation',
        ruleKey: 'pending_task_reminder',
        category: 'reminder',
        severity,
        title: `${stalePending.length} pending review item${stalePending.length > 1 ? 's' : ''} need review`,
        message: `There ${stalePending.length === 1 ? 'is' : 'are'} ${stalePending.length} submission${stalePending.length > 1 ? 's' : ''} waiting in Review Queue for over ${afterHours}h.`,
        actionUrl: '/reviews',
        actionLabel: 'Open Review Queue',
        metadata: { pendingCount: stalePending.length, afterHours },
      })
    }
  }

  if (toInsert.length > 0) {
    await db.insert(cmsNotifications).values(toInsert)
    await db
      .update(cmsAlertRules)
      .set({ lastTriggeredAt: new Date() })
      .where(eq(cmsAlertRules.ruleKey, 'pending_task_reminder'))
  }

  return { sent: toInsert.length }
}

async function maybeTriggerUserAutomations(actor: AdminActor) {
  if (!isDatabaseConfigured()) return
  const key = actor.email.toLowerCase()
  const last = sweepCache.get(key) ?? 0
  if (Date.now() - last < SWEEP_THROTTLE_MS) return
  sweepCache.set(key, Date.now())

  const db = getDb()
  if (actor.requireApproval || actor.role === 'contributor') {
    const welcomeRule = await getAlertRule('approval_mode_welcome')
    if (welcomeRule?.isEnabled) {
      const existingWelcome = await db
        .select({ id: cmsNotifications.id })
        .from(cmsNotifications)
        .where(
          and(
            eq(cmsNotifications.recipientEmail, key),
            eq(cmsNotifications.ruleKey, 'approval_mode_welcome')
          )
        )
        .limit(1)
      if (existingWelcome.length === 0) {
        await db.insert(cmsNotifications).values({
          recipientUserId: actor.id,
          recipientEmail: key,
          senderEmail: 'system-automation',
          sourceType: 'automation',
          ruleKey: 'approval_mode_welcome',
          category: 'onboarding',
          severity: 'info',
          title: 'Approval Mode Active on Your Account',
          message:
            'Your submissions go to the Review Queue. Track approvals or fix returned tasks anytime inside My Activity.',
          actionUrl: '/activity',
          actionLabel: 'Open My Activity',
        })
      }
    }
  }

  await runPendingTaskReminderSweep(actor)
  await runMcpConnectionReminderSweep(actor)
}

export async function runMcpConnectionReminderSweep(
  targetActor?: AdminActor,
  options?: { ignoreCooldown?: boolean; senderEmail?: string }
) {
  if (!isDatabaseConfigured()) return { sent: 0 }
  const db = getDb()
  const rule = await getAlertRule('mcp_connection_reminder')
  if (!options?.ignoreCooldown && !rule?.isEnabled) return { sent: 0 }

  const cfg = (rule?.config ?? {}) as Record<string, unknown>
  const cooldownHours =
    typeof cfg.cooldownHours === 'number' && cfg.cooldownHours >= 1
      ? cfg.cooldownHours
      : 12
  const severity =
    cfg.severity === 'info' || cfg.severity === 'critical'
      ? cfg.severity
      : 'warning'

  const cooldownDate = new Date(Date.now() - cooldownHours * 60 * 60 * 1000)
  const sender = options?.senderEmail ?? 'system-automation'

  const [activeUsers, keyRows] = await Promise.all([
    db.select().from(adminUsers).where(eq(adminUsers.isActive, true)),
    db.select().from(cmsAiKeys),
  ])

  const hasKeyByEmail = new Set<string>()
  const connectedByEmail = new Set<string>()
  for (const k of keyRows) {
    const email = (k.ownerEmail || '').toLowerCase()
    if (!email) continue
    if (Boolean(k.isActive) && !k.revokedAt) hasKeyByEmail.add(email)
    if ((k.usageCount ?? 0) > 0 || Boolean(k.lastUsedAt)) {
      connectedByEmail.add(email)
    }
  }

  const recentlyReminded = new Set<string>()
  if (!options?.ignoreCooldown) {
    const recentRows = await db
      .select({ recipientEmail: cmsNotifications.recipientEmail })
      .from(cmsNotifications)
      .where(
        and(
          eq(cmsNotifications.ruleKey, 'mcp_connection_reminder'),
          gte(cmsNotifications.createdAt, cooldownDate)
        )
      )
    for (const r of recentRows) {
      recentlyReminded.add(r.recipientEmail.toLowerCase())
    }
  }

  const toInsert: Array<typeof cmsNotifications.$inferInsert> = []
  for (const u of activeUsers) {
    const email = u.email.toLowerCase()
    if (targetActor && email !== targetActor.email.toLowerCase()) continue
    if (connectedByEmail.has(email)) continue
    if (recentlyReminded.has(email)) continue

    recentlyReminded.add(email)
    const hasUnusedKey = hasKeyByEmail.has(email)
    toInsert.push({
      recipientUserId: u.id,
      recipientEmail: email,
      senderEmail: sender,
      sourceType: 'automation',
      ruleKey: 'mcp_connection_reminder',
      category: 'reminder',
      severity,
      title: hasUnusedKey
        ? 'Finish Connecting to EsportsTalks MCP'
        : 'Connect Your Account to EsportsTalks MCP',
      message: hasUnusedKey
        ? 'You generated an MCP API key, but have not sent any command yet. Connect it in your AI app and run a command (like "whoami") so Ops Center marks you as connected.'
        : 'Please connect your CMS account to the EsportsTalks MCP connector and run at least one command. Open AI Connect to generate your personal key and copy the setup link.',
      actionUrl: '/ai-connect',
      actionLabel: 'Connect MCP',
      metadata: {
        hasUnusedKey,
        cooldownHours,
      },
    })
  }

  if (toInsert.length > 0) {
    await db.insert(cmsNotifications).values(toInsert)
    await db
      .update(cmsAlertRules)
      .set({ lastTriggeredAt: new Date() })
      .where(eq(cmsAlertRules.ruleKey, 'mcp_connection_reminder'))
  }

  return { sent: toInsert.length }
}

export async function listUserNotifications(actor: AdminActor, limit = 30) {
  if (!isDatabaseConfigured()) {
    return { notifications: [], unreadCount: 0, returnedCount: 0 }
  }
  await maybeTriggerUserAutomations(actor).catch(() => {})

  const db = getDb()
  const cleanEmail = actor.email.toLowerCase()

  const [notifications, unreadRows, returnedRows] = await Promise.all([
    db
      .select()
      .from(cmsNotifications)
      .where(eq(cmsNotifications.recipientEmail, cleanEmail))
      .orderBy(desc(cmsNotifications.createdAt))
      .limit(limit),
    db
      .select({ id: cmsNotifications.id })
      .from(cmsNotifications)
      .where(
        and(
          eq(cmsNotifications.recipientEmail, cleanEmail),
          eq(cmsNotifications.isRead, false)
        )
      ),
    db
      .select({ id: reviewQueue.id })
      .from(reviewQueue)
      .where(
        and(
          eq(reviewQueue.submittedByEmail, cleanEmail),
          inArray(reviewQueue.status, ['returned', 'rejected'])
        )
      ),
  ])

  return {
    notifications,
    unreadCount: unreadRows.length,
    returnedCount: returnedRows.length,
  }
}

export async function markUserNotificationsRead(
  actor: AdminActor,
  rawInput: unknown
) {
  if (!isDatabaseConfigured()) return { ok: true }
  const input = markNotificationsReadSchema.parse(rawInput)
  const db = getDb()
  const cleanEmail = actor.email.toLowerCase()

  if (input.markAll) {
    await db
      .update(cmsNotifications)
      .set({ isRead: true, readAt: new Date() })
      .where(
        and(
          eq(cmsNotifications.recipientEmail, cleanEmail),
          eq(cmsNotifications.isRead, false)
        )
      )
    return { ok: true }
  }

  if (input.ids && input.ids.length > 0) {
    await db
      .update(cmsNotifications)
      .set({ isRead: true, readAt: new Date() })
      .where(
        and(
          eq(cmsNotifications.recipientEmail, cleanEmail),
          inArray(cmsNotifications.id, input.ids)
        )
      )
  }

  return { ok: true }
}

export async function getAlertsAdminDashboard(actor: AdminActor) {
  if (actor.role !== 'super_admin' && !hasPermission(actor, 'send_alerts')) {
    throw new Error('Permission denied: requires send_alerts or super_admin.')
  }
  if (!isDatabaseConfigured()) {
    return { rules: DEFAULT_ALERT_RULES, campaigns: [], recipients: [], games: [] }
  }
  await ensureDefaultAlertRules()
  const db = getDb()

  const [rules, campaigns, notifStats, recipients, gameRows] = await Promise.all([
    db.select().from(cmsAlertRules),
    db
      .select()
      .from(cmsAlertCampaigns)
      .orderBy(desc(cmsAlertCampaigns.createdAt))
      .limit(60),
    db
      .select({
        campaignId: cmsNotifications.campaignId,
        isRead: cmsNotifications.isRead,
      })
      .from(cmsNotifications),
    db
      .select({
        id: adminUsers.id,
        email: adminUsers.email,
        displayName: adminUsers.displayName,
        role: adminUsers.role,
        requireApproval: adminUsers.requireApproval,
        canPublishDirectly: adminUsers.canPublishDirectly,
        assignedGameIds: adminUsers.assignedGameIds,
        allGamesAccess: adminUsers.allGamesAccess,
        isActive: adminUsers.isActive,
      })
      .from(adminUsers)
      .where(eq(adminUsers.isActive, true)),
    db
      .select({ id: games.id, name: games.name, shortName: games.shortName })
      .from(games)
      .orderBy(asc(games.name)),
  ])

  const readByCampaign = new Map<string, { total: number; read: number }>()
  for (const row of notifStats) {
    if (!row.campaignId) continue
    const cur = readByCampaign.get(row.campaignId) ?? { total: 0, read: 0 }
    cur.total += 1
    if (row.isRead) cur.read += 1
    readByCampaign.set(row.campaignId, cur)
  }

  const ruleOrder = new Map(DEFAULT_ALERT_RULES.map((r, idx) => [r.ruleKey, idx]))
  const sortedRules = [...rules].sort(
    (a, b) => (ruleOrder.get(a.ruleKey) ?? 99) - (ruleOrder.get(b.ruleKey) ?? 99)
  )

  return {
    rules: sortedRules,
    campaigns: campaigns.map((c) => ({
      ...c,
      deliveredCount: readByCampaign.get(c.id)?.total ?? c.recipientCount,
      readCount: readByCampaign.get(c.id)?.read ?? 0,
    })),
    recipients,
    games: gameRows,
  }
}

export async function sendCmsAlertCampaign(actor: AdminActor, rawInput: unknown) {
  assertSuperAdmin(actor)
  const input = sendCmsAlertSchema.parse(rawInput)
  const db = getDb()

  const activeUsers = await db
    .select({
      id: adminUsers.id,
      email: adminUsers.email,
      displayName: adminUsers.displayName,
      role: adminUsers.role,
      requireApproval: adminUsers.requireApproval,
      canPublishDirectly: adminUsers.canPublishDirectly,
      assignedGameIds: adminUsers.assignedGameIds,
      allGamesAccess: adminUsers.allGamesAccess,
    })
    .from(adminUsers)
    .where(eq(adminUsers.isActive, true))

  let targets = activeUsers
  if (input.audienceType === 'users') {
    const emailSet = new Set(input.targetEmails.map((e) => e.toLowerCase()))
    if (emailSet.size === 0) {
      throw new Error('Select at least one recipient user.')
    }
    targets = activeUsers.filter((u) => emailSet.has(u.email.toLowerCase()))
    if (targets.length === 0) {
      throw new Error('No active users matched the selected emails.')
    }
  } else if (input.audienceType === 'role') {
    if (!input.targetRole) {
      throw new Error('Select a target role group.')
    }
    targets = activeUsers.filter((u) => u.role === input.targetRole)
    if (targets.length === 0) {
      throw new Error(`No active users currently hold role "${input.targetRole}".`)
    }
  } else if (input.audienceType === 'roles') {
    const roleSet = new Set(input.targetRoles.map((r) => r.trim()).filter(Boolean))
    if (roleSet.size === 0) {
      throw new Error('Select at least one target role.')
    }
    targets = activeUsers.filter((u) => roleSet.has(u.role))
    if (targets.length === 0) {
      throw new Error('No active users matched the selected roles.')
    }
  } else if (input.audienceType === 'approval_mode') {
    targets = activeUsers.filter((u) => Boolean(u.requireApproval) || u.role === 'contributor')
    if (targets.length === 0) {
      throw new Error('No active approval-mode users found.')
    }
  } else if (input.audienceType === 'direct_publish') {
    targets = activeUsers.filter((u) => Boolean(u.canPublishDirectly) && u.role !== 'contributor')
    if (targets.length === 0) {
      throw new Error('No active direct-publish users found.')
    }
  } else if (input.audienceType === 'game') {
    const gid = input.targetGameId?.trim()
    if (!gid) {
      throw new Error('Select a target game.')
    }
    targets = activeUsers.filter(
      (u) => Boolean(u.allGamesAccess) || (u.assignedGameIds ?? []).includes(gid)
    )
    if (targets.length === 0) {
      throw new Error('No active users are assigned to that game.')
    }
  }

  // Apply exclusions and optional self-exclusion
  const excludedSet = new Set((input.excludeEmails ?? []).map((e) => e.toLowerCase()))
  if (!input.includeSelf) {
    excludedSet.add(actor.email.toLowerCase())
  }
  if (excludedSet.size > 0) {
    targets = targets.filter((u) => !excludedSet.has(u.email.toLowerCase()))
    if (targets.length === 0) {
      throw new Error('All matching recipients were excluded. Adjust your filters and try again.')
    }
  }

  const [campaign] = await db
    .insert(cmsAlertCampaigns)
    .values({
      senderEmail: actor.email,
      audienceType: input.audienceType,
      targetEmails:
        input.audienceType === 'users'
          ? targets.map((t) => t.email.toLowerCase())
          : [],
      targetRole:
        input.audienceType === 'role'
          ? input.targetRole ?? null
          : input.audienceType === 'roles'
            ? input.targetRoles.join(', ')
            : input.audienceType === 'game'
              ? input.targetGameId ?? null
              : null,
      category: input.category,
      severity: input.severity,
      title: input.title,
      message: input.message,
      actionUrl: input.actionUrl?.trim() || null,
      actionLabel: input.actionLabel?.trim() || null,
      recipientCount: targets.length,
    })
    .returning()

  if (targets.length > 0) {
    await db.insert(cmsNotifications).values(
      targets.map((t) => ({
        campaignId: campaign.id,
        recipientUserId: t.id,
        recipientEmail: t.email.toLowerCase(),
        senderEmail: actor.email,
        sourceType: 'admin_alert',
        category: input.category,
        severity: input.severity,
        title: input.title,
        message: input.message,
        actionUrl: input.actionUrl?.trim() || null,
        actionLabel: input.actionLabel?.trim() || null,
        metadata: {
          audienceType: input.audienceType,
          targetRole: input.targetRole ?? null,
        },
      }))
    )
  }

  await db.insert(auditLogs).values({
    actorId: actor.id,
    actorEmail: actor.email,
    action: 'send_cms_alert',
    entityType: 'cms_alert_campaign',
    entityId: campaign.id,
    afterData: {
      audienceType: input.audienceType,
      recipientCount: targets.length,
      category: input.category,
      severity: input.severity,
      title: input.title,
    },
  })

  return campaign
}

export async function updateCmsAlertRule(actor: AdminActor, rawInput: unknown) {
  assertSuperAdmin(actor)
  const input = updateAlertRuleSchema.parse(rawInput)
  await ensureDefaultAlertRules()
  const db = getDb()

  const [existing] = await db
    .select()
    .from(cmsAlertRules)
    .where(eq(cmsAlertRules.ruleKey, input.ruleKey))
    .limit(1)

  if (!existing) {
    throw new Error(`Alert rule "${input.ruleKey}" not found`)
  }

  const [updated] = await db
    .update(cmsAlertRules)
    .set({
      isEnabled: input.isEnabled,
      ...(input.config ? { config: { ...(existing.config ?? {}), ...input.config } } : {}),
      updatedByEmail: actor.email,
      updatedAt: new Date(),
    })
    .where(eq(cmsAlertRules.ruleKey, input.ruleKey))
    .returning()

  await db.insert(auditLogs).values({
    actorId: actor.id,
    actorEmail: actor.email,
    action: 'update_alert_rule',
    entityType: 'cms_alert_rule',
    entityId: input.ruleKey,
    beforeData: { isEnabled: existing.isEnabled, config: existing.config },
    afterData: { isEnabled: updated.isEnabled, config: updated.config },
  })

  return updated
}

export async function triggerAlertRuleNow(actor: AdminActor, ruleKey: string) {
  assertSuperAdmin(actor)
  if (ruleKey === 'mcp_connection_reminder') {
    const db = getDb()
    await db
      .update(cmsAlertRules)
      .set({ isEnabled: true, updatedByEmail: actor.email, updatedAt: new Date() })
      .where(eq(cmsAlertRules.ruleKey, 'mcp_connection_reminder'))

    const res = await runMcpConnectionReminderSweep(undefined, {
      ignoreCooldown: true,
      senderEmail: actor.email,
    })
    return { ok: true, sent: res.sent }
  }
  if (ruleKey !== 'pending_task_reminder') {
    throw new Error(
      'This event-driven rule fires automatically whenever matching CMS events occur.'
    )
  }
  const db = getDb()
  await db
    .update(cmsAlertRules)
    .set({ isEnabled: true, updatedByEmail: actor.email, updatedAt: new Date() })
    .where(eq(cmsAlertRules.ruleKey, 'pending_task_reminder'))

  const res = await runPendingTaskReminderSweep(undefined, {
    ignoreCooldown: true,
    senderEmail: actor.email,
  })
  return { ok: true, sent: res.sent }
}

export async function deleteCmsAlertCampaign(actor: AdminActor, id: string) {
  assertSuperAdmin(actor)
  const db = getDb()
  const [deleted] = await db
    .delete(cmsAlertCampaigns)
    .where(eq(cmsAlertCampaigns.id, id))
    .returning()
  if (!deleted) throw new Error('Alert campaign not found')

  await db.insert(auditLogs).values({
    actorId: actor.id,
    actorEmail: actor.email,
    action: 'delete_cms_alert',
    entityType: 'cms_alert_campaign',
    entityId: id,
    beforeData: { title: deleted.title, audienceType: deleted.audienceType },
  })
  return { ok: true, deleted }
}
