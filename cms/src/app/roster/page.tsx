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
          <h1 className="text-2xl font-black text-[#1A1233]">
            Teams, Players &amp; Rostermania
          </h1>
          <p className="text-xs text-[#5C5575]">
            Execute instant roster transfers and inspect tracked teams &amp;
            player configs.
          </p>
        </div>

        <TransferEditor players={players} teams={teams} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5">
            <h2 className="mb-3 text-sm font-bold text-[#1A1233]">
              Tracked Teams ({teams.length})
            </h2>
            <div className="divide-y divide-[#DCD6EC] text-xs">
              {teams.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <span className="font-semibold text-[#1A1233]">
                    {t.name} [{t.tag}]
                  </span>
                  <span className="text-[#6B2CD9]">
                    {t.gameSlug.toUpperCase()} · {t.powerRating} pts
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5">
            <h2 className="mb-3 text-sm font-bold text-[#1A1233]">
              Tracked Players ({players.length})
            </h2>
            <div className="divide-y divide-[#DCD6EC] text-xs">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <span className="font-semibold text-[#1A1233]">
                    {p.ign}{' '}
                    <span className="text-[#5C5575]">({p.role})</span>
                  </span>
                  <span className="text-[#6B2CD9]">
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
