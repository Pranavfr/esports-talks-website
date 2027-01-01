import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  hasPermission,
  listContributorApplications,
  listGamesAll,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { ApplicationsManager } from '@/components/applications-manager'

export const dynamic = 'force-dynamic'

export default async function CmsApplicationsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_applications')) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm text-[#FCA5A5]">
        Access denied: Contributor Inbox permission required to review contributor applications.
      </div>
    )
  }

  const [applications, games] = await Promise.all([
    listContributorApplications(actor),
    listGamesAll(),
  ])

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.FRONTEND_URL ||
    'https://www.esportstalks.com'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
            Audience / Contributor Applications
          </p>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
            Contributor Applications Inbox
          </h1>
          <p className="mt-1 text-sm text-[#9A96A8]">
            Review public applications from{' '}
            <a
              href={`${siteUrl.replace(/\/$/, '')}/contribute`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[#C4B5FD] underline"
            >
              /contribute
            </a>
            , pick exact roles &amp; game scopes, and provision CMS logins in one click.
          </p>
        </div>

        {hasPermission(actor, 'manage_users') && (
          <Link
            href="/team"
            className="inline-flex h-11 items-center rounded-lg border border-[#24242F] bg-[#0F0F15] px-4 text-sm font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
          >
            Team &amp; Roles →
          </Link>
        )}
      </div>

      <ApplicationsManager
        initialApplications={applications}
        games={games}
        currentActorRole={actor.role}
        canProvision={hasPermission(actor, 'manage_users')}
        canDelete={hasPermission(actor, 'hard_delete')}
      />
    </div>
  )
}
