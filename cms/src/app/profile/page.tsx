import { redirect } from 'next/navigation'
import { and, asc, desc, eq } from 'drizzle-orm'
import {
  adminUsers,
  cmsNotifications,
  games,
  getDb,
  getEffectivePermissions,
  isDatabaseConfigured,
  isGameScopedRole,
  reviewQueue,
  ROLE_DESCRIPTIONS,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { ProfileWorkspace } from '@/components/profile-workspace'

export const dynamic = 'force-dynamic'

export default async function CmsMyProfilePage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  let publicName: string | null = null
  let avatarUrl: string | null = null
  let bannerUrl: string | null = null
  let bio: string | null = null
  let pronouns: string | null = null
  let customStatus: string | null = null
  let socials: Record<string, string> = {}
  let totpEnabled = false
  let unreadCount = 0
  let allGames: { id: string; name: string; shortName: string }[] = []
  let pendingRequests: {
    id: string
    createdAt: string
    requestedPermissions: string[]
    requestedGameIds: string[]
    allGamesRequested: boolean
    reason: string | null
  }[] = []

  if (isDatabaseConfigured()) {
    const db = getDb()
    const [[row], gameRows, reqRows, unreadRows] = await Promise.all([
      db
        .select({
          publicName: adminUsers.publicName,
          avatarUrl: adminUsers.avatarUrl,
          bannerUrl: adminUsers.bannerUrl,
          bio: adminUsers.bio,
          pronouns: adminUsers.pronouns,
          customStatus: adminUsers.customStatus,
          socials: adminUsers.socials,
          totpEnabled: adminUsers.totpEnabled,
        })
        .from(adminUsers)
        .where(eq(adminUsers.email, actor.email.toLowerCase()))
        .limit(1),
      db
        .select({ id: games.id, name: games.name, shortName: games.shortName })
        .from(games)
        .orderBy(asc(games.name)),
      db
        .select({
          id: reviewQueue.id,
          createdAt: reviewQueue.createdAt,
          payload: reviewQueue.payload,
        })
        .from(reviewQueue)
        .where(
          and(
            eq(reviewQueue.submittedByEmail, actor.email.toLowerCase()),
            eq(reviewQueue.entityType, 'permission_request'),
            eq(reviewQueue.status, 'pending')
          )
        )
        .orderBy(desc(reviewQueue.createdAt)),
      db
        .select({ id: cmsNotifications.id })
        .from(cmsNotifications)
        .where(
          and(
            eq(cmsNotifications.recipientEmail, actor.email.toLowerCase()),
            eq(cmsNotifications.isRead, false)
          )
        ),
    ])
    publicName = row?.publicName ?? null
    avatarUrl = row?.avatarUrl ?? null
    bannerUrl = row?.bannerUrl ?? null
    bio = row?.bio ?? null
    pronouns = row?.pronouns ?? null
    customStatus = row?.customStatus ?? null
    socials = row?.socials ?? {}
    totpEnabled = Boolean(row?.totpEnabled)
    unreadCount = unreadRows.length
    allGames = gameRows
    pendingRequests = reqRows.map((r) => {
      const p = (r.payload ?? {}) as Record<string, unknown>
      return {
        id: r.id,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
        requestedPermissions: Array.isArray(p.requestedPermissions)
          ? (p.requestedPermissions as string[])
          : [],
        requestedGameIds: Array.isArray(p.requestedGameIds)
          ? (p.requestedGameIds as string[])
          : [],
        allGamesRequested: Boolean(p.allGamesRequested),
        reason: typeof p.reason === 'string' ? p.reason : null,
      }
    })
  }

  const effectivePermissions = getEffectivePermissions(actor)
  const roleMeta = ROLE_DESCRIPTIONS[actor.role] ?? {
    label: actor.role.replace(/_/g, ' '),
    summary: '',
  }
  const assignedGames = allGames.filter((g) => actor.assignedGameIds.includes(g.id))

  const handle = actor.displayName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  const mustSetup2fa = actor.role === 'super_admin' && !totpEnabled

  return (
    <ProfileWorkspace
      actor={{
        email: actor.email,
        displayName: actor.displayName,
        role: actor.role,
        allGamesAccess: Boolean(actor.allGamesAccess),
        requireApproval: Boolean(actor.requireApproval),
        canPublishDirectly: actor.canPublishDirectly,
      }}
      handle={handle}
      roleLabel={roleMeta.label}
      roleSummary={roleMeta.summary}
      effectivePermissions={effectivePermissions}
      assignedGames={assignedGames}
      allGames={allGames}
      initialPendingRequests={pendingRequests}
      publicName={publicName}
      avatarUrl={avatarUrl}
      bannerUrl={bannerUrl}
      bio={bio}
      pronouns={pronouns}
      customStatus={customStatus}
      socials={socials}
      initialUnreadCount={unreadCount}
      totpEnabled={totpEnabled}
      isGameScoped={isGameScopedRole(actor.role)}
      mustSetup2fa={mustSetup2fa}
    />
  )
}
