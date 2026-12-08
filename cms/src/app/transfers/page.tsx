import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getTransfersList } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'

export const dynamic = 'force-dynamic'

export default async function CmsTransfersPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const transfers = await getTransfersList()

  return (
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-white">
              Rostermania &amp; Transfers Wire
            </h1>
            <p className="text-xs text-purple-200/70">
              All verified signings, releases, and rumors. Open any player
              profile or organization to execute a new move with proof.
            </p>
          </div>
          <Link
            href="/players"
            className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-500"
          >
            + Execute Roster Move in Players
          </Link>
        </div>

        <div className="space-y-3">
          {transfers.map((tr) => (
            <div
              key={tr.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-500/20 bg-[#100822] p-4 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-purple-600/30 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                    {tr.gameSlug} · {tr.credibility}
                  </span>
                  <span className="font-bold text-white">{tr.playerIgn}</span>
                </div>
                <p className="mt-1 text-purple-300">
                  {tr.fromTeamName ?? 'Free Agent'} →{' '}
                  <span className="font-bold text-white">
                    {tr.toTeamName ?? 'Free Agent'}
                  </span>
                </p>
                <p className="mt-1 text-purple-100/70">{tr.summary}</p>
              </div>
              <span className="text-purple-300/60">
                {new Date(tr.announcedAt).toLocaleDateString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </CmsShell>
  )
}
