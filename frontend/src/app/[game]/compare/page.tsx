import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { ArrowLeft, ArrowLeftRight } from 'lucide-react'
import {
  cachedPlayerProfile,
  cachedPlayersList,
  cachedShellData,
} from '@/lib/cache'
import { PlayerCompareForm } from '@/components/compare/PlayerCompareForm'
import {
  CompareShowcaseClient,
  type ComparePlayerCardData,
} from '@/components/compare/CompareShowcaseClient'
import { getGameCardTheme } from '@/lib/game-theme'
import { buildGameComparison } from '@/lib/compare-metrics'
import { computeWeightedHonoursScore, resolveTierMultiplier } from '@/lib/compare-honours'

export const revalidate = 300

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ a?: string; b?: string }>
}): Promise<Metadata> {
  const { game } = await params
  const { a, b } = await searchParams
  const shell = await cachedShellData()
  const gameObj = shell.games.find((g) => g.slug === game)
  const gameLabel = gameObj?.shortName || game.toUpperCase()

  if (a && b) {
    const labelA = a.replace(/-/g, ' ').toUpperCase()
    const labelB = b.replace(/-/g, ' ').toUpperCase()
    return buildPageMetadata({
      title: `${labelA} vs ${labelB} — ${gameLabel} Player Comparison`,
      description: `Compare ${labelA} vs ${labelB} in ${gameLabel}: tactical radar chart, head-to-head stats, tournament titles, and tier-weighted honours.`,
      path: `/${game}/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`,
      image: gameObj?.bannerUrl || gameObj?.logoUrl,
    })
  }

  return buildPageMetadata({
    title: `Compare ${gameLabel} Players`,
    description: `Visual side-by-side head-to-head comparison poster of ${gameLabel} players with radar chart, tournament honours, and achievements.`,
    path: `/${game}/compare`,
    image: gameObj?.bannerUrl || gameObj?.logoUrl,
  })
}

function buildCardData(
  base: { id: string; slug: string; ign: string; role: string; teamName?: string | null; photoUrl?: string | null },
  profile: Awaited<ReturnType<typeof cachedPlayerProfile>>
): ComparePlayerCardData {
  const tStats = profile?.tournamentStats ?? []
  const achievements = profile?.achievements ?? []
  const titles = tStats.filter((s) => s.teamPlacement === 1).length
  const podiums = tStats.filter((s) => s.teamPlacement != null && s.teamPlacement <= 3).length
  const mvps = tStats.reduce((sum, s) => sum + (s.mvps || 0), 0)
  const topEvents = [...tStats]
    .filter((s) => s.teamPlacement != null)
    .sort((a, b) => {
      const pDiff = (a.teamPlacement ?? 999) - (b.teamPlacement ?? 999)
      if (pDiff !== 0) return pDiff
      const tA = resolveTierMultiplier(a.tournamentTier, a.tournamentName).multiplier
      const tB = resolveTierMultiplier(b.tournamentTier, b.tournamentName).multiplier
      return tB - tA
    })
    .slice(0, 4)
    .map((ev) => ({
      id: ev.id,
      tournamentName: ev.tournamentName,
      tournamentSlug: ev.tournamentSlug ?? null,
      tournamentLogoUrl: ev.tournamentLogoUrl ?? null,
      tournamentTier: ev.tournamentTier,
      teamPlacement: ev.teamPlacement ?? null,
      elims: ev.elims ?? 0,
    }))
  const topAwards = [...achievements]
    .sort((a, b) => {
      const tA = resolveTierMultiplier(null, a.tournamentName || a.title).multiplier
      const tB = resolveTierMultiplier(null, b.tournamentName || b.title).multiplier
      if (tB !== tA) return tB - tA
      return (Number(b.year) || 0) - (Number(a.year) || 0)
    })
    .slice(0, 6)
    .map((ach) => {
      const extra = ach as typeof ach & { tournamentLogoUrl?: string | null }
      const tierInfo = resolveTierMultiplier(null, ach.tournamentName || ach.title)
      return {
        title: ach.title,
        tournamentName: ach.tournamentName ?? null,
        year: ach.year ?? null,
        tournamentLogoUrl: extra.tournamentLogoUrl ?? null,
        tierLabel: tierInfo.label,
      }
    })

  const weighted = computeWeightedHonoursScore(
    tStats.map((s) => ({
      teamPlacement: s.teamPlacement ?? null,
      tournamentTier: s.tournamentTier,
      tournamentName: s.tournamentName,
    })),
    achievements.map((a) => ({
      title: a.title,
      category: a.category ?? null,
      tournamentName: a.tournamentName ?? null,
    }))
  )

  return {
    id: base.id,
    slug: base.slug,
    ign: base.ign,
    role: base.role,
    teamName: profile?.currentOrg?.name ?? base.teamName ?? null,
    orgLogoUrl: profile?.currentOrg?.logoUrl ?? null,
    photoUrl: profile?.photoUrl ?? base.photoUrl ?? null,
    titles,
    podiums,
    mvps,
    awardsCount: achievements.length,
    weighted,
    topEvents,
    topAwards,
  }
}

