import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cachedShellData, cachedTeamsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { GameTabs } from '@/components/game/GameTabs'
import { ProMapStudioClient } from '@/components/maps/ProMapStudioClient'

export const revalidate = 300

const BR_MAP_GAMES = new Set(['bgmi', 'pubg', 'pubgm'])

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  const label = game.toUpperCase()
  return {
    title: `${label} 8K Tactical Maps & Telestrator`,
    description: `Broadcast-grade 8K deep-zoom ${label} maps (Erangel, Miramar, Rondo, Taego, Vikendi, Sanhok) with team logo pinning, safe zones, rotation routes, distance ruler, and live telestrator.`,
  }
}

export default async function GameMapsPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams?: Promise<{ map?: string }>
}) {
  const { game: gameSlug } = await params
  const qs = (await searchParams) ?? {}
  if (!BR_MAP_GAMES.has(gameSlug.toLowerCase())) notFound()

  const [shell, teamsRaw] = await Promise.all([
    cachedShellData(),
    cachedTeamsList(gameSlug).catch(() => []),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug.toLowerCase())
  const gameName = gameObj?.shortName || gameObj?.name || gameSlug.toUpperCase()

  const teams = (
    teamsRaw as Array<{ id: string; name: string; tag?: string | null; logoUrl?: string | null }>
  ).map((t) => ({
    id: t.id,
    name: t.name,
    tag: t.tag || t.name.slice(0, 4).toUpperCase(),
    logoUrl: t.logoUrl ?? null,
  }))

  return (
    <div className="relative z-0 w-full space-y-4 px-3 pt-4 pb-10 sm:px-5 lg:px-6 xl:px-8">
      <PageBackdrop src="/Modern Purple Esports Broadcast Backdrop.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Maps Studio' },
          ]}
        />
      </div>

      <header className="rounded-2xl border border-white/15 bg-[#0B0814]/82 px-4 pt-3 text-white shadow-xl backdrop-blur-xl sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-2 pb-2">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-emerald-300 uppercase">
              8K Broadcast Analyst Room · Live Stream Ready
            </p>
            <h1 className="mt-0.5 font-heading text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              {gameName} Tactical Map Studio
            </h1>
          </div>
          <p className="hidden font-mono text-[10px] text-white/50 lg:block">
            Shortcuts: <span className="text-white/80">V</span> Pan ·{' '}
            <span className="text-white/80">P</span> Pin ·{' '}
            <span className="text-white/80">R</span> Route ·{' '}
            <span className="text-white/80">D</span> Chalk ·{' '}
            <span className="text-white/80">C</span> Zone ·{' '}
            <span className="text-white/80">M</span> Ruler ·{' '}
            <span className="text-white/80">F</span> Fullscreen
          </p>
        </div>
        <div className="border-t border-white/10">
          <GameTabs gameSlug={gameSlug} />
        </div>
      </header>

      <ProMapStudioClient
        gameSlug={gameSlug}
        gameName={gameName}
        availableTeams={teams}
        initialMap={qs.map || 'erangel'}
      />
    </div>
  )
}
