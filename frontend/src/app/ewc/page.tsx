import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import {
  Award,
  CheckCircle2,
  Crown,
  GitBranch,
  Globe2,
  Layers,
  Radio,
  ShieldCheck,
  Target,
  Trophy,
} from 'lucide-react'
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
    'Club Championship standings, every EWC game tournament, format & bracket explainer, prize pools, qualified orgs, and live schedules.',
  path: '/ewc',
})

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Qualification & Invites',
    desc: 'Top rosters qualify via regional circuits, open qualifiers, and global ranking cutoffs. Partner Clubs receive program support, never automatic playoff spots.',
    icon: Globe2,
  },
  {
    step: '02',
    title: 'Group Stage / Swiss',
    desc: 'Most 1v1 and team titles open in double-elimination groups or Swiss brackets to seed the playoff bracket. Battle Royale titles run lobby elimination stages.',
    icon: Layers,
  },
  {
    step: '03',
    title: 'Knockout Playoffs',
    desc: 'Advancing teams enter single-elimination Quarterfinals, Semifinals, and Grand Finals in Riyadh to crown each game’s standalone champion.',
    icon: GitBranch,
  },
  {
    step: '04',
    title: 'Club Championship',
    desc: 'Top-8 finishes across every game award cross-title Club Points. Clubs combine results across all titles to compete for the overall Club Trophy.',
    icon: Trophy,
  },
] as const

