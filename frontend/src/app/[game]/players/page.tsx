import Link from 'next/link'
import { getPlayersList } from '@esportstalks/backend'

export const revalidate = 60

export default async function GamePlayersPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game } = await params
  const players = await getPlayersList(game)

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold text-white">Players</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {players.map((p) => (
          <Link
            key={p.id}
            href={`/${game}/players/${p.slug}`}
            className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:border-purple-400/60"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase text-purple-300">
                {p.role}
              </span>
              <span className="text-purple-200/70">
                {p.teamTag ?? 'Free Agent'}
              </span>
            </div>
            <h3 className="mt-2 font-display text-xl font-bold text-white">
              {p.ign}
            </h3>
            <p className="text-xs text-purple-200/70">{p.realName}</p>
            <p className="mt-3 font-mono text-xs text-purple-300">
              {p.totalElims} elims · {p.matchesPlayed} matches
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}
