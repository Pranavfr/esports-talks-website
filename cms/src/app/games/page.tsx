import { redirect } from 'next/navigation'
import { listGamesAll, listTournamentTiers, hasPermission } from '@esportstalks/backend'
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
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
          Site / Games &amp; Tiers
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          Games &amp; Tournament Tiers
        </h1>
        <p className="mt-1 text-sm text-[#A79EC2]">
          Manage the standalone games registry, player role schemas, map pools,
          and tournament tiers.
        </p>
      </div>

      <GamesManager
        initialGames={games}
        initialTiers={tiers}
        canManageGames={hasPermission(actor, 'manage_games')}
        canManageTiers={hasPermission(actor, 'manage_tiers')}
        canVerify={hasPermission(actor, 'lock_verified')}
        canDelete={hasPermission(actor, 'hard_delete')}
      />
    </div>
  )
}
