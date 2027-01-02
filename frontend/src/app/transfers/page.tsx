import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import {
  cachedOrgsList,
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

export const metadata: Metadata = buildPageMetadata({
  title: 'Rostermania & Transfers',
  description: 'Global Rostermania wire: signed, released, loan, and rumoured esports transfers across every game on EsportsTalks.',
  path: '/transfers',
})

export default async function GlobalTransfersPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; game?: string }>
}) {
  const { type, game } = await searchParams
  const [transfers, shell, teams, players, orgs] = await Promise.all([
    cachedTransfersList(),
    cachedShellData(),
    cachedTeamsList(),
    cachedPlayersList(),
    cachedOrgsList(),
  ])

  const activeGameSlug = game?.trim().toLowerCase() || ''
  const activeGameObj = activeGameSlug
    ? shell.games.find((g) => g.slug.toLowerCase() === activeGameSlug)
    : undefined
  const gameName = activeGameObj
    ? activeGameObj.shortName || activeGameObj.name
    : activeGameSlug
      ? activeGameSlug.toUpperCase()
      : 'All Games'

  const teamLogoByName = new Map<string, string | null>()
  for (const o of orgs) {
    if (o.name && o.logoUrl) {
      teamLogoByName.set(o.name.toLowerCase(), o.logoUrl)
    }
  }
  for (const t of teams) {
    if (t.name && t.logoUrl) {
      teamLogoByName.set(t.name.toLowerCase(), t.logoUrl)
    }
  }

  const playerByGameSlug = new Map(
    players.map((p) => [`${p.gameSlug.toLowerCase()}:${p.slug}`, p])
  )
  const playerBySlug = new Map(players.map((p) => [p.slug, p]))

  const filteredTransfers = activeGameSlug
    ? transfers.filter((tr) => tr.gameSlug.toLowerCase() === activeGameSlug)
    : transfers

  const gameCounts = new Map<string, number>()
  for (const tr of transfers) {
    const slug = tr.gameSlug.toLowerCase()
    gameCounts.set(slug, (gameCounts.get(slug) ?? 0) + 1)
  }

  const items: TransferCardItem[] = filteredTransfers.map((tr) => {
    const slugKey = `${tr.gameSlug.toLowerCase()}:${tr.playerSlug}`
    const p = playerByGameSlug.get(slugKey) ?? playerBySlug.get(tr.playerSlug)
    return {
      id: tr.id,
      playerIgn: tr.playerIgn,
      playerSlug: tr.playerSlug,
      playerHref: playerProfileHref(tr.gameSlug, tr.playerSlug),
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

  const buildFilterHref = (nextGame: string) => {
    const qs = new URLSearchParams()
    if (nextGame) qs.set('game', nextGame)
    if (type) qs.set('type', type)
    const queryStr = qs.toString()
    return queryStr ? `/transfers?${queryStr}` : '/transfers'
  }

  return (
    <div className="relative z-0 mx-auto max-w-[1600px] space-y-6 px-4 pt-8 pb-10 sm:px-6 sm:pt-12">
      <PageBackdrop src="/Futuristic Purple Esports Arena (1).webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={
            activeGameSlug
              ? [
                  { label: 'Rostermania', href: '/transfers' },
                  { label: gameName },
                ]
              : [{ label: 'Rostermania' }]
          }
        />
      </div>

      {shell.games.length > 0 && (
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-4 text-white shadow-xl">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <Link
              href={buildFilterHref('')}
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-wider uppercase transition ${
                !activeGameSlug
                  ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
                  : 'border-white/[0.08] bg-white/[0.04] text-white/75 hover:border-white/30 hover:text-white'
              }`}
            >
              <span>All Games</span>
              <span className="rounded-full bg-black/25 px-1.5 py-0.5 text-[10px] tabular-nums">
                {transfers.length}
              </span>
            </Link>
            {shell.games.map((g) => {
              const isActive = activeGameSlug === g.slug.toLowerCase()
              const count = gameCounts.get(g.slug.toLowerCase()) ?? 0
              return (
                <Link
                  key={g.id}
                  href={buildFilterHref(g.slug)}
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-wider uppercase transition ${
                    isActive
                      ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
                      : 'border-white/[0.08] bg-white/[0.04] text-white/75 hover:border-white/30 hover:text-white'
                  }`}
                >
                  <span>{g.shortName || g.name}</span>
                  <span className="rounded-full bg-black/25 px-1.5 py-0.5 text-[10px] tabular-nums">
                    {count}
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      )}

      <RostermaniaWireClient
        gameName={gameName}
        items={items}
        initialType={type ?? ''}
      />
    </div>
  )
}
