import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { HowItWorks } from '@/components/ui/HowItWorks'
import { EmptyState } from '@/components/ui/EmptyState'

export const metadata: Metadata = {
  title: "Pick'Em",
  description: 'Predict tournament winners before the lock time and climb the leaderboard.',
}

export default function PickemPage() {
  // No pickem contests/leaderboard backend API exists yet; render empty state cleanly.
  const contests: {
    id: string
    name: string
    tournamentName: string
    closesAt: string
  }[] = []
  const leaderboard: { rank: number; player: string; points: number }[] = []

  return (
    <div className="relative z-0 min-h-screen">
      {/* Full-page fixed background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-[#0B0814]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/Neon Purple Esports Predictions Arena.png"
          alt=""
          className="h-full w-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0814]/65 via-[#120926]/70 to-[#0B0814]/90" />
      </div>

      <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
        <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
          <Breadcrumbs items={[{ label: "Pick'Em" }]} />
        </div>

        <header className="mb-6">
          <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
            Predictions &amp; Pick&apos;Em
          </h1>
          <p className="mt-1.5 text-sm text-white/80">
            Test your tournament predictions against the community.
          </p>
        </header>

      <HowItWorks title="How Pick'Em works" className="mb-6">
        Pick before the lock time. Correct picks earn points.
      </HowItWorks>

      {contests.length === 0 ? (
        <EmptyState
          title="No active Pick'Em contests right now"
          description="Check back when the next major tournament bracket opens."
          actionLabel="Browse tournaments"
          actionHref="/bgmi/tournaments"
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {contests.map((c) => (
              <div key={c.id} className="et-card p-5">
                <h2 className="font-heading text-lg font-bold text-[#2A1556]">
                  {c.name}
                </h2>
                <p className="mt-1 text-xs text-[#5F5875]">{c.tournamentName}</p>
                <p className="mt-2 text-xs text-[#5F5875]">Closes {c.closesAt}</p>
                <button
                  type="button"
                  disabled
                  className="mt-4 min-h-[44px] w-full rounded-xl bg-[#5B2FA3] px-4 py-2 text-sm font-semibold text-white opacity-70"
                >
                  Make picks
                </button>
              </div>
            ))}
          </div>

          <aside className="et-card p-5">
            <h2 className="mb-3 text-base font-bold text-[#2A1556]">
              Leaderboard
            </h2>
            <table className="w-full text-left text-sm">
              <thead className="text-xs font-bold uppercase text-[#5F5875]">
                <tr>
                  <th className="py-2">#</th>
                  <th className="py-2">Player</th>
                  <th className="py-2 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DCF4]">
                {leaderboard.map((row) => (
                  <tr key={row.rank}>
                    <td className="py-2 font-bold tabular-nums">{row.rank}</td>
                    <td className="py-2 font-semibold">{row.player}</td>
                    <td className="py-2 text-right font-bold tabular-nums text-[#5B2FA3]">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </aside>
        </div>
      )}
      </div>
    </div>
  )
}
