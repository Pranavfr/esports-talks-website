import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ExternalLink, Trophy } from 'lucide-react'
import { getEwcGameData } from '@esportstalks/backend'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { BattleRoyaleEngine } from '@/components/tournament/engines/BattleRoyaleEngine'
import { SeriesBracketEngine } from '@/components/tournament/engines/SeriesBracketEngine'
import { formatDateRange, formatPrizePool } from '@/lib/format'
import { getGameCardTheme } from '@/lib/game-theme'
import { teamProfileHref, tournamentProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  const title = `${game.toUpperCase()} — Esports World Cup (EWC)`
  const description = `Qualified teams, live standings, brackets, and Club Championship points for ${game.toUpperCase()} at the Esports World Cup.`
  return {
    title,
    description,
    alternates: { canonical: `/ewc/${game}` },
    openGraph: {
      title: `${title} | EsportsTalks`,
      description,
      type: 'website',
      siteName: 'EsportsTalks',
      url: `/ewc/${game}`,
      images: [{ url: '/hero-banner.webp', alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | EsportsTalks`,
      description,
      images: ['/hero-banner.webp'],
    },
  }
}

export default async function EwcGamePage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams?: Promise<{ year?: string }>
}) {
  const { game: gameSlug } = await params
  const qs = (await searchParams) ?? {}
  const year = qs.year ? Number(qs.year) : undefined
  const data = await getEwcGameData(gameSlug, Number.isFinite(year) ? year : undefined)

  if (!data || !data.tournament) notFound()

  const { game, tournament, seasonYear, availableYears, qualificationMeta, clubPointsTable } = data
  const qualByParticipant = new Map(qualificationMeta.map((q) => [q.participantId, q]))
  const isBr = ['bgmi', 'pubg', 'pubgm', 'free-fire', 'apex'].includes(game.slug.toLowerCase())
  const gameTheme = getGameCardTheme(game.slug)

  return (
    <div className="min-h-screen w-full bg-[#07060B] pb-16 text-white">
      <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3.5 pt-4 sm:px-6 sm:pt-5 lg:px-8">
        <div className="[&_a]:text-[#F5C84B] [&_a:hover]:text-white [&_span]:text-[#9CA3AF]">
          <Breadcrumbs
            items={[
              { label: 'Esports World Cup', href: `/ewc?year=${seasonYear}` },
              { label: game.shortName || game.name },
            ]}
          />
        </div>

        {/* HERO */}
        <header className="relative overflow-hidden rounded-2xl border border-[#F5C84B]/25 bg-[#09090D] p-5 text-white sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] bg-gradient-to-r from-transparent via-[#F5C84B] to-transparent"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={gameTheme.backdrop}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07060B]/95 via-[#07060B]/80 to-[#07060B]/45"
          />
          <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-amber-400/30 bg-transparent p-1.5 shadow-lg">
              <Media
                src={tournament.logoUrl || game.logoUrl}
                alt={tournament.name}
                fallbackText={game.shortName}
                className="h-full w-full"
                imgClassName="h-full w-full object-contain"
                rounded="none"
              />
            </div>
            <div>
              <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-amber-300 uppercase">
                Esports World Cup {seasonYear} · {game.name}
              </p>
              <h1 className="mt-1 font-heading text-2xl font-extrabold text-white sm:text-4xl">
                {tournament.name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-white/70">
                <StatusPill status={tournament.status} />
                <span>{formatDateRange(tournament.startsAt, tournament.endsAt) ?? 'Dates TBD'}</span>
                <span className="font-mono font-bold text-amber-300">
                  {formatPrizePool(tournament.prizePoolInr, tournament.prizePoolUsd) ?? 'Prize TBD'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {availableYears.length > 1 &&
              availableYears.map((y) => (
                <Link
                  key={y}
                  href={`/ewc/${encodeURIComponent(game.slug)}?year=${y}`}
                  prefetch={false}
                  className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-bold ${
                    y === seasonYear
                      ? 'border-amber-400 bg-amber-400 text-[#0B0814]'
                      : 'border-white/[0.08] bg-white/[0.04] text-white/75'
                  }`}
                >
                  {y}
                </Link>
              ))}
            <Link
              href={`/ewc?year=${seasonYear}`}
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.05] px-3.5 py-2 text-xs font-bold text-white hover:border-white/30"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              EWC Hub
            </Link>
            <Link
              href={tournamentProfileHref(game.slug, tournament.slug)}
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C4B5FD]/30 bg-[#15151A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#5B2FA3]"
            >
              Full Tournament Page
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* LIVE ENGINE (Reuses Broadcast BR or UB/LB Series Bracket) */}
      {isBr ? (
        <BattleRoyaleEngine
          gameSlug={game.slug}
          standings={tournament.standings}
          matches={tournament.matches}
          playerStats={tournament.playerStats}
        />
      ) : (
        <SeriesBracketEngine
          gameSlug={game.slug}
          matches={tournament.matches}
        />
      )}

      {/* QUALIFIED TEAMS & CLUB POINTS */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-3">
          <h2 className="font-heading text-xl font-extrabold text-white">
            Qualified Teams &amp; Paths
          </h2>
          {tournament.participants.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#111115] p-8 text-center text-sm text-white/60">
              Qualified teams will appear here as qualifiers conclude.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {tournament.participants.map((p) => {
                const meta = qualByParticipant.get(p.id)
                return (
                  <Link
                    key={p.id}
                    href={p.teamSlug ? teamProfileHref(game.slug, p.teamSlug) : `/${game.slug}/teams`}
                    prefetch={false}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-3.5 text-white transition hover:border-amber-400/50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-[#120926] p-0.5">
                        <Media
                          src={p.teamLogoUrl}
                          alt={p.teamName}
                          fallbackText={p.teamTag}
                          className="h-full w-full"
                          imgClassName="h-full w-full object-contain"
                          rounded="none"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-heading text-sm font-bold text-white">
                          {p.teamName}
                        </p>
                        <p className="truncate text-[11px] text-white/55">
                          {meta?.qualificationPath || p.seedType}
                        </p>
                      </div>
                    </div>
                    {meta && meta.clubPoints > 0 && (
                      <span className="shrink-0 rounded-md border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-200">
                        +{meta.clubPoints} pts
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        <aside className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white">
          <h3 className="flex items-center gap-2 font-heading text-base font-extrabold text-white">
            <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
            Club Points Table
          </h3>
          <div className="mt-3 divide-y divide-white/10 text-xs">
            {clubPointsTable.map((row) => (
              <div key={row.label} className="flex items-center justify-between py-2">
                <span className="font-semibold text-white/80">{row.label}</span>
                <span className="font-mono font-bold text-amber-300">
                  {row.points.toLocaleString()} pts
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>
      </div>
    </div>
  )
}
