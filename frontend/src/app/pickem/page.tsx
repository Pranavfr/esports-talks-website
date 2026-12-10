import type { Metadata } from 'next'
import Link from 'next/link'
import { desc } from 'drizzle-orm'
import { Award, Trophy } from 'lucide-react'
import {
  getDb,
  isDatabaseConfigured,
  pickemContests,
  pickemPicks,
} from '@esportstalks/backend'
import {
  Breadcrumbs,
  Card,
  Chip,
  DataTable,
  EmptyState,
} from '@/components/ui/primitives'
import { formatDate, formatNumber } from '@/lib/format'

export const revalidate = 60

export const metadata: Metadata = {
  title: "Pick'Em Contests",
  description:
    "Predict tournament champions and MVPs on EsportsTalks Pick'Em and climb the leaderboard.",
}

export default async function PickemPage() {
  let contests: Array<{
    id: string
    title: string
    description: string | null
    status: string
    locksAt: Date
  }> = []
  let leaderboard: Array<{
    id: string
    userDisplayName: string
    score: number
  }> = []

  if (isDatabaseConfigured()) {
    const db = getDb()
    const [contestRows, pickRows] = await Promise.all([
      db
        .select()
        .from(pickemContests)
        .orderBy(desc(pickemContests.locksAt))
        .limit(20),
      db
        .select()
        .from(pickemPicks)
        .orderBy(desc(pickemPicks.score))
        .limit(15),
    ])
    contests = contestRows
    leaderboard = pickRows
  }

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: "Pick'Em" }]} />

      <header className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6F135]">
          <Trophy className="h-4 w-4" aria-hidden="true" />
          <span>Predictions</span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
          EsportsTalks Pick&apos;Em
        </h1>
        <p className="text-sm text-[#9AA6BF]">
          Predict tournament champions and MVPs before match locks.
        </p>
      </header>

      {/* Contests */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
          Active &amp; Upcoming Contests
        </h2>
        {contests.length === 0 ? (
          <EmptyState
            title="No Pick'Em contests open right now"
            description="New prediction contests will appear here when major tournaments open."
            actionHref="/news"
            actionLabel="Browse Newsroom"
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {contests.map((c) => (
              <Card key={c.id} className="flex flex-col justify-between gap-4 p-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Chip tone={c.status === 'open' ? 'success' : 'default'}>
                      {c.status}
                    </Chip>
                    <span className="text-xs text-[#9AA6BF]">
                      Locks {formatDate(c.locksAt)}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#E8ECF4]">
                    {c.title}
                  </h3>
                  {c.description && (
                    <p className="text-xs text-[#9AA6BF]">{c.description}</p>
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-[#232B3D] pt-3">
                  <span className="text-xs text-[#9AA6BF]">
                    Predictions open in-app soon
                  </span>
                  <Link
                    href="/contribute"
                    className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[#C6F135] hover:underline"
                  >
                    Join Community →
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Leaderboard */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-[#C6F135]" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
            Leaderboard
          </h2>
        </div>

        {leaderboard.length === 0 ? (
          <EmptyState
            title="Leaderboard is waiting for first picks"
            description="Top predictors will be ranked here once contests are scored."
          />
        ) : (
          <DataTable
            headers={[
              { label: 'Rank' },
              { label: 'Predictor' },
              { label: 'Score', align: 'right' },
            ]}
          >
            {leaderboard.map((entry, idx) => (
              <tr key={entry.id} className="hover:bg-[#1C2333]">
                <td className="px-4 py-3 font-display font-bold tabular-nums text-[#C6F135]">
                  #{idx + 1}
                </td>
                <td className="px-4 py-3 font-semibold text-[#E8ECF4]">
                  {entry.userDisplayName}
                </td>
                <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#E8ECF4]">
                  {formatNumber(entry.score)} pts
                </td>
              </tr>
            ))}
          </DataTable>
        )}
      </section>
    </div>
  )
}
