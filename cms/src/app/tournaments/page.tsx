import { redirect } from 'next/navigation'
import { getTournamentsList, getTeamsList } from '@esportstalks/backend'
import { getCmsSession } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
import { MatchEntryEditor } from '@/components/match-entry-editor'

export const dynamic = 'force-dynamic'

export default async function CmsTournamentsPage() {
  const session = await getCmsSession()
  if (!session) redirect('/login')

  const [tournaments, teams] = await Promise.all([
    getTournamentsList(),
    getTeamsList('bgmi'),
  ])

  return (
    <CmsShell email={session.email}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-white">
            Tournaments &amp; Rapid Match Entry
          </h1>
          <p className="text-xs text-purple-200/70">
            Enter match placements &amp; kills; placement points, WWCDs, and
            live standings recalculate automatically.
          </p>
        </div>
        <MatchEntryEditor tournaments={tournaments} teams={teams} />
      </div>
    </CmsShell>
  )
}
