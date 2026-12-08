import { redirect } from 'next/navigation'
import { getTeamsList, getPlayersList } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { TransferEditor } from '@/components/transfer-editor'

export const dynamic = 'force-dynamic'

export default async function CmsRosterPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const [teams, players] = await Promise.all([
    getTeamsList(),
    getPlayersList(),
  ])

  return (
    <>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-[#F4F1FA]">
            Teams, Players &amp; Rostermania
          </h1>
          <p className="text-xs text-[#A79EC2]">
            Execute instant roster transfers and inspect tracked teams &amp;
            player configs.
          </p>
        </div>

        <TransferEditor players={players} teams={teams} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#2A2244] bg-[#130F21] p-5">
            <h2 className="mb-3 text-sm font-bold text-[#F4F1FA]">
              Tracked Teams ({teams.length})
            </h2>
            <div className="divide-y divide-[#DCD6EC] text-xs">
              {teams.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <span className="font-semibold text-[#F4F1FA]">
                    {t.name} [{t.tag}]
                  </span>
                  <span className="text-[#C4B5FD]">
                    {t.gameSlug.toUpperCase()} · {t.powerRating} pts
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#2A2244] bg-[#130F21] p-5">
            <h2 className="mb-3 text-sm font-bold text-[#F4F1FA]">
              Tracked Players ({players.length})
            </h2>
            <div className="divide-y divide-[#DCD6EC] text-xs">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <span className="font-semibold text-[#F4F1FA]">
                    {p.ign}{' '}
                    <span className="text-[#A79EC2]">({p.role})</span>
                  </span>
                  <span className="text-[#C4B5FD]">
                    {p.teamTag ?? 'Free Agent'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
