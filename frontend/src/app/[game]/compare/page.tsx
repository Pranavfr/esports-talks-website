import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeftRight, GitCompare } from 'lucide-react'
import { cachedPlayersList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { playerProfileHref } from '@/lib/player-profile'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: `Compare ${game.toUpperCase()} Players`,
    description: `Side-by-side head-to-head comparison of ${game.toUpperCase()} players.`,
  }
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

  const rows =
    playerA && playerB
      ? [
          {
            label: 'Total Eliminations',
            valA: playerA.totalElims,
            valB: playerB.totalElims,
            displayA: playerA.totalElims.toLocaleString(),
            displayB: playerB.totalElims.toLocaleString(),
          },
          {
            label: 'Matches Played',
            valA: playerA.matchesPlayed,
            valB: playerB.matchesPlayed,
            displayA: playerA.matchesPlayed.toLocaleString(),
            displayB: playerB.matchesPlayed.toLocaleString(),
          },
          {
            label: 'Elims / Match',
            valA:
              playerA.matchesPlayed > 0
                ? playerA.totalElims / playerA.matchesPlayed
                : 0,
            valB:
              playerB.matchesPlayed > 0
                ? playerB.totalElims / playerB.matchesPlayed
                : 0,
            displayA:
              playerA.matchesPlayed > 0
                ? (playerA.totalElims / playerA.matchesPlayed).toFixed(2)
                : '0.00',
            displayB:
              playerB.matchesPlayed > 0
                ? (playerB.totalElims / playerB.matchesPlayed).toFixed(2)
                : '0.00',
          },
        ]
      : []

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 py-8 sm:px-6">
      <PageBackdrop src="/Purple Esports Arena Showdown.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Compare' },
          ]}
        />
      </div>

      {/* HERO + SELECTORS */}
      <header className="rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
          Head-to-Head Analytics
        </p>
        <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Compare {gameName} Players
        </h1>
        <p className="mt-1.5 text-sm text-white/75">
          Select two pros to compare career eliminations, matches played, and efficiency side by side.
        </p>

        <form
          method="GET"
          action={`/${gameSlug}/compare`}
          className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-[1fr_1fr_auto]"
        >
          <div>
            <label
              htmlFor="player-a"
              className="block font-mono text-[11px] font-bold tracking-wider text-white/65 uppercase"
            >
              Player A
            </label>
            <select
              id="player-a"
              name="a"
              defaultValue={a ?? ''}
              className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#120926]/85 px-3.5 text-sm text-white focus:border-[#8E5CF6] focus:outline-none"
            >
              <option value="">Select Player A…</option>
              {players.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.ign} ({p.teamName ?? 'Free Agent'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="player-b"
              className="block font-mono text-[11px] font-bold tracking-wider text-white/65 uppercase"
            >
              Player B
            </label>
            <select
              id="player-b"
              name="b"
              defaultValue={b ?? ''}
              className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#120926]/85 px-3.5 text-sm text-white focus:border-[#8E5CF6] focus:outline-none"
            >
              <option value="">Select Player B…</option>
              {players.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.ign} ({p.teamName ?? 'Free Agent'})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#5B2FA3] px-6 text-sm font-bold text-white transition hover:bg-[#6E3BC2] md:w-auto"
            >
              <GitCompare className="h-4 w-4" aria-hidden="true" />
              Compare
            </button>
          </div>
        </form>
      </header>

      {!playerA || !playerB ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 p-10 text-center text-white backdrop-blur-xl">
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
            {[playerA, playerB].map((p, idx) => (
              <Link
                key={p.id}
                href={playerProfileHref(gameSlug, p.slug)}
                className="group flex items-center gap-4 rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-[#8E5CF6]/60"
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
                <div className="min-w-0">
                  <span className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                    {idx === 0 ? 'Player A' : 'Player B'}
                  </span>
                  <h2 className="mt-0.5 truncate font-heading text-xl font-extrabold text-white group-hover:text-[#C4A8FF]">
                    {p.ign}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-white/65">
                    {p.teamName ?? 'Free Agent'} · {p.role}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <section
            aria-label="Head to head"
            className="overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/70 text-white backdrop-blur-xl"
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
                {rows.map((row) => {
                  const aBetter = row.valA > row.valB
                  const bBetter = row.valB > row.valA
                  return (
                    <tr key={row.label} className="transition hover:bg-white/[0.03]">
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