export default async function EwcHubPage({
  searchParams,
}: {
  searchParams?: Promise<{ year?: string }>
}) {
  const params = (await searchParams) ?? {}
  const year = params.year ? Number(params.year) : undefined
  const data = await getEwcHubData(Number.isFinite(year) ? year : undefined)
  const maxPoints = Math.max(1, ...data.pointsFormula.map((t) => t.points))

  return (
    <div className="min-h-screen w-full bg-[#07060B] pb-16 text-white">
      <div className="mx-auto w-full max-w-[1600px] space-y-8 px-3.5 pt-4 sm:px-6 sm:pt-5 lg:px-8">
        <div className="[&_a]:text-[#A1A1AA] [&_a:hover]:text-white [&_span]:text-zinc-300">
          <Breadcrumbs items={[{ label: 'Esports World Cup' }]} />
        </div>

        {/* RESTRAINED EDITORIAL CHAMPIONSHIP HERO */}
        <header className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0B0B10] text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/ewc-hero-banner.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07060B] via-[#07060B]/85 to-[#07060B]/30"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07060B] via-transparent to-[#07060B]/35"
          />

          <div className="relative z-10 p-5 sm:p-8 lg:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                {/* Clean Official EWC Wordmark Lockup */}
                <div className="flex flex-wrap items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/ewc-nav.webp"
                    alt="Esports World Cup"
                    className="h-4 w-auto object-contain sm:h-5"
                  />
                  <span className="h-3.5 w-px bg-white/20" aria-hidden="true" />
                  <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-zinc-300 uppercase">
                    Riyadh · Season {data.seasonYear}
                  </span>
                </div>

                <h1 className="mt-4 font-heading text-3xl font-black tracking-tight text-white uppercase sm:text-5xl lg:text-6xl">
                  Esports World Cup
                </h1>
                <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  Every game tournament, Club Championship standings, bracket formats, prize pools, and eligibility rules tracked in one clean editorial hub.
                </p>
              </div>

              {data.availableYears.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {data.availableYears.map((y) => (
                    <Link
                      key={y}
                      href={`/ewc?year=${y}`}
                      prefetch={false}
                      className={`inline-flex items-center rounded-xl border px-4 py-2 font-mono text-xs font-bold tracking-wider transition ${
                        y === data.seasonYear
                          ? 'border-white bg-white text-[#07060B]'
                          : 'border-white/[0.14] bg-black/50 text-zinc-300 hover:border-white/35 hover:text-white'
                      }`}
                    >
                      {y}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Clean Neutral KPI Strip */}
            <div className="mt-8 grid grid-cols-2 gap-2.5 border-t border-white/[0.1] pt-6 sm:grid-cols-3 lg:grid-cols-5">
              <div className="rounded-xl border border-white/[0.08] bg-black/55 px-4 py-3 backdrop-blur-sm">
                <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                  Game Titles
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-white tabular-nums">
                  {data.totals.games}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-black/55 px-4 py-3 backdrop-blur-sm">
                <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                  Games Prize Pool
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-white tabular-nums">
                  {formatPrizePool(data.totals.gamesPrizeInr, data.totals.gamesPrizeUsd) ?? 'TBD'}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-black/55 px-4 py-3 backdrop-blur-sm">
                <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                  Club Championship
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-zinc-100 tabular-nums">
                  {formatPrizePool(data.totals.clubChampionshipPrizeInr, data.totals.clubChampionshipPrizeUsd) ?? 'TBD'}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.16] bg-[#14141B]/90 px-4 py-3 backdrop-blur-sm">
                <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-amber-300/90 uppercase">
                  Combined Total
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-amber-200 tabular-nums">
                  {formatPrizePool(data.totals.prizeInr, data.totals.prizeUsd) ?? 'TBD'}
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-white/[0.08] bg-black/55 px-4 py-3 backdrop-blur-sm sm:col-span-1">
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
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Official Lineup · Season {data.seasonYear}
              </p>
              <h2 className="mt-0.5 font-heading text-2xl font-black tracking-tight text-white uppercase sm:text-3xl">
                EWC {data.seasonYear} Games
              </h2>
            </div>
            <Link
              href="/tournaments"
              prefetch={false}
              className="inline-flex items-center rounded-xl border border-white/[0.1] bg-[#111115] px-3.5 py-2 font-mono text-[11px] font-bold text-zinc-200 uppercase transition hover:border-white/25 hover:text-white"
            >
              All Tournaments →
            </Link>
          </div>

          {data.gameCards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#101014] p-12 text-center text-white">
              <Trophy className="mx-auto h-10 w-10 text-zinc-600" aria-hidden="true" />
              <p className="mt-3 font-heading text-lg font-black text-white uppercase">
                No EWC {data.seasonYear} tournaments tagged yet
              </p>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                Tag any tournament with <span className="font-mono text-zinc-200">seriesSlug = &quot;ewc&quot;</span> in the CMS to feature it here automatically.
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

        {/* HOW EWC WORKS + VISUAL BRACKET ILLUSTRATION */}
        <section aria-label="How EWC works" className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* 4-Step Championship Flow */}
          <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#101014] p-5 sm:p-6 xl:col-span-7">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Tournament Structure
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                How the Esports World Cup Works
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {HOW_IT_WORKS_STEPS.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.step}
                    className="rounded-xl border border-white/[0.07] bg-[#0B0B0F] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-black text-zinc-500">
                        {item.step}
                      </span>
                      <Icon className="h-4 w-4 text-zinc-300" aria-hidden="true" />
                    </div>
                    <h3 className="mt-2.5 font-heading text-sm font-black tracking-tight text-white uppercase">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
                      {item.desc}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Visual Championship Bracket Diagram */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#101014] p-5 sm:p-6 xl:col-span-5">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Typical Playoff Flow
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                Knockout Bracket Path
              </h2>
              <p className="mt-1 text-xs text-[#9CA3AF]">
                Visual guide to how group winners advance through single-elimination playoffs toward Club Championship points.
              </p>
            </div>

            {/* Clean Editorial Bracket SVG */}
            <div className="mt-5 rounded-xl border border-white/[0.07] bg-[#0B0B0F] p-4">
              <div className="mb-3 grid grid-cols-3 text-center font-mono text-[9px] font-bold tracking-wider text-zinc-500 uppercase">
                <span>Quarterfinals</span>
                <span>Semifinals</span>
                <span className="text-amber-300/90">Grand Final</span>
              </div>

              <svg
                viewBox="0 0 420 190"
                className="h-auto w-full"
                role="img"
                aria-label="Playoff bracket progression from Quarterfinals to Semifinals and Grand Final"
              >
                {/* Connector Lines */}
                <path d="M116 26 H140 V54 H158" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" />
                <path d="M116 82 H140 V54" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" />
                <path d="M116 116 H140 V144 H158" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" />
                <path d="M116 168 H140 V144" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" />

                <path d="M262 54 H284 V99 H300" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
                <path d="M262 144 H284 V99" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />

                {/* Quarterfinal Nodes */}
                {[
                  { y: 12, label: 'QF 1 · Group A1' },
                  { y: 68, label: 'QF 2 · Group B2' },
                  { y: 102, label: 'QF 3 · Group C1' },
                  { y: 154, label: 'QF 4 · Group D2' },
                ].map((n) => (
                  <g key={n.label}>
                    <rect x="4" y={n.y} width="112" height="28" rx="6" fill="#15151C" stroke="rgba(255,255,255,0.1)" />
                    <text x="60" y={n.y + 18} textAnchor="middle" fill="#D4D4D8" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                      {n.label}
                    </text>
                  </g>
                ))}

                {/* Semifinal Nodes */}
                {[
                  { y: 40, label: 'SF 1 · Top 4' },
                  { y: 130, label: 'SF 2 · Top 4' },
                ].map((n) => (
                  <g key={n.label}>
                    <rect x="158" y={n.y} width="104" height="28" rx="6" fill="#181822" stroke="rgba(255,255,255,0.16)" />
                    <text x="210" y={n.y + 18} textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                      {n.label}
                    </text>
                  </g>
                ))}

                {/* Grand Final Node */}
                <rect x="300" y="76" width="116" height="46" rx="8" fill="#1B1914" stroke="rgba(245,200,75,0.55)" strokeWidth="1.5" />
                <text x="358" y="96" textAnchor="middle" fill="#FDE68A" fontSize="10" fontFamily="monospace" fontWeight="800">
                  CHAMPION
                </text>
                <text x="358" y="111" textAnchor="middle" fill="#A1A1AA" fontSize="8.5" fontFamily="monospace">
                  +1,000 Club Pts
                </text>
              </svg>
            </div>

            <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-mono text-zinc-400">
              <span className="rounded-md border border-white/[0.08] bg-[#0B0B0F] px-2.5 py-1">
                1v1 / Team Games: Groups → Single-Elim
              </span>
              <span className="rounded-md border border-white/[0.08] bg-[#0B0B0F] px-2.5 py-1">
                Battle Royale: Lobbies → Grand Finals Points
              </span>
            </div>
          </div>
        </section>

        {/* POINTS SYSTEM & TITLE ELIGIBILITY — BETTER EDITORIAL CARDS */}
        <section aria-label="Club Championship rules" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                Scoring &amp; Rules
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                Points System &amp; Title Eligibility
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* 3 Clear Eligibility Rule Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
              {[
                {
                  title: 'Win At Least 1 Game Title',
                  desc: 'To be crowned overall Club Champion, an organization must finish 1st in at least one individual EWC tournament.',
                  icon: Crown,
                },
                {
                  title: 'Top 8 in 2+ Events',
                  desc: 'Clubs must record at least two Top-8 finishes across separate games to qualify for overall Club Championship prize tiers.',
                  icon: Target,
                },
                {
                  title: 'Best Roster Counts Only',
                  desc: 'If an organization fields multiple squads in the same game, only their highest-placing roster earns Club Points.',
                  icon: CheckCircle2,
                },
              ].map((rule) => {
                const Icon = rule.icon
                return (
                  <div
                    key={rule.title}
                    className="flex items-start gap-3.5 rounded-2xl border border-white/[0.08] bg-[#101014] p-4"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#16161D] text-zinc-200">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-heading text-sm font-black tracking-tight text-white uppercase">
                        {rule.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
                        {rule.desc}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Proportional Points Ladder Card */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#101014] p-5 sm:p-6 lg:col-span-7">
              <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] pb-3.5">
                <div>
                  <h3 className="font-heading text-base font-black tracking-tight text-white uppercase">
                    Club Points Per Placement
                  </h3>
                  <p className="mt-0.5 text-xs text-[#9CA3AF]">
                    Standard point award for Top-8 finishes in each championship title.
                  </p>
                </div>
                <span className="font-mono text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                  1st – 8th
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {data.pointsFormula.map((tier, idx) => {
                  const pct = Math.max(4, Math.round((tier.points / maxPoints) * 100))
                  return (
                    <div key={tier.label} className="grid grid-cols-[54px_1fr_72px] items-center gap-3">
                      <span
                        className={`inline-flex h-7 items-center justify-center rounded-md font-mono text-[11px] font-black uppercase ${
                          idx === 0
                            ? 'bg-amber-300 text-[#07060B]'
                            : idx === 1
                              ? 'bg-zinc-200 text-[#07060B]'
                              : idx === 2
                                ? 'bg-orange-400 text-[#07060B]'
                                : 'bg-[#16161D] text-zinc-400'
                        }`}
                      >
                        {tier.label}
                      </span>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className={`h-full rounded-full ${
                            idx === 0
                              ? 'bg-amber-300'
                              : idx === 1
                                ? 'bg-zinc-200'
                                : idx === 2
                                  ? 'bg-orange-400'
                                  : 'bg-zinc-500/70'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-right font-mono text-sm font-black text-white tabular-nums">
                        {tier.points.toLocaleString()}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* OFFICIAL PARTNER CLUBS */}
        {data.partnerClubs.length > 0 && (
          <section aria-label="EWC Partner Clubs" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Foundation Program
                </p>
                <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                  Partner Clubs{' '}
                  <span className="font-mono text-base font-bold text-zinc-400">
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
                  className="group flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#101014] px-3 py-2.5 transition hover:border-white/25 hover:bg-[#15151C]"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center">
                    <Media
                      src={club.logoUrl}
                      alt={club.name}
                      fallbackText={club.shortCode}
                      className="h-full w-full bg-transparent"
                      imgClassName="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
                      rounded="none"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-heading text-xs font-black tracking-tight text-white uppercase group-hover:text-zinc-200">
                      {club.name}
                    </p>
                    <p className="truncate font-mono text-[9px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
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
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                Live Standings
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                Club Championship Standings
              </h2>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#101014] text-white">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead className="border-b border-white/[0.08] bg-[#14141B] font-mono text-[10px] font-bold tracking-[0.14em] text-[#9CA3AF] uppercase">
                  <tr>
                    <th className="px-4 py-3.5">#</th>
                    <th className="px-4 py-3.5">Club</th>
                    <th className="px-4 py-3.5 text-right">Titles</th>
                    <th className="px-4 py-3.5 text-right">Top 8s</th>
                    <th className="px-4 py-3.5 text-right">Wins</th>
                    <th className="px-4 py-3.5 text-right">Podiums</th>
                    <th className="px-4 py-3.5 text-right">Prize</th>
                    <th className="px-4 py-3.5 text-right text-white">Club Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {data.clubLeaderboard.slice(0, 25).map((row) => (
                    <tr
                      key={row.orgId}
                      className={`transition ${
                        row.rank === 1
                          ? 'bg-gradient-to-r from-amber-300/[0.09] to-transparent'
                          : row.rank === 2
                            ? 'bg-gradient-to-r from-zinc-200/[0.07] to-transparent'
                            : row.rank === 3
                              ? 'bg-gradient-to-r from-orange-400/[0.07] to-transparent'
                              : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <td className="px-4 py-3.5 font-mono font-black">
                        <span
                          className={`inline-flex h-6 min-w-[28px] items-center justify-center rounded-md px-1.5 text-xs tabular-nums ${
                            row.rank === 1
                              ? 'bg-amber-300 text-[#07060B]'
                              : row.rank === 2
                                ? 'bg-zinc-200 text-[#07060B]'
                                : row.rank === 3
                                  ? 'bg-orange-400 text-[#07060B]'
                                  : 'bg-[#16161D] text-zinc-400'
                          }`}
                        >
                          {row.rank}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/orgs/${row.orgSlug}`}
                          prefetch={false}
                          className="flex items-center gap-2.5 font-heading font-black tracking-tight text-white uppercase hover:text-zinc-200"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center">
                            <Media
                              src={row.orgLogoUrl}
                              alt={row.orgName}
                              fallbackText={row.orgShortCode}
                              className="h-full w-full bg-transparent"
                              imgClassName="h-full w-full object-contain"
                              rounded="none"
                            />
                          </div>
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span>{row.orgName}</span>
                            {row.isPartnerClub && (
                              <span className="rounded-md border border-white/[0.12] bg-[#16161D] px-1.5 py-0.5 font-mono text-[9px] font-bold text-zinc-300 uppercase">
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
                      <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums text-white">
                        {row.wins}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-zinc-300">
                        {row.podiums}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-zinc-200">
                        {formatPrizePool(row.prizeWonInr, row.prizeWonUsd) ?? '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-base font-black tabular-nums text-white">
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
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#101014] p-4 text-white transition hover:border-white/25 hover:bg-[#15151C]"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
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
