import Link from 'next/link'
import { getTournamentsList } from '@esportstalks/backend'

export const revalidate = 60

export default async function GameTournamentsPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game } = await params
  const tournaments = await getTournamentsList(game)

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold text-white">
        Tournaments
      </h2>
      {tournaments.length === 0 ? (
        <p className="text-sm text-purple-200/70">
          No tournaments published yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tournaments.map((t) => (
            <Link
              key={t.id}
              href={`/${game}/tournaments/${t.slug}`}
              className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:border-purple-400/60"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-purple-300">{t.tier}</span>
                <span className="rounded bg-purple-600/30 px-2 py-0.5 font-bold uppercase text-purple-100">
                  {t.status}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-3">
                {t.logoUrl && (
                  <img
                    src={t.logoUrl}
                    alt={t.shortName}
                    className="h-11 w-11 shrink-0 rounded-xl border border-purple-500/25 bg-black/40 object-cover"
                  />
                )}
                <div className="min-w-0">
                  <h3 className="truncate font-display text-lg font-bold text-white">
                    {t.name}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-purple-200/70">
                    {t.organizer} · {t.venue}
                  </p>
                </div>
              </div>
              <p className="mt-2 font-mono text-xs font-semibold text-purple-300">
                ₹{t.prizePoolInr.toLocaleString('en-IN')} ≈ $
                {t.prizePoolUsd.toLocaleString('en-US')}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
