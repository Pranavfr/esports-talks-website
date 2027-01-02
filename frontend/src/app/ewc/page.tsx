import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { Award, Crown, Globe2, Radio, ShieldCheck, Trophy } from 'lucide-react'
import { getEwcHubData } from '@esportstalks/backend'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { EwcGameCard } from '@/components/ewc/EwcGameCard'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { formatPrizePool } from '@/lib/format'

export const revalidate = 300

export const metadata: Metadata = buildPageMetadata({
  title: 'Esports World Cup (EWC) Hub',
  description:
    'Club Championship standings, every EWC game tournament, prize pools, qualified orgs, and live cross-game schedules.',
  path: '/ewc',
})

export default async function EwcHubPage({
  searchParams,
}: {
  searchParams?: Promise<{ year?: string }>
}) {
  const params = (await searchParams) ?? {}
  const year = params.year ? Number(params.year) : undefined
  const data = await getEwcHubData(Number.isFinite(year) ? year : undefined)

  return (
    <div className="min-h-screen w-full bg-[#07060B] pb-16 text-white">
      <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3.5 pt-4 sm:px-6 sm:pt-5 lg:px-8">
        <div className="[&_a]:text-[#F5C84B] [&_a:hover]:text-white [&_span]:text-[#9CA3AF]">
          <Breadcrumbs items={[{ label: 'Esports World Cup' }]} />
        </div>

        {/* FLAGSHIP CHAMPIONSHIP HERO */}
        <header className="relative overflow-hidden rounded-2xl border border-[#F5C84B]/25 bg-[#09090D] text-white shadow-[0_24px_60px_-24px_rgba(245,200,75,0.22)]">
          {/* Brushed Champagne Gold Top Edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] bg-gradient-to-r from-transparent via-[#F5C84B] to-transparent"
          />

          {/* Bespoke EWC Mega-Arena Hero Banner */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/ewc-hero-banner.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-75"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07060B] via-[#07060B]/80 to-[#07060B]/20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07060B] via-transparent to-[#07060B]/35"
          />

          <div className="relative z-10 p-5 sm:p-8 lg:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                {/* Official EWC Brand Lockup */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2.5 rounded-xl border border-[#F5C84B]/35 bg-black/65 px-3.5 py-2 backdrop-blur-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/ewc-nav.webp"
                      alt="Esports World Cup"
                      className="h-4 w-auto object-contain sm:h-[18px]"
                    />
                    <span className="h-3.5 w-px bg-[#F5C84B]/35" aria-hidden="true" />
                    <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#F5C84B] uppercase">
                      {data.seasonYear}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-black/55 px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-zinc-200 uppercase backdrop-blur-sm">
                    <Globe2 className="h-3 w-3 text-[#F5C84B]" aria-hidden="true" />
                    Riyadh · Club Championship
                  </span>
                </div>

                <h1 className="mt-4 font-heading text-3xl font-black tracking-tight text-white uppercase sm:text-5xl lg:text-6xl">
                  Esports World Cup
                </h1>
                <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  The global cross-game championship hub. Track every EWC {data.seasonYear} title, Club Championship points, partner organizations, prize pools, and live match schedules.
                </p>
              </div>

              {data.availableYears.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {data.availableYears.map((y) => (
                    <Link
                      key={y}
                      href={`/ewc?year=${y}`}
                      prefetch={false}
                      className={`inline-flex items-center rounded-xl border px-4 py-2 font-mono text-xs font-black tracking-wider transition ${
                        y === data.seasonYear
                          ? 'border-[#F5C84B] bg-[#F5C84B] text-[#07060B] shadow-[0_0_24px_rgba(245,200,75,0.3)]'
                          : 'border-white/[0.14] bg-black/55 text-zinc-200 backdrop-blur-sm hover:border-[#F5C84B]/60 hover:text-white'
                      }`}
                    >
                      {y}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Championship KPI Strip */}
            <div className="mt-8 grid grid-cols-2 gap-2.5 border-t border-white/[0.1] pt-6 sm:grid-cols-3 lg:grid-cols-5">
              <div className="rounded-xl border border-white/[0.08] bg-black/55 px-4 py-3 backdrop-blur-md">
                <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                  Championship Titles
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-white tabular-nums">
                  {data.totals.games}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-black/55 px-4 py-3 backdrop-blur-md">
                <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                  Games Prize Pool
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-white tabular-nums">
                  {formatPrizePool(data.totals.gamesPrizeInr, data.totals.gamesPrizeUsd) ?? 'TBD'}
                </p>
              </div>
              <div className="rounded-xl border border-[#F5C84B]/25 bg-[#F5C84B]/[0.08] px-4 py-3 backdrop-blur-md">
                <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#FDE68A]/85 uppercase">
                  Club Championship
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-[#FDE68A] tabular-nums">
                  {formatPrizePool(data.totals.clubChampionshipPrizeInr, data.totals.clubChampionshipPrizeUsd) ?? 'TBD'}
                </p>
              </div>
              <div className="rounded-xl border border-[#F5C84B]/45 bg-gradient-to-br from-[#F5C84B]/20 via-[#F5C84B]/10 to-black/70 px-4 py-3 backdrop-blur-md">
                <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#F5C84B] uppercase">
                  Combined Total
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-[#F5C84B] tabular-nums">
                  {formatPrizePool(data.totals.prizeInr, data.totals.prizeUsd) ?? 'TBD'}
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-white/[0.08] bg-black/55 px-4 py-3 backdrop-blur-md sm:col-span-1">
                <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                  Clubs Tracked
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-emerald-400 tabular-nums">
                  {data.totals.orgs}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* EWC GAME TITLES GRID */}
        <section aria-label="EWC game tournaments" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#F5C84B] uppercase">
                Official Lineup · Season {data.seasonYear}
              </p>
              <h2 className="mt-0.5 font-heading text-2xl font-black tracking-tight text-white uppercase sm:text-3xl">
                EWC {data.seasonYear} Games
              </h2>
            </div>
            <Link
              href="/tournaments"
              prefetch={false}
              className="inline-flex items-center rounded-xl border border-white/[0.1] bg-[#111115] px-3.5 py-2 font-mono text-[11px] font-bold text-[#F5C84B] uppercase transition hover:border-[#F5C84B]/50 hover:text-white"
            >
              All Tournaments →
            </Link>
          </div>

          {data.gameCards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#0D0D12] p-12 text-center text-white">
              <Trophy className="mx-auto h-10 w-10 text-[#F5C84B]/40" aria-hidden="true" />
              <p className="mt-3 font-heading text-lg font-black text-white uppercase">
                No EWC {data.seasonYear} tournaments tagged yet
              </p>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                Tag any tournament with <span className="font-mono text-[#F5C84B]">seriesSlug = &quot;ewc&quot;</span> in the CMS to feature it here automatically.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {data.gameCards.map((g) => (
                <EwcGameCard
                  key={g.tournamentId}
                  tournamentId={g.tournamentId}
                  gameSlug={g.gameSlug}
                  gameName={g.gameName}
                  gameShortName={g.gameShortName}
                  gameLogoUrl={g.gameLogoUrl}
                  tournamentName={g.tournamentName}
                  seasonYear={g.seasonYear}
                  status={g.status}
                  prizePoolInr={g.prizePoolInr}
                  prizePoolUsd={g.prizePoolUsd}
                  startsAt={g.startsAt}
                  endsAt={g.endsAt}
                  teamsCount={g.teamsCount}
                />
              ))}
            </div>
          )}
        </section>

        {/* OFFICIAL POINTS SYSTEM & ELIGIBILITY RULES */}
        <section
          aria-label="Club Championship rules"
          className="relative overflow-hidden rounded-2xl border border-[#F5C84B]/20 bg-[#0D0D12] p-5 text-white sm:p-6"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F5C84B]/50 to-transparent"
          />
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#F5C84B] uppercase">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                Official Club Championship Rules
              </p>
              <h2 className="mt-1 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                Points System &amp; Title Eligibility
              </h2>
            </div>
            <p className="max-w-xl text-xs leading-relaxed text-[#9CA3AF]">
              To win the overall Club Championship, an org must{' '}
              <span className="font-bold text-white">win at least 1 individual game title</span>{' '}
              and finish{' '}
              <span className="font-bold text-white">Top 8 in 2+ events</span>. Multiple rosters in one game only score their highest finish.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {data.pointsFormula.map((tier, idx) => (
              <div
                key={tier.label}
                className={`rounded-xl border px-2 py-3 text-center transition ${
                  idx === 0
                    ? 'border-[#F5C84B]/55 bg-gradient-to-b from-[#F5C84B]/20 to-[#F5C84B]/5'
                    : idx === 1
                      ? 'border-zinc-300/30 bg-white/[0.06]'
                      : idx === 2
                        ? 'border-orange-400/30 bg-orange-500/[0.07]'
                        : 'border-white/[0.08] bg-[#14141B]'
                }`}
              >
                <p className="font-mono text-[10px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                  {tier.label}
                </p>
                <p
                  className={`mt-1 font-mono text-base font-black tabular-nums ${
                    idx === 0
                      ? 'text-[#F5C84B]'
                      : idx === 1
                        ? 'text-zinc-200'
                        : idx === 2
                          ? 'text-orange-300'
                          : 'text-white'
                  }`}
                >
                  {tier.points.toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* OFFICIAL PARTNER CLUBS */}
        {data.partnerClubs.length > 0 && (
          <section aria-label="EWC Partner Clubs" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#F5C84B] uppercase">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Foundation Program
                </p>
                <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                  Partner Clubs{' '}
                  <span className="font-mono text-base font-black text-[#F5C84B]">
                    ({data.partnerClubs.length})
                  </span>
                </h2>
              </div>
              <span className="font-mono text-[10px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
                Qualification still required per title
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {data.partnerClubs.map((club) => (
                <Link
                  key={club.id}
                  href={`/orgs/${club.slug}`}
                  prefetch={false}
                  className="group flex items-center gap-3 rounded-xl border border-white/[0.09] bg-[#0D0D12] px-3 py-2.5 transition hover:border-[#F5C84B]/55 hover:bg-[#14141B]"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/[0.08] bg-[#15151C] p-1">
                    <Media
                      src={club.logoUrl}
                      alt={club.name}
                      fallbackText={club.shortCode}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-contain"
                      rounded="none"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-heading text-xs font-black tracking-tight text-white uppercase group-hover:text-[#FDE68A]">
                      {club.name}
                    </p>
                    <p className="truncate font-mono text-[9px] font-bold tracking-wider text-[#F5C84B]/80 uppercase">
                      Partner{club.partnerYear ? ` · ${club.partnerYear}` : ''}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* CLUB CHAMPIONSHIP LEADERBOARD */}
        {data.clubLeaderboard.length > 0 && (
          <section aria-label="Club Championship leaderboard" className="space-y-4">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#F5C84B] uppercase">
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                Live Standings
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                Club Championship Standings
              </h2>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-white/[0.09] bg-[#0D0D12] text-white">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead className="border-b border-white/[0.09] bg-[#14141B] font-mono text-[10px] font-bold tracking-[0.14em] text-[#9CA3AF] uppercase">
                  <tr>
                    <th className="px-4 py-3.5">#</th>
                    <th className="px-4 py-3.5">Club</th>
                    <th className="px-4 py-3.5 text-right">Titles</th>
                    <th className="px-4 py-3.5 text-right">Top 8s</th>
                    <th className="px-4 py-3.5 text-right">Wins</th>
                    <th className="px-4 py-3.5 text-right">Podiums</th>
                    <th className="px-4 py-3.5 text-right">Prize</th>
                    <th className="px-4 py-3.5 text-right text-[#F5C84B]">Club Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {data.clubLeaderboard.slice(0, 25).map((row) => (
                    <tr
                      key={row.orgId}
                      className={`transition ${
                        row.rank === 1
                          ? 'bg-gradient-to-r from-[#F5C84B]/18 via-[#F5C84B]/5 to-transparent'
                          : row.rank === 2
                            ? 'bg-gradient-to-r from-zinc-300/12 to-transparent'
                            : row.rank === 3
                              ? 'bg-gradient-to-r from-orange-500/12 to-transparent'
                              : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <td className="px-4 py-3.5 font-mono font-black">
                        <span
                          className={`inline-flex h-6 min-w-[28px] items-center justify-center rounded-md px-1.5 text-xs tabular-nums ${
                            row.rank === 1
                              ? 'bg-[#F5C84B] text-[#07060B]'
                              : row.rank === 2
                                ? 'bg-zinc-300 text-[#07060B]'
                                : row.rank === 3
                                  ? 'bg-orange-400 text-[#07060B]'
                                  : 'bg-[#15151C] text-zinc-400'
                          }`}
                        >
                          {row.rank}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/orgs/${row.orgSlug}`}
                          prefetch={false}
                          className="flex items-center gap-2.5 font-heading font-black tracking-tight text-white uppercase hover:text-[#FDE68A]"
                        >
                          <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-white/[0.1] bg-[#15151C] p-1">
                            <Media
                              src={row.orgLogoUrl}
                              alt={row.orgName}
                              fallbackText={row.orgShortCode}
                              className="h-full w-full"
                              imgClassName="h-full w-full object-contain"
                              rounded="none"
                            />
                          </div>
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span>{row.orgName}</span>
                            {row.isPartnerClub && (
                              <span className="rounded-md border border-[#F5C84B]/35 bg-[#F5C84B]/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#F5C84B] uppercase">
                                Partner
                              </span>
                            )}
                            {row.eligibleForOverallTitle && (
                              <span className="rounded-md border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-400 uppercase">
                                Title Eligible
                              </span>
                            )}
                            {!row.eligibleForOverallTitle && row.eligibleForClubPrize && (
                              <span className="rounded-md border border-sky-400/30 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-sky-300 uppercase">
                                Prize Eligible
                              </span>
                            )}
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-zinc-300">
                        {row.titlesEntered}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-zinc-300">
                        {row.top8Count}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums text-[#F5C84B]">
                        {row.wins}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-zinc-300">
                        {row.podiums}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-zinc-200">
                        {formatPrizePool(row.prizeWonInr, row.prizeWonUsd) ?? '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-base font-black tabular-nums text-[#F5C84B]">
                        {row.clubPoints.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* LIVE / UPCOMING CROSS-GAME STRIP */}
        {data.liveMatches.length > 0 && (
          <section aria-label="Cross-game EWC schedule" className="space-y-4">
            <h2 className="flex items-center gap-2 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
              <Radio className="h-5 w-5 text-rose-400" aria-hidden="true" />
              Live &amp; Upcoming Matches
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.liveMatches.map((m) => (
                <Link
                  key={m.id}
                  href={`/ewc/${encodeURIComponent(m.gameSlug)}`}
                  prefetch={false}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-[#0D0D12] p-4 text-white transition hover:border-[#F5C84B]/50 hover:bg-[#14141B]"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-bold tracking-wider text-[#F5C84B] uppercase">
                      {m.gameName}
                    </p>
                    <p className="mt-0.5 truncate font-heading text-sm font-black tracking-tight text-white uppercase">
                      {m.title}
                    </p>
                  </div>
                  <StatusPill status={m.status} />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
