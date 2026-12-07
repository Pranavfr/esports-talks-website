import { getTeamsList } from '@esportstalks/backend'
import { CompareView } from '@/components/compare-view'

export const revalidate = 60

export default async function GameComparePage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game } = await params
  const teams = await getTeamsList(game)

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">
          Head-to-Head Team Comparison
        </h2>
        <p className="text-xs text-purple-200/70">
          Compare power ratings, prize winnings, and regional benchmarks.
        </p>
      </div>
      <CompareView teams={teams} />
    </div>
  )
}
