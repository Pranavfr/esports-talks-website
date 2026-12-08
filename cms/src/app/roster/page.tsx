import { redirect } from 'next/navigation'
import { getTeamsList, getPlayersList } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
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
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-white">
            Teams, Players &amp; Rostermania
          </h1>
          <p className="text-xs text-purple-200/70">
            Execute instant roster transfers and inspect tracked teams &amp;
            player configs.
          </p>
        </div>

        <TransferEditor players={players} teams={teams} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-purple-500/20 bg-[#100822] p-5">
            <h2 className="mb-3 text-sm font-bold text-white">
              Tracked Teams ({teams.length})
            </h2>
            <div className="divide-y divide-purple-500/15 text-xs">
              {teams.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <span className="font-semibold text-white">
                    {t.name} [{t.tag}]
                  </span>
                  <span className="text-purple-300">
                    {t.gameSlug.toUpperCase()} · {t.powerRating} pts
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-purple-500/20 bg-[#100822] p-5">
            <h2 className="mb-3 text-sm font-bold text-white">
              Tracked Players ({players.length})
            </h2>
            <div className="divide-y divide-purple-500/15 text-xs">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <span className="font-semibold text-white">
                    {p.ign}{' '}
                    <span className="text-purple-300/65">({p.role})</span>
                  </span>
                  <span className="text-purple-300">
                    {p.teamTag ?? 'Free Agent'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </CmsShell>
  )
}
