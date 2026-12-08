import { redirect } from 'next/navigation'
import { listGamesAll, listTournamentTiers } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
import { GamesManager } from '@/components/games-manager'

export const dynamic = 'force-dynamic'

export default async function CmsGamesPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const [games, tiers] = await Promise.all([
    listGamesAll(),
    listTournamentTiers(),
  ])

  return (
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-white">
            Games &amp; Tournament Tiers
          </h1>
          <p className="text-xs text-purple-200/70">
            Standalone games registry (independent of organizations) and
            CMS-managed tournament tiers.
          </p>
        </div>
        <GamesManager initialGames={games} initialTiers={tiers} />
      </div>
    </CmsShell>
  )
}
