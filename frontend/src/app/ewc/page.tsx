import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { ArrowUpRight, Globe2, Radio, Trophy } from 'lucide-react'
import { getEwcHubData } from '@esportstalks/backend'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { formatDateRange, formatPrizePool } from '@/lib/format'

export const revalidate = 300

export const metadata: Metadata = buildPageMetadata({
  title: 'Esports World Cup (EWC) Hub',
  description: 'Club Championship standings, every EWC game tournament, prize pools, qualified orgs, and live cross-game schedules.',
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
    <div className="relative z-0 mx-auto max-w-[1600px] space-y-6 px-4 pt-8 pb-12 sm:px-6 sm:pt-12">
      <PageBackdrop src="/Triumphant Purple Esports Arena.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Esports World Cup' }]} />
      </div>

      {/* HERO */}
      <header className="rounded-2xl border border-amber-400/25 bg-[#111115] p-6 text-white shadow-2xl sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-[0.2em] text-amber-300 uppercase">
              <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
              Riyadh · Club Championship · {data.seasonYear}
            </p>
            <h1 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Esports World Cup
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/75 sm:text-base">
              Track every EWC title, Club Championship points across all games, qualified organizations, and live match schedules in one place.
            </p>
          </div>

          {data.availableYears.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {data.availableYears.map((y) => (
                <Link
                  key={y}
                  href={`/ewc?year=${y}`}
                  prefetch={false}
                  className={`rounded-xl border px-3.5 py-2 font-mono text-xs font-bold transition ${
                    y === data.seasonYear
                      ? 'border-amber-400 bg-amber-400 text-[#0B0814]'
                      : 'border-white/[0.08] bg-white/[0.04] text-white/80 hover:border-white/30'
                  }`}
                >
                  {y}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* KPIs (Games Prize + Separate Club Championship Pool = Combined Total) */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <p className="font-mono text-[10px] tracking-wider text-white/50 uppercase">
              Titles
            </p>
            <p className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-white">
              {data.totals.games}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-wider text-white/50 uppercase">
              Games Prize Pool
            </p>
            <p className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-white">
              {formatPrizePool(data.totals.gamesPrizeInr, data.totals.gamesPrizeUsd) ?? 'TBD'}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-wider text-white/50 uppercase">
              Club Championship
            </p>
            <p className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-amber-200">
              {formatPrizePool(data.totals.clubChampionshipPrizeInr, data.totals.clubChampionshipPrizeUsd) ?? 'TBD'}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-wider text-white/50 uppercase">
              Combined Total
            </p>
            <p className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-amber-300">
              {formatPrizePool(data.totals.prizeInr, data.totals.prizeUsd) ?? 'TBD'}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-wider text-white/50 uppercase">
              Clubs Tracked
            </p>
            <p className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-emerald-300">
              {data.totals.orgs}
            </p>
          </div>
        </div>
      </header>

      {/* GAME TITLES GRID */}
      <section aria-label="EWC game tournaments" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
            EWC {data.seasonYear} Games
          </h2>
          <Link
            href="/tournaments"
            prefetch={false}
            className="text-xs font-semibold text-[#C4A8FF] hover:text-white"
          >
            All Tournaments →
          </Link>
        </div>

        {data.gameCards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#111115] p-10 text-center text-white/70">
            <Trophy className="mx-auto h-9 w-9 text-white/30" aria-hidden="true" />
            <p className="mt-3 font-heading text-lg font-bold text-white">
              No EWC {data.seasonYear} tournaments tagged yet
            </p>
            <p className="mt-1 text-sm text-white/60">
              Tag any tournament with seriesSlug = &ldquo;ewc&rdquo; in CMS or MCP (`tag_ewc_tournament`) and it will automatically appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {data.gameCards.map((g) => (
              <Link
                key={g.tournamentId}
                href={`/ewc/${encodeURIComponent(g.gameSlug)}?year=${g.seasonYear}`}
                prefetch={false}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-4 text-white transition hover:-translate-y-0.5 hover:border-amber-400/60"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-transparent p-1">
                        <Media
                          src={g.gameLogoUrl}
                          alt={g.gameName}
                          fallbackText={g.gameShortName}
                          className="h-full w-full"
                          imgClassName="h-full w-full object-contain"
                          rounded="none"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] font-bold text-amber-300 uppercase">
                          {g.gameShortName}
                        </p>
                        <h3 className="truncate font-heading text-base font-extrabold text-white group-hover:text-amber-200">
                          {g.tournamentName}
                        </h3>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-white/45 group-hover:text-amber-300" />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-mono font-bold text-amber-200">
                      {formatPrizePool(g.prizePoolInr, g.prizePoolUsd) ?? 'Prize TBD'}
                    </p>
                    <p className="text-[11px] text-white/55">
                      {formatDateRange(g.startsAt, g.endsAt) ?? `${g.teamsCount} Teams`}
                    </p>
                  </div>
                  <StatusPill status={g.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* OFFICIAL POINTS SYSTEM & ELIGIBILITY RULES */}
      <section aria-label="Club Championship rules" className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-amber-300 uppercase">
              Official Club Championship Rules
            </p>
            <h2 className="mt-0.5 font-heading text-lg font-extrabold text-white sm:text-xl">
              Points System &amp; Title Eligibility
            </h2>
          </div>
          <p className="max-w-xl text-xs text-white/65">
            To win the overall Club Championship, an org must <span className="font-semibold text-white">win at least 1 individual game title</span> and finish <span className="font-semibold text-white">Top 8 in 2+ events</span>. Multiple rosters in one game only score their highest finish.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
          {data.pointsFormula.map((tier, idx) => (
            <div
              key={tier.label}
              className={`rounded-xl border px-2 py-2.5 text-center ${
                idx === 0
                  ? 'border-amber-400/45 bg-amber-500/15'
                  : idx < 3
                    ? 'border-white/20 bg-white/[0.06]'
                    : 'border-white/10 bg-white/[0.03]'
              }`}
            >
              <p className="font-mono text-[10px] font-bold text-white/60 uppercase">{tier.label}</p>
              <p className={`mt-0.5 font-mono text-sm font-extrabold tabular-nums ${idx === 0 ? 'text-amber-300' : 'text-white'}`}>
                {tier.points.toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* OFFICIAL PARTNER CLUBS */}
      {data.partnerClubs.length > 0 && (
        <section aria-label="EWC Partner Clubs" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
              Partner Clubs <span className="font-mono text-sm font-semibold text-amber-300">({data.partnerClubs.length})</span>
            </h2>
            <span className="font-mono text-[10px] font-semibold text-white/55 uppercase">
              Qualification still required per title
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
            {data.partnerClubs.map((club) => (
              <Link
                key={club.id}
                href={`/orgs/${club.slug}`}
                prefetch={false}
                className="flex items-center gap-2.5 rounded-xl border border-amber-400/20 bg-[#111115] px-3 py-2.5 transition hover:border-amber-400/60"
              >
                <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-[#141024] p-1">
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
                  <p className="truncate text-xs font-bold text-white">{club.name}</p>
                  <p className="truncate font-mono text-[9px] text-amber-300/80 uppercase">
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
        <section aria-label="Club Championship leaderboard" className="space-y-3">
          <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
            Club Championship Standings
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111115] text-white">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Club</th>
                  <th className="px-4 py-3 text-right">Titles</th>
                  <th className="px-4 py-3 text-right">Top 8s</th>
                  <th className="px-4 py-3 text-right">Wins</th>
                  <th className="px-4 py-3 text-right">Podiums</th>
                  <th className="px-4 py-3 text-right">Prize</th>
                  <th className="px-4 py-3 text-right text-amber-300">Club Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {data.clubLeaderboard.slice(0, 25).map((row) => (
                  <tr
                    key={row.orgId}
                    className={
                      row.rank === 1
                        ? 'bg-gradient-to-r from-amber-500/20 to-transparent'
                        : row.rank === 2
                          ? 'bg-gradient-to-r from-slate-300/12 to-transparent'
                          : row.rank === 3
                            ? 'bg-gradient-to-r from-orange-500/15 to-transparent'
                            : 'hover:bg-white/[0.03]'
                    }
                  >
                    <td className="px-4 py-3 font-mono font-extrabold text-white/70">
                      #{row.rank}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/orgs/${row.orgSlug}`}
                        prefetch={false}
                        className="flex items-center gap-2.5 font-heading font-bold text-white hover:text-amber-200"
                      >
                        <div className="h-7 w-7 shrink-0 overflow-hidden rounded-md border border-white/[0.08] bg-[#120926] p-0.5">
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
                            <span className="rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-300 uppercase">
                              Partner
                            </span>
                          )}
                          {row.eligibleForOverallTitle && (
                            <span className="rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300 uppercase">
                              Title Eligible
                            </span>
                          )}
                          {!row.eligibleForOverallTitle && row.eligibleForClubPrize && (
                            <span className="rounded border border-sky-400/35 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-sky-200 uppercase">
                              Prize Eligible
                            </span>
                          )}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-white/70">
                      {row.titlesEntered}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-white/75">
                      {row.top8Count}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-300">
                      {row.wins}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-white/75">
                      {row.podiums}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-white/80">
                      {formatPrizePool(row.prizeWonInr, row.prizeWonUsd) ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-base font-extrabold tabular-nums text-amber-300">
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
        <section aria-label="Cross-game EWC schedule" className="space-y-3">
          <h2 className="flex items-center gap-2 font-heading text-xl font-extrabold text-white">
            <Radio className="h-5 w-5 text-rose-400" aria-hidden="true" />
            Live &amp; Upcoming Matches
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.liveMatches.map((m) => (
              <Link
                key={m.id}
                href={`/ewc/${encodeURIComponent(m.gameSlug)}`}
                prefetch={false}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-3.5 text-white transition hover:border-amber-400/50"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                    {m.gameName}
                  </p>
                  <p className="truncate text-sm font-bold text-white">{m.title}</p>
                </div>
                <StatusPill status={m.status} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