export default async function GameComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ a?: string; b?: string }>
}) {
  const { game: gameSlug } = await params
  const { a, b } = await searchParams
  const [players, shell] = await Promise.all([
    cachedPlayersList(gameSlug),
    cachedShellData(),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()
  const theme = getGameCardTheme(gameSlug)

  const playerA = a ? players.find((p) => p.slug === a) : undefined
  const playerB = b ? players.find((p) => p.slug === b) : undefined

  const [profileA, profileB] =
    playerA && playerB
      ? await Promise.all([
          cachedPlayerProfile(gameSlug, playerA.slug),
          cachedPlayerProfile(gameSlug, playerB.slug),
        ])
      : [null, null]

  const comparison =
    playerA && playerB
      ? buildGameComparison(
          gameSlug,
          profileA ?? { ...playerA, tournamentStats: [] },
          profileB ?? { ...playerB, tournamentStats: [] }
        )
      : null

  return (
    <div className="min-h-screen w-full bg-[#07060B] pb-16 text-white">
      <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3.5 pt-4 sm:px-6 sm:pt-5 lg:px-8">
        {/* GAME-THEMED HERO + SELECTORS (overflow-visible so player dropdowns never clip!) */}
        <header
          className={`relative z-30 overflow-visible rounded-2xl border border-t-2 border-white/[0.09] bg-[#0B0B10] p-5 text-white sm:p-7 ${theme.topRailClass}`}
        >
          {/* Clipped background artwork wrapper */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={theme.backdrop}
              alt=""
              className="h-full w-full object-cover opacity-25"
            />
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(100deg, rgba(11,11,16,0.96) 0%, rgba(11,11,16,0.85) 55%, ${theme.washRgba} 100%)`,
              }}
            />
          </div>

          <div className="relative z-10">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className={`font-mono text-[10px] font-bold tracking-[0.2em] uppercase ${theme.textClass}`}>
                  Head-to-Head Broadcast Lab
                </p>
                <h1 className="mt-1 font-heading text-2xl font-black tracking-tight text-white uppercase sm:text-4xl">
                  Compare {gameName} Players
                </h1>
                <p className="mt-1.5 text-xs text-[#9CA3AF] sm:text-sm">
                  {comparison?.subtitle ??
                    `Select two ${gameName} pros to generate a screenshot-ready comparison poster with radar chart, stat bars, and honours.`}
                </p>
              </div>
              <Link
                href="/compare"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-black/50 px-3.5 py-2 font-mono text-[11px] font-bold text-zinc-200 uppercase backdrop-blur-sm transition hover:border-white/30 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                All Games
              </Link>
            </div>

            <PlayerCompareForm
              gameSlug={gameSlug}
              initialA={a ?? ''}
              initialB={b ?? ''}
              players={players.map((p) => ({
                id: p.id,
                slug: p.slug,
                ign: p.ign,
                realName: p.realName,
                teamName: p.teamName,
                role: p.role,
                photoUrl: p.photoUrl,
              }))}
            />
          </div>
        </header>

        {!playerA || !playerB || !comparison ? (
          <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#101014] p-12 text-center text-white">
            <ArrowLeftRight className="mx-auto h-9 w-9 text-[#9CA3AF]/40" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-black text-white uppercase">
              Choose two players to compare
            </h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Select both Player A and Player B above to generate the full visual versus poster.
            </p>
            <Link
              href={`/${gameSlug}/players`}
              className="mt-5 inline-flex items-center rounded-xl border border-white/[0.12] bg-[#15151C] px-5 py-2.5 font-mono text-xs font-bold text-white uppercase transition hover:border-white/30"
            >
              Browse {gameName} players
            </Link>
          </div>
        ) : (
          <CompareShowcaseClient
            gameSlug={gameSlug}
            gameName={gameName}
            gameLogoUrl={gameObj?.logoUrl ?? null}
            playerA={buildCardData(playerA, profileA)}
            playerB={buildCardData(playerB, profileB)}
            comparison={comparison}
          />
        )}
      </div>
    </div>
  )
}
