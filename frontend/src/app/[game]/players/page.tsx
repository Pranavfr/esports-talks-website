import Link from 'next/link'
import { Crosshair, UserCheck } from 'lucide-react'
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-black text-white">
            <UserCheck className="h-5 w-5 text-purple-400" />
            {game.toUpperCase()} Players ({players.length})
          </h2>
          <p className="text-xs text-purple-200/70">
            Active roster players and verified career stats.
          </p>
        </div>
        <Link
          href="/players"
          className="rounded-xl border border-purple-500/25 bg-[#0D061B] px-3.5 py-2 text-xs font-bold text-purple-200 hover:border-purple-400 hover:text-white"
        >
          All Games Players →
        </Link>
      </div>

      {players.length === 0 ? (
        <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-8 text-center text-sm text-purple-200/70">
          No players registered for {game.toUpperCase()} yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {players.map((p) => (
            <Link
              key={p.id}
              href={`/${game}/players/${p.slug}`}
              className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:-translate-y-0.5 hover:border-purple-400/60 hover:bg-[#120826]"
            >
              <div className="flex items-start gap-3.5">
                {p.photoUrl ? (
                  <img
                    src={p.photoUrl}
                    alt={p.ign}
                    className="h-13 w-13 shrink-0 rounded-xl border border-purple-500/30 bg-black/40 object-cover"
                  />
                ) : (
                  <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border border-purple-500/25 bg-purple-950/60 font-display text-sm font-black text-purple-200">
                    {p.ign.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded bg-purple-600/25 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                      {p.role}
                    </span>
                    <span className="truncate font-mono text-[11px] text-purple-200/70">
                      {p.teamTag ?? 'Free Agent'}
                    </span>
                  </div>
                  <h3 className="mt-1.5 truncate font-display text-lg font-bold text-white group-hover:text-purple-300">
                    {p.ign}
                  </h3>
                  <p className="truncate text-xs text-purple-200/70">
                    {p.realName ? `${p.realName} · ` : ''}
                    {p.nationality}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-purple-500/15 pt-3 font-mono text-xs text-purple-300">
                <span className="inline-flex items-center gap-1 font-bold">
                  <Crosshair className="h-3.5 w-3.5 text-purple-400" />
                  {p.totalElims} elims
                </span>
                <span className="text-purple-200/70">
                  {p.matchesPlayed} matches
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
