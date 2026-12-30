import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cachedShellData, cachedTeamsList } from '@/lib/cache'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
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
    <div className="relative z-0 w-full px-3 pt-3 pb-8 sm:px-5 lg:px-6 xl:px-8">
      <PageBackdrop src="/Modern Purple Esports Broadcast Backdrop.png" />

      <ProMapStudioClient
        gameSlug={gameSlug}
        gameName={gameName}
        availableTeams={teams}
        initialMap={qs.map || 'erangel'}
      />
    </div>
  )
}
