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
            className="group flex items-start gap-3.5 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:border-purple-400/60 hover:bg-[#120826]"
          >
            {t.logoUrl ? (
              <img
                src={t.logoUrl}
                alt={t.name}
                className="h-12 w-12 shrink-0 rounded-xl border border-purple-500/30 bg-[#090414] object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-purple-500/25 bg-purple-950/60 font-display text-xs font-black text-purple-200">
                {t.tag}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-purple-300">
                  [{t.tag}]
                </span>
                <span className="text-xs text-purple-200/70">
                  Power {t.powerRating}
                </span>
              </div>
              <h3 className="mt-1 truncate font-display text-lg font-bold text-white group-hover:text-purple-300">
                {t.name}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-purple-100/65">
                {t.bio}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
