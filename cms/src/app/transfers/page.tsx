import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getTransfersList } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function CmsTransfersPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const transfers = await getTransfersList()

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#1A1233]">
              Rostermania &amp; Transfers Wire
            </h1>
            <p className="mt-1 text-xs text-[#5C5575]">
              All verified signings, releases, and rumors. Open any player
              profile or organization to execute a new move with proof.
            </p>
          </div>
          <Link
            href="/players"
            className="rounded-lg border border-[#6B2CD9] bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#5A22BD]"
          >
            + Execute Roster Move in Players
          </Link>
        </div>

        <div className="space-y-3">
          {transfers.map((tr) => (
            <div
              key={tr.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5 text-xs transition hover:border-[#6B2CD9]"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="rounded border border-[#6B2CD9] bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                    {tr.gameSlug} · {tr.credibility}
                  </span>
                  <span className="font-display text-sm font-bold text-[#1A1233]">
                    {tr.playerIgn}
                  </span>
                </div>
                <p className="text-[#5C5575]">
                  {tr.fromTeamName ?? 'Free Agent'} →{' '}
                  <span className="font-bold text-[#1A1233]">
                    {tr.toTeamName ?? 'Free Agent'}
                  </span>
                </p>
                <p className="text-[#1A1233]">{tr.summary}</p>
              </div>
              <span className="rounded-md border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[11px] text-[#5C5575]">
                {new Date(tr.announcedAt).toLocaleDateString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
