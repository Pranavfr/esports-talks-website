import { redirect } from 'next/navigation'
import { listGamesAll, listTournamentTiers } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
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
    <>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-[#1A1233]">
            Games &amp; Tournament Tiers
          </h1>
          <p className="text-xs text-[#5C5575]">
            Standalone games registry (independent of organizations) and
            CMS-managed tournament tiers.
          </p>
        </div>
        <GamesManager initialGames={games} initialTiers={tiers} />
      </div>
    </>
  )
}
