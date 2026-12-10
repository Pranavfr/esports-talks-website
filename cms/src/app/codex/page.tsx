import { redirect } from 'next/navigation'
import {
  canAccessGame,
  hasPermission,
  listCodexOverviewForCms,
} from '@esportstalks/backend'
import { CodexManager } from '@/components/codex-manager'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function CmsCodexPage({
  searchParams,
}: {
  searchParams: Promise<{ gameId?: string; entryId?: string }>
}) {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const canEdit =
    hasPermission(actor, 'manage_codex') ||
    hasPermission(actor, 'manage_games')

  if (!canEdit) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
        Access denied: your role does not allow managing the Game Codex. Ask a Super Admin to enable &quot;Game Codex &amp; Wiki Encyclopedia&quot; in Team &amp; Roles.
      </div>
    )
  }

  const params = await searchParams
  const overview = await listCodexOverviewForCms(params.gameId)

  const accessibleGames = overview.games.filter((g) =>
    canAccessGame(actor, g.id)
  )
  const effectiveGameId =
    overview.selectedGameId &&
    accessibleGames.some((g) => g.id === overview.selectedGameId)
      ? overview.selectedGameId
      : accessibleGames[0]?.id ?? null

  const scopedOverview =
    effectiveGameId && effectiveGameId !== overview.selectedGameId
      ? await listCodexOverviewForCms(effectiveGameId)
      : overview

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
          Content / Game Codex &amp; Wiki
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          Centralized Game Codex
        </h1>
        <p className="mt-1 text-sm text-[#A79EC2]">
          Manage weapons, ammo, attachments, vehicles, throwables, agents, items, maps, and custom schemas across every game in one place.
        </p>
      </div>

      <CodexManager
        initialGames={accessibleGames}
        initialGameId={effectiveGameId}
        initialCategories={scopedOverview.categories}
        initialEntries={scopedOverview.entries}
        initialEntryId={params.entryId ?? null}
        canEdit={canEdit}
        canVerify={hasPermission(actor, 'lock_verified')}
        canArchive={hasPermission(actor, 'archive_entity')}
        canDelete={hasPermission(actor, 'hard_delete')}
      />
    </div>
  )
}
