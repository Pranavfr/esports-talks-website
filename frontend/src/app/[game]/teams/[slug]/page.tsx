import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTeamsList, getPlayersList } from '@esportstalks/backend'

export const revalidate = 60

export default async function TeamProfilePage({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}) {
  const { game, slug } = await params
  const [teams, players] = await Promise.all([
    getTeamsList(game),
    getPlayersList(game),
  ])
  const team = teams.find((t) => t.slug === slug)
  if (!team) notFound()

  const roster = players.filter((p) => p.currentTeamId === team.id)

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-bold text-purple-300">
              [{team.tag}] · {team.region}
            </span>
            <h2 className="mt-1 font-display text-3xl font-black text-white">
              {team.name}
            </h2>
            {team.bio && (
              <p className="mt-2 max-w-2xl text-sm text-purple-100/75">
                {team.bio}
              </p>
            )}
          </div>
          <div className="flex gap-4 text-right">
            <div>
              <p className="text-xs text-purple-300/65">Power Rating</p>
              <p className="font-mono text-xl font-black text-white">
                {team.powerRating}
              </p>
            </div>
            <div>
              <p className="text-xs text-purple-300/65">Est. Winnings</p>
              <p className="font-mono text-xl font-black text-purple-300">
                ₹{team.totalEarningsInr.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-display text-xl font-bold text-white">
          Active Roster
        </h3>
        {roster.length === 0 ? (
          <p className="text-sm text-purple-200/70">
            No players linked to this team yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {roster.map((p) => (
              <Link
                key={p.id}
                href={`/${game}/players/${p.slug}`}
                className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-4 transition hover:border-purple-400/50"
              >
                <p className="text-xs font-bold uppercase text-purple-400">
                  {p.role}
                </p>
                <p className="mt-1 font-display text-lg font-bold text-white">
                  {p.ign}
                </p>
                <p className="text-xs text-purple-200/70">{p.realName}</p>
                <p className="mt-2 font-mono text-xs text-purple-300">
                  {p.totalElims} elims · {p.matchesPlayed} matches
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
