import Link from 'next/link'
import { getTeamsList } from '@esportstalks/backend'

export const revalidate = 60

export default async function GameTeamsPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game } = await params
  const teams = await getTeamsList(game)

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold text-white">Teams</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {teams.map((t) => (
          <Link
            key={t.id}
            href={`/${game}/teams/${t.slug}`}
            className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:border-purple-400/60"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-purple-300">
                [{t.tag}]
              </span>
              <span className="text-xs text-purple-200/70">
                Power {t.powerRating}
              </span>
            </div>
            <h3 className="mt-2 font-display text-lg font-bold text-white">
              {t.name}
            </h3>
            <p className="mt-1 text-xs text-purple-100/65 line-clamp-2">
              {t.bio}
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}
