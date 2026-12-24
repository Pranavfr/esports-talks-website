import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedPlayersList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { EmptyState } from '@/components/ui/EmptyState'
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
            label: 'Total eliminations',
            valA: playerA.totalElims,
            valB: playerB.totalElims,
            displayA: playerA.totalElims.toLocaleString(),
            displayB: playerB.totalElims.toLocaleString(),
          },
          {
            label: 'Matches played',
            valA: playerA.matchesPlayed,
            valB: playerB.matchesPlayed,
            displayA: playerA.matchesPlayed.toLocaleString(),
            displayB: playerB.matchesPlayed.toLocaleString(),
          },
          {
            label: 'Elims per match',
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

      <header>
        <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
          Compare {gameName} Players
        </h1>
        <p className="mt-1.5 text-sm text-white/80">
          Pick two players to compare their career stats side by side.
        </p>
      </header>

      <form
        method="GET"
        action={`/${gameSlug}/compare`}
        className="et-card grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-[1fr_1fr_auto]"
      >
        <div>
          <label htmlFor="player-a" className="block text-xs font-bold text-[#5F5875]">
            Player A
          </label>
          <select
            id="player-a"
            name="a"
            defaultValue={a ?? ''}
            className="mt-1.5 h-11 w-full rounded-xl border border-[#E4DCF4] bg-white px-3 text-sm text-[#1E1633]"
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
          <label htmlFor="player-b" className="block text-xs font-bold text-[#5F5875]">
            Player B
          </label>
          <select
            id="player-b"
            name="b"
            defaultValue={b ?? ''}
            className="mt-1.5 h-11 w-full rounded-xl border border-[#E4DCF4] bg-white px-3 text-sm text-[#1E1633]"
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
            className="h-11 w-full rounded-xl bg-[#5B2FA3] px-6 text-sm font-bold text-white hover:bg-[#3B1D6E]"
          >
            Compare
          </button>
        </div>
      </form>

      {!playerA || !playerB ? (
        <EmptyState
          title="Choose two players to compare"
          description="Select both Player A and Player B above to view their head-to-head stats."
          actionLabel={`Browse ${gameName} players`}
          actionHref={`/${gameSlug}/players`}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[playerA, playerB].map((p) => (
              <Link
                key={p.id}
                href={playerProfileHref(gameSlug, p.slug)}
                className="et-card flex items-center gap-4 p-5 transition hover:border-[#5B2FA3]"
              >
                <Media
                  src={p.photoUrl}
                  alt={p.ign}
                  fallbackText={p.ign}
                  className="h-20 w-20 shrink-0 border border-[#E4DCF4]"
                  rounded="full"
                />
                <div>
                  <h2 className="text-xl font-extrabold text-[#2A1556]">
                    {p.ign}
                  </h2>
                  <p className="text-sm text-[#5F5875]">
                    {p.teamName ?? 'Free Agent'} · {p.role}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <section aria-label="Head to head" className="et-card overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
                <tr>
                  <th className="px-4 py-3 text-left">{playerA.ign}</th>
                  <th className="px-4 py-3 text-center">Stat</th>
                  <th className="px-4 py-3 text-right">{playerB.ign}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DCF4]">
                {rows.map((row) => {
                  const aBetter = row.valA > row.valB
                  const bBetter = row.valB > row.valA
                  return (
                    <tr key={row.label}>
                      <td className="px-4 py-3 text-left tabular-nums">
                        <span className={aBetter ? 'font-extrabold text-[#2A1556]' : 'text-[#5F5875]'}>
                          {row.displayA}
                        </span>
                        {aBetter && (
                          <span className="ml-2 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-bold text-[#166534]">
                            Higher
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-[#5F5875]">
                        {row.label}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {bBetter && (
                          <span className="mr-2 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-bold text-[#166534]">
                            Higher
                          </span>
                        )}
                        <span className={bBetter ? 'font-extrabold text-[#2A1556]' : 'text-[#5F5875]'}>
                          {row.displayB}
                        </span>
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
