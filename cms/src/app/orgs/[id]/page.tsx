import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import {
  getOrgById,
  listGamesAll,
  listPlayersBrief,
  listCreatorsAll,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { OrgDetailManager } from '@/components/org-detail-manager'

export const dynamic = 'force-dynamic'

export default async function CmsOrgDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_orgs') && !hasPermission(actor, 'manage_teams')) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm text-[#FCA5A5]">
        Access denied: your role does not have organization or roster permissions.
      </div>
    )
  }

  const { id } = await params
  const [org, games, allPlayers, allCreators] = await Promise.all([
    getOrgById(id),
    listGamesAll(),
    listPlayersBrief(),
    listCreatorsAll(),
  ])
  if (!org) notFound()

  if (id !== org.slug) {
    redirect(`/orgs/${org.slug}`)
  }

  const publicSiteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.FRONTEND_URL ||
    'https://www.esportstalks.com'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
            Organizations / {org.shortCode} ·{' '}
            <span className="font-mono lowercase text-[#C4B5FD]">
              /orgs/{org.slug}
            </span>
          </p>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
            {org.name} [{org.shortCode}]
          </h1>
          <p className="mt-1 text-sm text-[#9A96A8]">
            Manage game rosters and add/sign or remove players
            directly under this organization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={`${publicSiteUrl.replace(/\/$/, '')}/orgs/${org.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center rounded-lg border border-[#2E2E3D] bg-[#16161F] px-4 text-sm font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
          >
            View Public Page ↗
          </a>
          <Link
            href="/orgs"
            className="inline-flex h-11 items-center rounded-lg border border-[#24242F] bg-[#0F0F15] px-4 text-sm font-semibold text-[#F4F1FA] transition hover:bg-[#2A2146]"
          >
            ← All Organizations
          </Link>
        </div>
      </div>

      <OrgDetailManager
        org={org}
        games={games}
        allPlayers={allPlayers}
        allCreators={allCreators}
        canDelete={hasPermission(actor, 'hard_delete') || hasPermission(actor, 'archive_entity')}
      />
    </div>
  )
}
