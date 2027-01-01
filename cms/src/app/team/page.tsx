import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  listAdminUsers,
  listGamesAll,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { TeamManager } from '@/components/team-manager'

export const dynamic = 'force-dynamic'

export default async function CmsTeamPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_users')) {
    return (
      <>
        <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm text-[#FCA5A5]">
          Super Admin access required to manage team accounts and RBAC roles.
        </div>
      </>
    )
  }

  const [allMembers, allGames] = await Promise.all([
    listAdminUsers(actor),
    listGamesAll(),
  ])

  const isGameLead = actor.role === 'game_lead' && !actor.allGamesAccess
  const allowedGameSet = new Set(actor.assignedGameIds ?? [])
  const games = isGameLead
    ? allGames.filter((g) => allowedGameSet.has(g.id))
    : allGames
  const members = isGameLead
    ? allMembers.filter(
        (m) =>
          m.id === actor.id ||
          (!m.allGamesAccess &&
            (m.assignedGameIds ?? []).some((gid) => allowedGameSet.has(gid)))
      )
    : allMembers

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
            Audience / Access Control
          </p>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
            Team &amp; Role-Based Access Control (RBAC)
          </h1>
          <p className="mt-1 text-sm text-[#9A96A8]">
            Invite editors &amp; writers, assign roles, and scope Game Editors to
            specific titles.
          </p>
        </div>

        {hasPermission(actor, 'manage_applications') && (
          <Link
            href="/applications"
            className="inline-flex h-11 items-center rounded-lg border border-[#2E2E3D] bg-[#16161F] px-4 text-sm font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
          >
            Contributor Inbox →
          </Link>
        )}
      </div>
      <TeamManager
        initialMembers={members}
        games={games}
        currentActorRole={actor.role}
      />
    </div>
  )
}
