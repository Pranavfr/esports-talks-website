import { getTournamentsList } from '@esportstalks/backend'
import Link from 'next/link'

export const revalidate = 60

export default async function PickemPage() {
  const tournaments = await getTournamentsList()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-black text-white">
          EsportsTalks Pick&apos;em
        </h1>
        <p className="mt-1 text-sm text-purple-200/70">
          Predict tournament champions, MVPs, and top qualifiers before match locks.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {tournaments.map((t) => (
          <div
            key={t.id}
            className="rounded-2xl border border-purple-500/20 bg-[#0E071D] p-5"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase text-purple-300">
                {t.gameSlug} · {t.tier}
              </span>
              <span className="rounded bg-purple-600/30 px-2 py-0.5 font-bold uppercase text-purple-100">
                {t.status}
              </span>
            </div>
            <h2 className="mt-2 font-display text-xl font-bold text-white">
              {t.name}
            </h2>
            <p className="mt-1 text-xs text-purple-200/70">{t.formatSummary}</p>
            <Link
              href={`/${t.gameSlug}/tournaments/${t.slug}`}
              className="mt-4 inline-block rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-500"
            >
              View Teams &amp; Standings
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}
