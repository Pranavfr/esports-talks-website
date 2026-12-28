import type { Metadata } from 'next'
import {
  cachedPlayersList,
  cachedShellData,
  cachedTeamsList,
  cachedTransfersList,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import {
  RostermaniaWireClient,
  type TransferCardItem,
} from '@/components/transfers/RostermaniaWireClient'
import { formatDateShort } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: `${game.toUpperCase()} Transfers`,
    description: `Rostermania: signed, released, and rumoured transfers in ${game.toUpperCase()}.`,
  }
}

export default async function GameTransfersPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ type?: string }>
}) {
  const { game: gameSlug } = await params
  const { type } = await searchParams
  const [transfers, shell, teams, players] = await Promise.all([
    cachedTransfersList(gameSlug),
    cachedShellData(),
    cachedTeamsList(gameSlug),
    cachedPlayersList(gameSlug),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()

  const teamLogoByName = new Map(
    teams.map((t) => [t.name.toLowerCase(), t.logoUrl ?? null])
  )
  const playerBySlug = new Map(players.map((p) => [p.slug, p]))

  const items: TransferCardItem[] = transfers.map((tr) => {
    const p = playerBySlug.get(tr.playerSlug)
    return {
      id: tr.id,
      playerIgn: tr.playerIgn,
      playerSlug: tr.playerSlug,
      playerHref: playerProfileHref(gameSlug, tr.playerSlug),
      playerPhotoUrl: p?.photoUrl ?? null,
      playerRole: p?.role ?? null,
      fromTeamName: tr.fromTeamName ?? null,
      fromTeamLogoUrl: tr.fromTeamName
        ? teamLogoByName.get(tr.fromTeamName.toLowerCase()) ?? null
        : null,
      toTeamName: tr.toTeamName ?? null,
      toTeamLogoUrl: tr.toTeamName
        ? teamLogoByName.get(tr.toTeamName.toLowerCase()) ?? null
        : null,
      transferType: tr.transferType,
      credibility: tr.credibility,
      announcedLabel: formatDateShort(tr.announcedAt) ?? null,
      sourceUrl: tr.sourceUrl ?? null,
    }
  })

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 py-8 sm:px-6">
      <PageBackdrop src="/Futuristic Purple Esports Arena (1).png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Rostermania' },
          ]}
        />
      </div>

      <RostermaniaWireClient
        gameName={gameName}
        items={items}
        initialType={type ?? ''}
      />
    </div>
  )
}
