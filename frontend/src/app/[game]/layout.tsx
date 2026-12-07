import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPublicShellData } from '@esportstalks/backend'

export default async function GameHubLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params
  const { games } = await getPublicShellData()
  const game = games.find((g) => g.slug === gameSlug)
  if (!game) notFound()

  const tabs = [
    { label: 'Overview', href: `/${game.slug}` },
    { label: 'Tournaments', href: `/${game.slug}/tournaments` },
    { label: 'Rankings', href: `/${game.slug}/rankings` },
    { label: 'Teams', href: `/${game.slug}/teams` },
    { label: 'Players', href: `/${game.slug}/players` },
    { label: 'Transfers', href: `/${game.slug}/transfers` },
    { label: 'Compare', href: `/${game.slug}/compare` },
  ]

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-purple-500/25 bg-[#0E071D] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-purple-400">
              {game.engineType === 'battle_royale'
                ? 'Battle Royale Hub'
                : 'Series & Bracket Hub'}
            </span>
            <h1 className="font-display text-2xl font-black text-white sm:text-3xl">
              {game.name}
            </h1>
          </div>
          <span className="rounded-xl border border-purple-400/30 bg-purple-600/20 px-3 py-1 text-xs font-bold text-purple-200">
            {game.shortName}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-purple-500/15 pt-4">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="rounded-lg border border-purple-500/20 bg-purple-950/35 px-3 py-1.5 text-xs font-semibold text-purple-100 transition hover:border-purple-400/50 hover:bg-purple-900/50"
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      {children}
    </div>
  )
}
