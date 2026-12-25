import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, Lock, Sparkles, Trophy } from 'lucide-react'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'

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
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Neon Purple Esports Predictions Arena.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: "Pick'Em" }]} />
      </div>

      {/* HERO HEADER */}
      <header className="mb-6 rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Community Predictions
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Predictions &amp; Pick&apos;Em
          </h1>
          <p className="mt-1.5 text-sm text-white/75 sm:text-base">
            Lock in your tournament bracket and matchday winners before kickoff to climb the seasonal leaderboard.
          </p>
        </div>

        {/* 3-Step How It Works */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              <p className="font-heading text-sm font-bold text-white">
                1. Pick Winners
              </p>
            </div>
            <p className="mt-1 text-xs text-white/65">
              Select podium finishes and match winners across featured events.
            </p>
          </div>

          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <p className="font-heading text-sm font-bold text-white">
                2. Beat the Lock
              </p>
            </div>
            <p className="mt-1 text-xs text-white/65">
              Submit or update your predictions before the matchday timer locks.
            </p>
          </div>

          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              <p className="font-heading text-sm font-bold text-white">
                3. Earn Points
              </p>
            </div>
            <p className="mt-1 text-xs text-white/65">
              Accurate calls score points and boost your season Pick&apos;Em rank.
            </p>
          </div>
        </div>
      </header>

      {contests.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 p-8 text-center text-white backdrop-blur-xl sm:p-10">
          <Trophy className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-white">
            No active Pick&apos;Em contests right now
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Check back when the next major tournament bracket opens for community predictions.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/bgmi/tournaments"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
            >
              Browse tournaments
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/bgmi/rankings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-5 py-2.5 text-xs font-bold text-white transition hover:border-[#8E5CF6]"
            >
              View Power Rankings
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {contests.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-white/15 bg-[#0B0814]/70 p-5 text-white backdrop-blur-xl"
              >
                <h2 className="font-heading text-lg font-bold text-white">
                  {c.name}
                </h2>
                <p className="mt-1 text-xs text-white/65">{c.tournamentName}</p>
                <p className="mt-2 font-mono text-xs text-[#C4A8FF]">
                  Closes {c.closesAt}
                </p>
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

          <aside className="rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white backdrop-blur-xl">
            <h2 className="mb-3 font-heading text-base font-bold text-white">
              Leaderboard
            </h2>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 font-mono text-xs font-bold text-white/60 uppercase">
                <tr>
                  <th className="py-2">#</th>
                  <th className="py-2">Player</th>
                  <th className="py-2 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {leaderboard.map((row) => (
                  <tr key={row.rank}>
                    <td className="py-2.5 font-bold tabular-nums">{row.rank}</td>
                    <td className="py-2.5 font-semibold">{row.player}</td>
                    <td className="py-2.5 text-right font-bold tabular-nums text-[#C4A8FF]">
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
  )
}
