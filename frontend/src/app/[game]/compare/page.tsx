import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { ArrowLeft, ArrowLeftRight, Trophy } from 'lucide-react'
import {
  cachedPlayerProfile,
  cachedPlayersList,
  cachedShellData,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { PlayerCompareForm } from '@/components/compare/PlayerCompareForm'
import { Media } from '@/components/ui/Media'
import { playerProfileHref } from '@/lib/player-profile'
import { buildGameComparison } from '@/lib/compare-metrics'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  const shell = await cachedShellData()
  const gameObj = shell.games.find((g) => g.slug === game)
  return buildPageMetadata({
    title: `Compare ${game.toUpperCase()} Players`,
    description: `Side-by-side head-to-head comparison of ${game.toUpperCase()} players.`,
    path: `/${game}/compare`,
      image: gameObj?.bannerUrl || gameObj?.logoUrl,
  })
}

export default async function GameComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ a?: string; b?: string }>
}) {
  const { game: gameSlug } = await params
  const { a, b } = await searchParams
  const [players, shell] = await Promise.all([
    cachedPlayersList(gameSlug),
    cachedShellData(),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()

  const playerA = a ? players.find((p) => p.slug === a) : undefined
  const playerB = b ? players.find((p) => p.slug === b) : undefined

  const [profileA, profileB] =
    playerA && playerB
      ? await Promise.all([
          cachedPlayerProfile(gameSlug, playerA.slug),
          cachedPlayerProfile(gameSlug, playerB.slug),
        ])
      : [null, null]

  const comparison =
    playerA && playerB
      ? buildGameComparison(
          gameSlug,
          profileA ?? { ...playerA, tournamentStats: [] },
          profileB ?? { ...playerB, tournamentStats: [] }
        )
      : null

  return (
    <div className="relative z-0 mx-auto max-w-[1600px] space-y-6 px-4 py-8 sm:px-6">
      <PageBackdrop src="/Purple Esports Arena Showdown.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: 'Compare Pros', href: '/compare' },
            { label: gameName },
          ]}
        />
      </div>

      {/* HERO + SEARCHABLE SELECTORS */}
      <header className="relative z-20 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-2xl sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Head-to-Head Analytics
            </p>
            <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Compare {gameName} Players
            </h1>
            <p className="mt-1.5 text-sm text-white/75">
              {comparison?.subtitle ??
                `Search and select two ${gameName} pros to compare them side by side.`}
            </p>
          </div>
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.06] px-3.5 py-2 text-xs font-bold text-white/85 transition hover:border-[#C4B5FD]/30 hover:bg-[#15151A] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Games
          </Link>
        </div>

        <PlayerCompareForm
          gameSlug={gameSlug}
          initialA={a ?? ''}
          initialB={b ?? ''}
          players={players.map((p) => ({
            id: p.id,
            slug: p.slug,
            ign: p.ign,
            realName: p.realName,
            teamName: p.teamName,
            role: p.role,
            photoUrl: p.photoUrl,
          }))}
        />
      </header>

      {!playerA || !playerB || !comparison ? (
        <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#111115] p-10 text-center text-white">
          <ArrowLeftRight className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-white">
            Choose two players to compare
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Select both Player A and Player B above to view their head-to-head stats.
          </p>
          <Link
            href={`/${gameSlug}/players`}
            className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Browse {gameName} players
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[playerA, playerB].map((p, idx) => {
              const isOverallLeader =
                (idx === 0 && comparison.overallWinner === 'a') ||
                (idx === 1 && comparison.overallWinner === 'b')
              return (
                <Link
                  key={p.id}
                  href={playerProfileHref(gameSlug, p.slug)}
                  className={`group flex items-center gap-4 rounded-2xl border p-5 text-white transition hover:-translate-y-0.5 ${
                    isOverallLeader
                      ? 'border-emerald-400/45 bg-emerald-500/[0.08] hover:border-emerald-300/70'
                      : 'border-white/[0.08] bg-[#111115] hover:border-[#C4B5FD]/30'
                  }`}
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#120926]">
                    <Media
                      src={p.photoUrl}
                      alt={p.ign}
                      fallbackText={p.ign}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover object-top"
                      rounded="none"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                        {idx === 0 ? 'Player A' : 'Player B'}
                      </span>
                      {isOverallLeader && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 uppercase">
                          <Trophy className="h-2.5 w-2.5" aria-hidden="true" />
                          Edge
                        </span>
                      )}
                    </div>
                    <h2 className="mt-0.5 truncate font-heading text-xl font-extrabold text-white group-hover:text-[#C4A8FF]">
                      {p.ign}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-white/65">
                      {p.teamName ?? 'Free Agent'} · {p.role}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>

          <section
            aria-label="Head to head"
            className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white"
          >
            <table className="w-full border-collapse text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/65 uppercase">
                <tr>
                  <th className="px-4 py-3.5 text-left sm:px-6">{playerA.ign}</th>
                  <th className="px-3 py-3.5 text-center">Metric</th>
                  <th className="px-4 py-3.5 text-right sm:px-6">{playerB.ign}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {comparison.rows.map((row) => {
                  const aBetter = row.winner === 'a'
                  const bBetter = row.winner === 'b'
                  return (
                    <tr key={row.key} className="transition hover:bg-white/[0.03]">
                      <td className="px-4 py-4 text-left tabular-nums sm:px-6">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={
                              aBetter
                                ? 'font-heading text-base font-extrabold text-emerald-300'
                                : 'text-white/75'
                            }
                          >
                            {row.displayA}
                          </span>
                          {aBetter && (
                            <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 uppercase">
                              Lead
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-4 text-center font-mono text-xs font-semibold text-white/60">
                        {row.label}
                      </td>
                      <td className="px-4 py-4 text-right tabular-nums sm:px-6">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {bBetter && (
                            <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 uppercase">
                              Lead
                            </span>
                          )}
                          <span
                            className={
                              bBetter
                                ? 'font-heading text-base font-extrabold text-emerald-300'
                                : 'text-white/75'
                            }
                          >
                            {row.displayB}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  )
}
