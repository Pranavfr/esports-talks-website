import { redirect } from 'next/navigation'
import Link from 'next/link'
import { and, asc, desc, eq } from 'drizzle-orm'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import {
  adminUsers,
  games,
  getDb,
  getEffectivePermissions,
  isDatabaseConfigured,
  isGameScopedRole,
  reviewQueue,
  ROLE_DESCRIPTIONS,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { ContributorProfileEditor } from '@/components/contributor-profile-editor'
import { MyPermissionsPanel } from '@/components/my-permissions-panel'
import { TwoFactorPanel } from '@/components/two-factor-panel'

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
    const [[row], gameRows, reqRows] = await Promise.all([
      db
        .select({
          publicName: adminUsers.publicName,
          avatarUrl: adminUsers.avatarUrl,
          bannerUrl: adminUsers.bannerUrl,
          bio: adminUsers.bio,
          pronouns: adminUsers.pronouns,
          customStatus: adminUsers.customStatus,
          socials: adminUsers.socials,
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
    ])
    publicName = row?.publicName ?? null
    avatarUrl = row?.avatarUrl ?? null
    bannerUrl = row?.bannerUrl ?? null
    bio = row?.bio ?? null
    pronouns = row?.pronouns ?? null
    customStatus = row?.customStatus ?? null
    socials = row?.socials ?? {}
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
            {actor.email} · {actor.role.replace(/_/g, ' ')}
          </p>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-[#A79EC2]">
            Upload your photo, add a short bio, and link your socials so fans and orgs recognize your work.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/activity"
            prefetch={false}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3.5 py-2 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            My Activity
          </Link>
          <a
            href={`https://esportstalks.com/contributors/${encodeURIComponent(handle)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B2CD9]/60 bg-[#6B2CD9]/25 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#6B2CD9]/45"
          >
            View Public Page
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <MyPermissionsPanel
        roleLabel={roleMeta.label}
        roleSummary={roleMeta.summary}
        effectivePermissions={effectivePermissions}
        assignedGames={assignedGames}
        allGamesAccess={Boolean(actor.allGamesAccess)}
        isGameScoped={isGameScopedRole(actor.role)}
        requireApproval={Boolean(actor.requireApproval)}
        canPublishDirectly={actor.canPublishDirectly}
        allGames={allGames}
        initialPendingRequests={pendingRequests}
      />

      <TwoFactorPanel />

      <ContributorProfileEditor
        displayName={actor.displayName}
        initialPublicName={publicName}
        initialAvatarUrl={avatarUrl}
        initialBannerUrl={bannerUrl}
        initialBio={bio}
        initialPronouns={pronouns}
        initialCustomStatus={customStatus}
        initialSocials={socials}
      />
    </div>
  )
}
