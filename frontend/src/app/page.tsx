import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react'
import {
  cachedShellData,
  cachedHomeSections,
  cachedTournamentsList,
  cachedPublishedArticles,
  cachedTeamRankings,
  cachedPlayerRankings,
  cachedTransfersList,
  cachedTeamsList,
  cachedOrgsList,
  cachedPlayersList,
  cachedCreatorsList,
} from '@/lib/cache'
import { HeroSearchButton } from '@/components/home/HeroSearchButton'
import { PowerIndexCard } from '@/components/home/PowerIndexCard'
import {
  BroadcastSignalMark,
  RosterCrosshairMark,
  CodexBlueprintMark,
  CompareVersusMark,
  RostermaniaVectorMark,
} from '@/components/home/EditorialMarks'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { formatDateShort } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'
import { tournamentProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 60

function OrgBadge({
  name,
  logoUrl,
  size = 'md',
}: {
  name: string
  logoUrl?: string | null
  size?: 'sm' | 'md' | 'lg'
}) {
  const dims =
    size === 'sm'
      ? 'h-6 w-6 rounded-md text-[9px]'
      : size === 'lg'
        ? 'h-11 w-11 rounded-xl text-xs'
        : 'h-9 w-9 rounded-lg text-[10px]'

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()

  if (logoUrl) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden border border-[#E2DAF2] bg-white p-1 ${dims}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl}
          alt={name}
          className="h-full w-full object-contain"
        />
      </span>
    )
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center border border-[#DDD2F7] bg-[#F3EEFC] font-mono font-bold text-[#5B2FA3] ${dims}`}
    >
      {initials || 'ET'}
    </span>
  )
}

const PREVIEW_TOURNAMENTS = [
  {
    id: 'preview-bmps',
    slug: '',
    gameSlug: 'bgmi',
    name: 'Battlegrounds Mobile India Pro Series 2026',
    shortName: 'BMPS 2026',
    tier: 'S-Tier',
    status: 'live' as const,
    formatSummary: '16-Squad Grand Finals · 18 Matches · Erangel / Miramar / Sanhok',
    startsAt: new Date().toISOString(),
    bannerUrl: '/Neon Esports Championship Arena.png',
    logoUrl: '/logo.png',
    standings: [
      { rank: 1, teamId: 'p1', teamName: 'S8UL Esports', teamTag: 'S8UL', teamLogoUrl: null as string | null, matchesPlayed: 18, totalPoints: 180, elimPoints: 112, placementPoints: 68, bonusPoints: 0, wwcd: 4, lastMatchPoints: 23, lastMatchLabel: 'M18' },
      { rank: 2, teamId: 'p2', teamName: 'GodLike Esports', teamTag: 'GODL', teamLogoUrl: null as string | null, matchesPlayed: 18, totalPoints: 159, elimPoints: 98, placementPoints: 61, bonusPoints: 0, wwcd: 3, lastMatchPoints: 16, lastMatchLabel: 'M18' },
      { rank: 3, teamId: 'p3', teamName: 'Orangutan', teamTag: 'OG', teamLogoUrl: null as string | null, matchesPlayed: 18, totalPoints: 148, elimPoints: 91, placementPoints: 57, bonusPoints: 0, wwcd: 2, lastMatchPoints: 14, lastMatchLabel: 'M18' },
    ],
    isPreview: true,
  },
  {
    id: 'preview-vct',
    slug: '',
    gameSlug: 'valorant',
    name: 'VALORANT Challengers South Asia Split 2',
    shortName: 'VCL SA',
    tier: 'A-Tier',
    status: 'live' as const,
    formatSummary: 'Double-Elimination Playoffs · Bo3 / Bo5 LAN',
    startsAt: new Date().toISOString(),
    bannerUrl: null,
    logoUrl: null,
    standings: [
      { rank: 1, teamId: 'p4', teamName: 'Orangutan', teamTag: 'OG', teamLogoUrl: null as string | null, matchesPlayed: 5, totalPoints: 2, elimPoints: 0, placementPoints: 0, bonusPoints: 0, wwcd: 0, lastMatchPoints: null, lastMatchLabel: null },
    ],
    isPreview: true,
  },
  {
    id: 'preview-bgis',
    slug: '',
    gameSlug: 'bgmi',
    name: 'BGIS 2026 International Showdown',
    shortName: 'BGIS 2026',
    tier: 'S-Tier',
    status: 'upcoming' as const,
    formatSummary: 'LAN Arena Finals · ₹2,00,00,000 Prize Pool',
    startsAt: new Date(Date.now() + 5 * 86400_000).toISOString(),
    bannerUrl: null,
    logoUrl: null,
    standings: [],
    isPreview: true,
  },
]

const PREVIEW_RANKINGS = [
  { rank: 1, teamId: 'prev-1', teamSlug: '', teamName: 'S8UL Esports', teamTag: 'S8UL', points: 1480 },
  { rank: 2, teamId: 'prev-2', teamSlug: '', teamName: 'GodLike Esports', teamTag: 'GODL', points: 1365 },
  { rank: 3, teamId: 'prev-3', teamSlug: '', teamName: 'Orangutan', teamTag: 'OG', points: 1240 },
  { rank: 4, teamId: 'prev-4', teamSlug: '', teamName: 'Team XSpark', teamTag: 'TX', points: 1120 },
  { rank: 5, teamId: 'prev-5', teamSlug: '', teamName: 'Revenant Esports', teamTag: 'RNT', points: 995 },
]

const PREVIEW_FRAGGERS = [
  { rank: 1, playerId: 'prev-p1', playerSlug: '', ign: 'Akop', teamName: 'Orangutan', elims: 171, matchesPlayed: 32 },
  { rank: 2, playerId: 'prev-p2', playerSlug: '', ign: 'Jonathan', teamName: 'GodLike Esports', elims: 158, matchesPlayed: 30 },
  { rank: 3, playerId: 'prev-p3', playerSlug: '', ign: 'Goblin', teamName: 'S8UL Esports', elims: 149, matchesPlayed: 29 },
  { rank: 4, playerId: 'prev-p4', playerSlug: '', ign: 'Spower', teamName: 'GodLike Esports', elims: 141, matchesPlayed: 28 },
  { rank: 5, playerId: 'prev-p5', playerSlug: '', ign: 'TraceGod', teamName: 'Revenant Esports', elims: 134, matchesPlayed: 27 },
]

const PREVIEW_TRANSFERS = [
  {
    id: 'prev-tr-1',
    gameSlug: 'bgmi',
    playerIgn: 'Jonathan',
    playerSlug: '',
    fromTeamName: 'Entity Gaming',
    toTeamName: 'GodLike Esports',
    credibility: 'Confirmed',
  },
  {
    id: 'prev-tr-2',
    gameSlug: 'bgmi',
    playerIgn: 'Goblin',
    playerSlug: '',
    fromTeamName: 'Team Soul',
    toTeamName: 'S8UL Esports',
    credibility: 'Official',
  },
  {
    id: 'prev-tr-3',
    gameSlug: 'mlbb',
    playerIgn: 'Bennyqt',
    playerSlug: '',
    fromTeamName: 'ONIC Esports',
    toTeamName: 'S8UL Esports (Loan)',
    credibility: 'Loan',
  },
  {
    id: 'prev-tr-4',
    gameSlug: 'bgmi',
    playerIgn: 'Mavi',
    playerSlug: '',
    fromTeamName: 'Global Esports',
    toTeamName: 'Free Agent',
    credibility: 'Rumor',
  },
]

const PREVIEW_ARTICLES = [
  {
    id: 'prev-art-1',
    slug: '',
    title: 'Inside the Zone: How India’s Top IGLs Read Endgame Circles in 2026',
    excerpt:
      'A plain-language tactical breakdown of late-game rotations, vehicle splits, and utility timing across S-Tier lobbies.',
    coverImageUrl: '/Esports Arena Collage Banner.png',
    category: 'Tactics',
    publishedAt: new Date().toISOString(),
  },
  {
    id: 'prev-art-2',
    slug: '',
    title: 'Rostermania Report: Loan Deals & Dual-Org Contracts Explained',
    excerpt: 'How multi-game organizations structure loan spells across BGMI and MLBB.',
    coverImageUrl: null,
    category: 'Rostermania',
    publishedAt: new Date().toISOString(),
  },
  {
    id: 'prev-art-3',
    slug: '',
    title: 'ET India Power Ranking Methodology: Points, LAN Weighting & Consistency',
    excerpt: 'Why S-Tier LAN placements carry double weight in the monthly leaderboard.',
    coverImageUrl: null,
    category: 'Rankings',
    publishedAt: new Date().toISOString(),
  },
]

export default async function HomePage() {
  const [shell, homeSections, tournaments, articles, transfers, teams, orgs, players, creators] =
    await Promise.all([
      cachedShellData(),
      cachedHomeSections(),
      cachedTournamentsList(),
      cachedPublishedArticles(),
      cachedTransfersList(),
      cachedTeamsList(),
      cachedOrgsList(),
      cachedPlayersList(),
      cachedCreatorsList(),
    ])

  // Prefer 'bgmi' as default India Power Index hub (never 'pu')
  const defaultGameSlug =
    shell.games.find((g) => g.slug === 'bgmi')?.slug ??
    shell.games[0]?.slug ??
    'bgmi'

  const [rankings, playerRankings] = await Promise.all([
    cachedTeamRankings(defaultGameSlug),
    cachedPlayerRankings(defaultGameSlug),
  ])

  // Build team/org logo lookup map so Power Rankings & Rostermania always show real org logos
  const logoByTeamId = new Map<string, string>()
  const logoByName = new Map<string, string>()
  for (const org of orgs) {
    if (org.logoUrl) {
      logoByName.set(org.name.toLowerCase(), org.logoUrl)
      if (org.shortCode) logoByName.set(org.shortCode.toLowerCase(), org.logoUrl)
    }
  }
  for (const t of teams) {
    if (t.logoUrl) {
      logoByTeamId.set(t.id, t.logoUrl)
      logoByName.set(t.name.toLowerCase(), t.logoUrl)
      if (t.tag) logoByName.set(t.tag.toLowerCase(), t.logoUrl)
    }
  }
  const resolveLogo = (teamName?: string | null, teamId?: string | null) => {
    if (teamId && logoByTeamId.has(teamId)) return logoByTeamId.get(teamId) ?? null
    if (!teamName) return null
    const clean = teamName.replace(/\s*\(.*?\)\s*/g, '').trim().toLowerCase()
    return logoByName.get(clean) ?? logoByName.get(teamName.toLowerCase()) ?? null
  }

  // Featured games (clean emblem display)
  const featuredGames = shell.games.slice(0, 8)

  // Tournaments (real or preview fallback)
  const liveTournaments = tournaments.filter((t) => t.status === 'live').slice(0, 4)
  const upcomingTournaments = tournaments
    .filter((t) => t.status === 'upcoming')
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 4)
  const realSpotlight =
    liveTournaments.length > 0 ? liveTournaments : upcomingTournaments

  const usingPreviewTournaments = realSpotlight.length === 0
  const spotlightTournaments = usingPreviewTournaments
    ? PREVIEW_TOURNAMENTS
    : realSpotlight.map((t) => ({ ...t, isPreview: false }))

  const spotlightSorted = [...spotlightTournaments].sort((a, b) => {
    const aHas = (a.standings?.length ?? 0) > 0 ? 1 : 0
    const bHas = (b.standings?.length ?? 0) > 0 ? 1 : 0
    if (aHas !== bHas) return bHas - aHas
    return 0
  })

  const isLiveSpotlight =
    liveTournaments.length > 0 || usingPreviewTournaments
  const leadTournament = spotlightSorted[0]
  const queueTournaments = spotlightSorted.slice(1, 4)

  // Rankings (real or preview fallback)
  const usingPreviewRankings = rankings.length === 0
  const activeRankings = (usingPreviewRankings ? PREVIEW_RANKINGS : rankings.slice(0, 5)).map(
    (row) => ({
      rank: row.rank,
      teamId: row.teamId,
      teamSlug: row.teamSlug,
      teamName: row.teamName,
      points: row.points,
      logoUrl: resolveLogo(row.teamName, row.teamId),
    })
  )

  const playerTeamById = new Map<string, string | null>()
  for (const pl of players) {
    playerTeamById.set(pl.id, pl.teamName ?? null)
  }

  const usingPreviewFraggers = playerRankings.length === 0
  const activeFraggers = (
    usingPreviewFraggers
      ? PREVIEW_FRAGGERS
      : playerRankings.slice(0, 5).map((p) => ({
          rank: p.rank,
          playerId: p.playerId,
          playerSlug: p.playerSlug,
          ign: p.playerIgn,
          teamName: playerTeamById.get(p.playerId) ?? null,
          elims: p.points,
          matchesPlayed: p.eventsCount,
        }))
  ).map((row) => ({
    ...row,
    teamLogoUrl: resolveLogo(row.teamName),
  }))

  // Rostermania (real or preview fallback)
  const usingPreviewTransfers = transfers.length === 0
  const activeTransfers = usingPreviewTransfers
    ? PREVIEW_TRANSFERS
    : transfers.slice(0, 4)

  // Editorial Stories (real + pad with preview if empty)
  const usingPreviewArticles = articles.length === 0
  const activeArticles = usingPreviewArticles
    ? PREVIEW_ARTICLES
    : articles.slice(0, 4)
  const leadArticle = activeArticles[0] ?? null
  const secondaryArticles = activeArticles.slice(1, 4)

  const knownKeys = new Set([
    'hero',
    'start_here',
    'live_now',
    'pick_a_game',
    'latest_news',
    'top_teams',
    'new_transfers',
    'breaking_featured',
    'breaking_news',
    'featured_tournaments',
    'featured_standings',
    'power_rankings',
    'et_power_rankings',
    'rostermania',
    'rostermania_wire',
  ])
  const knownTitles = new Set([
    'breaking & featured',
    'featured tournament standings',
    'et india power rankings',
    'rostermania wire',
  ])
  const extraSections = homeSections.filter(
    (s) =>
      s.isEnabled &&
      !knownKeys.has(s.sectionKey.toLowerCase()) &&
      !knownTitles.has(s.title.trim().toLowerCase())
  )

  return (
    <div className="relative z-0 min-h-screen pb-8">
      {/* Full-page fixed background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-[#0B0814]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/Moody Purple Esports Arena Background.png"
          alt=""
          className="h-full w-full object-cover object-center opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0814]/50 via-[#120926]/60 to-[#0B0814]/85" />
      </div>
      {/* 1. HERO (Seamlessly blended into the full-page background) */}
      <section
        aria-label="Welcome to EsportsTalks"
        className="relative overflow-hidden pt-28 pb-20 text-white sm:pt-36 sm:pb-24"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/Championship Trophy Arena.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center [mask-image:linear-gradient(to_bottom,black_65%,transparent_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B0814]/55 via-[#120926]/35 to-transparent"
        />
        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-5xl">
              {shell.settings.heroHeadline || 'Esports, explained simply.'}
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed font-medium text-white drop-shadow-sm sm:text-lg">
              {shell.settings.heroSubheadline ||
                'Every player, team, tournament and rank in one place, with plain-language summaries.'}
            </p>
            <HeroSearchButton />
          </div>
        </div>
      </section>

      {/* 2. MATCHDAY LIVE SCOREBOARD & TOURNAMENT DESK (Unified Light + Purple Theme) */}
      <section
        aria-label="Matchday Live"
        className="mx-auto max-w-[1240px] px-4 pt-10 sm:px-6 sm:pt-12"
      >
        <div>
          {/* Header Row (Frosted glass over unified full-page background) */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#0B0814]/55 p-5 text-white shadow-md backdrop-blur-md sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-400/40 bg-rose-500/20 text-rose-300 backdrop-blur-xs">
                <BroadcastSignalMark className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="et-pulse-ring absolute inline-flex h-full w-full rounded-full bg-rose-500" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
                  </span>
                  <span className="font-mono text-[11px] font-bold tracking-widest text-rose-300 uppercase">
                    Matchday Live
                  </span>
                  {usingPreviewTournaments && (
                    <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      PREVIEW
                    </span>
                  )}
                </div>
                <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
                  {isLiveSpotlight ? 'Live Broadcasts & Standings' : 'Upcoming Major Events'}
                </h2>
              </div>
            </div>

            <div className="relative z-10 flex items-center gap-2.5">
              <Link
                href="/live"
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-500"
              >
                Watch Live
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href={`/${defaultGameSlug}/tournaments`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                All Tournaments
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* 2-Column Broadcast Desk: Left = Full 8-Row Standings Board, Right = Top Fraggers + Queue */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.65fr_1fr]">
            {/* Left: Architectural Tournament Standings Board */}
            {leadTournament && (
              <div className="et-card flex flex-col justify-between overflow-hidden bg-white">
                {/* Tournament Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFEAF9] bg-[#FAF8FE] px-5 py-4 sm:px-6">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={leadTournament.status} />
                      <span className="rounded-md bg-[#EDE6FA] px-2 py-0.5 font-mono text-[10px] font-bold text-[#5B2FA3] uppercase">
                        {leadTournament.gameSlug} · {leadTournament.tier}
                      </span>
                      <span className="font-mono text-[11px] text-[#5B5373]">
                        {formatDateShort(leadTournament.startsAt) ?? 'Live'}
                      </span>
                    </div>
                    <Link
                      href={
                        leadTournament.slug
                          ? tournamentProfileHref(leadTournament.gameSlug, leadTournament.slug)
                          : `/${leadTournament.gameSlug}/tournaments`
                      }
                      className="mt-1.5 block truncate font-heading text-lg font-extrabold text-[#190D33] transition-colors hover:text-[#5B2FA3] sm:text-xl"
                    >
                      {leadTournament.name}
                    </Link>
                    {leadTournament.formatSummary && (
                      <p className="mt-0.5 truncate text-xs text-[#5B5373]">
                        {leadTournament.formatSummary}
                      </p>
                    )}
                  </div>

                  <Link
                    href={
                      leadTournament.slug
                        ? tournamentProfileHref(leadTournament.gameSlug, leadTournament.slug)
                        : `/${leadTournament.gameSlug}/tournaments`
                    }
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#190D33] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#5B2FA3]"
                  >
                    Full Standings
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {/* 8-Row Points Table */}
                {leadTournament.standings && leadTournament.standings.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] border-collapse text-left">
                      <thead>
                        <tr className="border-b border-[#EFEAF9] bg-[#190D33] font-mono text-[10px] font-bold tracking-wider text-white/80 uppercase">
                          <th className="py-3 pl-5 pr-2 w-12">#</th>
                          <th className="py-3 px-2">Squad</th>
                          <th className="py-3 px-2 text-center">M</th>
                          <th className="py-3 px-2 text-center">WWCD</th>
                          <th className="py-3 px-2 text-right">Place</th>
                          <th className="py-3 px-2 text-right">Elims</th>
                          <th className="py-3 px-2 text-right">Last</th>
                          <th className="py-3 pl-3 pr-5 text-right bg-[#2B1459] text-white">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFEAF9] text-xs">
                        {leadTournament.standings.slice(0, 8).map((row) => {
                          const maxPts = Math.max(leadTournament.standings[0]?.totalPoints ?? 1, 1)
                          const pct = Math.max(15, Math.round((row.totalPoints / maxPts) * 100))
                          const rankBadge =
                            row.rank === 1
                              ? 'bg-amber-400 text-[#190D33]'
                              : row.rank === 2
                                ? 'bg-slate-200 text-[#190D33]'
                                : row.rank === 3
                                  ? 'bg-amber-200 text-amber-950'
                                  : 'bg-[#F5F2FB] text-[#5B5373]'

                          return (
                            <tr
                              key={`${row.rank}-${row.teamName}`}
                              className="group transition-colors hover:bg-[#FAF8FE]"
                            >
                              <td className="py-2.5 pl-5 pr-2">
                                <span
                                  className={`inline-flex h-6 w-6 items-center justify-center rounded-lg font-mono text-[11px] font-extrabold tabular-nums ${rankBadge}`}
                                >
                                  {row.rank}
                                </span>
                              </td>
                              <td className="py-2.5 px-2">
                                <div className="flex items-center gap-2.5">
                                  <OrgBadge
                                    name={row.teamName}
                                    logoUrl={row.teamLogoUrl || resolveLogo(row.teamName, row.teamId)}
                                    size="sm"
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate font-heading text-xs font-extrabold text-[#190D33] group-hover:text-[#5B2FA3] sm:text-sm">
                                      {row.teamName}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-center font-mono text-[#5B5373] tabular-nums">
                                {row.matchesPlayed}
                              </td>
                              <td className="py-2.5 px-2 text-center font-mono tabular-nums">
                                {row.wwcd > 0 ? (
                                  <span className="inline-flex items-center rounded-md bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800">
                                    {row.wwcd}
                                  </span>
                                ) : (
                                  <span className="text-[#8B82A3]">0</span>
                                )}
                              </td>
                              <td className="py-2.5 px-2 text-right font-mono text-[#5B5373] tabular-nums">
                                {row.placementPoints}
                              </td>
                              <td className="py-2.5 px-2 text-right font-mono font-semibold text-[#190D33] tabular-nums">
                                {row.elimPoints}
                              </td>
                              <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                                {row.lastMatchPoints !== null ? (
                                  <span
                                    className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${
                                      row.lastMatchPoints >= 15
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-[#F5F2FB] text-[#5B5373]'
                                    }`}
                                  >
                                    +{row.lastMatchPoints}
                                  </span>
                                ) : (
                                  <span className="text-[#8B82A3]">—</span>
                                )}
                              </td>
                              <td className="bg-[#FAF8FE] py-2.5 pl-3 pr-5 text-right">
                                <div className="flex flex-col items-end">
                                  <span className="font-mono text-sm font-extrabold text-[#5B2FA3] tabular-nums">
                                    {row.totalPoints}
                                  </span>
                                  <div className="mt-1 h-1 w-14 overflow-hidden rounded-full bg-[#E2DAF2]">
                                    <div
                                      className="h-full rounded-full bg-[#5B2FA3]"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-8 text-center text-sm text-[#5B5373]">
                    Standings will populate once Match 1 concludes.
                  </div>
                )}
              </div>
            )}

            {/* Right Column: Top Fraggers Watch + Other Tournaments Queue */}
            <div className="flex flex-col gap-4">
              {/* Tournament Top Fraggers */}
              <div className="et-card overflow-hidden bg-white p-5">
                <div className="flex items-center justify-between gap-2 border-b border-[#EFEAF9] pb-3">
                  <div>
                    <span className="font-mono text-[10px] font-bold tracking-widest text-[#5B2FA3] uppercase">
                      MVP Watch
                    </span>
                    <h3 className="font-heading text-base font-extrabold text-[#190D33]">
                      Top Fraggers
                    </h3>
                  </div>
                  <Link
                    href={`/${defaultGameSlug}/rankings?board=players`}
                    className="text-xs font-bold text-[#5B2FA3] hover:underline"
                  >
                    Full board →
                  </Link>
                </div>

                <div className="mt-3 divide-y divide-[#EFEAF9]">
                  {activeFraggers.slice(0, 5).map((fr) => (
                    <Link
                      key={fr.playerId}
                      href={
                        fr.playerSlug
                          ? playerProfileHref(defaultGameSlug, fr.playerSlug)
                          : `/${defaultGameSlug}/rankings?board=players`
                      }
                      className="group flex items-center justify-between gap-3 py-2.5 transition hover:px-1"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-extrabold ${
                            fr.rank === 1
                              ? 'bg-amber-400 text-[#190D33]'
                              : 'bg-[#F5F2FB] text-[#5B5373]'
                          }`}
                        >
                          {fr.rank}
                        </span>
                        <OrgBadge
                          name={fr.teamName ?? fr.ign}
                          logoUrl={fr.teamLogoUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-heading text-xs font-extrabold text-[#190D33] group-hover:text-[#5B2FA3]">
                            {fr.ign}
                          </p>
                          <p className="truncate font-mono text-[10px] text-[#5B5373]">
                            {fr.teamName ?? 'Free Agent'}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-[#F3EEFC] px-2 py-1 font-mono text-xs font-extrabold text-[#5B2FA3] tabular-nums">
                        {fr.elims} elims
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Other Live / Upcoming Tournaments */}
              {queueTournaments.slice(0, 2).map((t) => {
                const leader = t.standings?.[0]?.teamName ?? null
                return (
                  <Link
                    key={t.id}
                    href={
                      t.slug
                        ? tournamentProfileHref(t.gameSlug, t.slug)
                        : `/${t.gameSlug}/tournaments`
                    }
                    className="et-surface-interactive group flex items-center gap-3.5 p-3.5"
                  >
                    <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F5F2FB]">
                      <Media
                        src={t.bannerUrl || t.logoUrl}
                        alt={t.name}
                        fallbackText={t.shortName || t.name}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        rounded="none"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <StatusPill status={t.status} />
                        <span className="font-mono text-[10px] font-bold text-[#5B2FA3] uppercase">
                          {t.gameSlug} · {t.tier}
                        </span>
                      </div>
                      <h3 className="mt-1 truncate font-heading text-xs font-extrabold text-[#190D33] group-hover:text-[#5B2FA3]">
                        {t.name}
                      </h3>
                      <p className="mt-0.5 truncate font-mono text-[10px] text-[#5B5373]">
                        {leader
                          ? `Leading: ${leader}`
                          : `Starts ${formatDateShort(t.startsAt) ?? 'Soon'}`}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-[#8B82A3] transition group-hover:text-[#5B2FA3]"
                      aria-hidden="true"
                    />
                  </Link>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 3. CORE TOOLS SPOTLIGHT: Pro Index · Game Codex · Compare Pros */}
      <section
        aria-label="Core EsportsTalks Tools"
        className="mx-auto max-w-[1240px] px-4 pt-12 sm:px-6"
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="font-mono text-xs font-semibold tracking-widest text-[#C4A8FF] uppercase">
              Database &amp; Analysis Tools
            </span>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-white">
              Explore every player, rulebook, and matchup
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Link
            href="/players"
            className="et-surface-interactive group flex flex-col justify-between overflow-hidden bg-white"
          >
            <div>
              <div className="aspect-[3/1] w-full overflow-hidden bg-[#120926]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/card-pro-index.jpg"
                  alt="Pro Index — Players, Orgs & Gear"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5 pb-2">
                <h3 className="font-heading text-lg font-extrabold text-[#190D33] group-hover:text-[#5B2FA3]">
                  Players, Orgs &amp; Gear
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5B5373]">
                  Search verified pro careers, active org contracts, loan spells, and sensitivity setups.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-5 pt-2 pb-4 text-xs font-bold text-[#5B2FA3]">
              Open Pro Index
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </div>
          </Link>

          <Link
            href={`/${defaultGameSlug}/codex`}
            className="et-surface-interactive group flex flex-col justify-between overflow-hidden bg-white"
          >
            <div>
              <div className="aspect-[3/1] w-full overflow-hidden bg-[#120926]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/card-game-codex.jpg"
                  alt="Game Codex — Weapons, Maps & Rules"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5 pb-2">
                <h3 className="font-heading text-lg font-extrabold text-[#190D33] group-hover:text-[#5B2FA3]">
                  Weapons, Maps &amp; Rules
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5B5373]">
                  Plain-language encyclopedia of weapons, throwables, agents, maps, and scoring rules.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-5 pt-2 pb-4 text-xs font-bold text-[#5B2FA3]">
              Open Game Codex
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </div>
          </Link>

          <Link
            href={`/${defaultGameSlug}/compare`}
            className="et-surface-interactive group flex flex-col justify-between overflow-hidden bg-white"
          >
            <div>
              <div className="aspect-[3/1] w-full overflow-hidden bg-[#120926]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/card-compare-pros.jpg"
                  alt="Compare Pros — Head-to-Head Player Lab"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5 pb-2">
                <h3 className="font-heading text-lg font-extrabold text-[#190D33] group-hover:text-[#5B2FA3]">
                  Head-to-Head Player Lab
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5B5373]">
                  Compare career kills, tournament finishes, roles, and sensitivity settings side-by-side.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-5 pt-2 pb-4 text-xs font-bold text-[#5B2FA3]">
              Compare Players
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </div>
          </Link>
        </div>
      </section>

      {/* 4. CHOOSE YOUR BATTLEGROUND (Clean Square Emblem Cards + /games link) */}
      <section aria-label="Choose your battleground" className="mx-auto max-w-[1240px] px-4 pt-12 sm:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold tracking-widest text-[#C4A8FF] uppercase">
              Game Hubs
            </span>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-white">
              Choose your battleground
            </h2>
          </div>
          <Link
            href="/games"
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white hover:text-[#190D33]"
          >
            Browse all {shell.games.length} games
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredGames.map((g) => (
            <Link
              key={g.id}
              href={`/${g.slug}`}
              className="et-surface-interactive group flex items-center gap-4 p-4"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E2DAF2] bg-[#FAF8FE] p-1.5">
                {g.logoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={g.logoUrl}
                    alt={g.name}
                    className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
                  />
                ) : (
                  <span className="font-mono text-xs font-extrabold text-[#5B2FA3]">
                    {g.shortName || g.slug.toUpperCase()}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <span className="font-mono text-[10px] font-bold tracking-wider text-[#5B2FA3] uppercase">
                  {g.shortName || g.slug}
                </span>
                <h3 className="truncate font-heading text-base font-extrabold text-[#190D33] group-hover:text-[#5B2FA3]">
                  {g.name}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#5B5373]">
                  Tournaments · Rosters · Ranks
                </p>
              </div>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-[#8B82A3] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#5B2FA3]"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* 5. ET INDIA POWER RANKING (with Org Logos) + ROSTERMANIA WIRE */}
      <section
        aria-label="Power rankings and rostermania"
        className="mx-auto max-w-[1240px] px-4 pt-12 sm:px-6"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_1fr]">
          {/* Left: ET India Power Ranking (Squads + Top Fraggers toggle) */}
          <PowerIndexCard
            gameSlug={defaultGameSlug}
            squads={activeRankings}
            fraggers={activeFraggers}
            isPreviewSquads={usingPreviewRankings}
            isPreviewFraggers={usingPreviewFraggers}
          />

          {/* Right: Rostermania Timeline Wire with Org Logos */}
          <div className="et-card overflow-hidden p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3EEFC] text-[#5B2FA3]">
                  <RostermaniaVectorMark className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold tracking-widest text-[#5B2FA3] uppercase">
                      Rostermania Feed
                    </span>
                    {usingPreviewTransfers && (
                      <span className="rounded bg-[#F3EEFC] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#5B2FA3]">
                        PREVIEW
                      </span>
                    )}
                  </div>
                  <h2 className="font-heading text-xl font-extrabold text-[#190D33]">
                    Latest Transfers &amp; Loans
                  </h2>
                </div>
              </div>
              <Link
                href={`/${defaultGameSlug}/transfers`}
                className="text-xs font-bold text-[#5B2FA3] hover:underline"
              >
                All moves →
              </Link>
            </div>

            <div className="relative mt-6 space-y-5 pl-6 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-[2px] before:bg-[#E2DAF2]">
              {activeTransfers.map((tr) => {
                const fromLogo = resolveLogo(tr.fromTeamName)
                const toLogo = resolveLogo(tr.toTeamName)
                return (
                  <div key={tr.id} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 -left-6 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#5B2FA3] shadow-xs"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={
                          tr.playerSlug
                            ? playerProfileHref(tr.gameSlug, tr.playerSlug)
                            : `/${tr.gameSlug}/transfers`
                        }
                        className="truncate font-heading text-sm font-extrabold text-[#190D33] hover:text-[#5B2FA3]"
                      >
                        {tr.playerIgn}
                      </Link>
                      <StatusPill status={tr.credibility} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F2FB] px-2 py-1 font-medium text-[#5B5373]">
                        <OrgBadge
                          name={tr.fromTeamName ?? 'FA'}
                          logoUrl={fromLogo}
                          size="sm"
                        />
                        <span>{tr.fromTeamName ?? 'Free Agent'}</span>
                      </span>
                      <span className="font-mono font-bold text-[#5B2FA3]" aria-hidden="true">
                        ➔
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EDE6FA] px-2 py-1 font-bold text-[#2A1556]">
                        <OrgBadge
                          name={tr.toTeamName ?? 'FA'}
                          logoUrl={toLogo}
                          size="sm"
                        />
                        <span>{tr.toTeamName ?? 'Free Agent'}</span>
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. BREAKING & TOP STORIES (Crisp un-tinted photos, zero color overlay!) */}
      <section
        aria-label="Breaking and top stories"
        className="mx-auto max-w-[1240px] px-4 pt-12 sm:px-6"
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold tracking-widest text-[#C4A8FF] uppercase">
                Breaking &amp; Top Stories
              </span>
              {usingPreviewArticles && (
                <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                  PREVIEW
                </span>
              )}
            </div>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-white">
              Stories &amp; deep dives
            </h2>
          </div>
          <Link
            href="/news"
            className="text-xs font-bold tracking-wide text-[#C4A8FF] uppercase hover:text-white hover:underline"
          >
            All stories →
          </Link>
        </div>

        {leadArticle && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
            {/* Lead Story: Crisp 100% clear image on top, clean editorial block below (no purple wash!) */}
            <Link
              href={leadArticle.slug ? `/news/${leadArticle.slug}` : '/news'}
              className="et-surface-interactive group flex flex-col overflow-hidden bg-white"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#F5F2FB]">
                <Media
                  src={leadArticle.coverImageUrl}
                  alt={leadArticle.title}
                  fallbackText={leadArticle.category}
                  priority
                  className="h-full w-full"
                  imgClassName="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-103"
                  rounded="none"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-md bg-[#5B2FA3] px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
                      {leadArticle.category}
                    </span>
                    {leadArticle.publishedAt && (
                      <span className="font-mono text-xs text-[#5B5373]">
                        {formatDateShort(leadArticle.publishedAt)}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-heading text-xl font-extrabold leading-snug text-[#190D33] transition-colors group-hover:text-[#5B2FA3] sm:text-2xl">
                    {leadArticle.title}
                  </h3>
                  {leadArticle.excerpt && (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#5B5373]">
                      {leadArticle.excerpt}
                    </p>
                  )}
                </div>
                <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#5B2FA3]">
                  Read full story
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </Link>

            {/* Right Editorial Stack */}
            <div className="flex flex-col justify-between gap-4">
              {secondaryArticles.map((article) => (
                <Link
                  key={article.id}
                  href={article.slug ? `/news/${article.slug}` : '/news'}
                  className="et-surface-interactive group flex flex-1 items-center gap-4 p-4"
                >
                  <div className="h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-[#F5F2FB] sm:w-32">
                    <Media
                      src={article.coverImageUrl}
                      alt={article.title}
                      fallbackText={article.category}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      rounded="none"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#F3EEFC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#5B2FA3] uppercase">
                        {article.category}
                      </span>
                      {article.publishedAt && (
                        <span className="font-mono text-[11px] text-[#5B5373]">
                          {formatDateShort(article.publishedAt)}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 line-clamp-2 font-heading text-base font-bold leading-snug text-[#190D33] transition-colors group-hover:text-[#5B2FA3]">
                      {article.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 7. COMMUNITY & WIKI CALLOUT STRIP */}
      <section aria-label="Join EsportsTalks" className="mx-auto max-w-[1240px] px-4 pt-12 pb-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-[#190D33] p-8 text-white shadow-xl sm:p-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/Moody Purple Esports Arena Background.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0814]/90 via-[#190D33]/75 to-[#2D165C]/65"
          />
          <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-[#E2D4FF] uppercase">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Open Esports Encyclopedia
              </span>
              <h2 className="mt-3 font-heading text-2xl font-extrabold text-white sm:text-3xl">
                Help build the definitive esports wiki
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/80">
                Track rosters, verify match stats, or document game codex entries. Every edit is proof-checked and credited.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/contribute"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#190D33] shadow-sm transition hover:bg-[#EDE6FA]"
              >
                Become a Contributor
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/glossary"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-bold text-white transition hover:bg-white/20"
              >
                Browse Wiki Terms
              </Link>
            </div>
          </div>

          {/* Live Database Pulse */}
          <div className="relative z-10 mt-8 grid grid-cols-2 gap-3 border-t border-white/15 pt-6 sm:grid-cols-4">
            <Link
              href="/games"
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition hover:bg-white/10"
            >
              <p className="font-mono text-xl font-extrabold text-white tabular-nums">
                {shell.games.length}
              </p>
              <p className="text-xs font-semibold text-white/75">Esports Titles →</p>
            </Link>
            <Link
              href="/orgs"
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition hover:bg-white/10"
            >
              <p className="font-mono text-xl font-extrabold text-white tabular-nums">
                {orgs.length}
              </p>
              <p className="text-xs font-semibold text-white/75">Organizations →</p>
            </Link>
            <Link
              href="/players"
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition hover:bg-white/10"
            >
              <p className="font-mono text-xl font-extrabold text-white tabular-nums">
                {players.length}
              </p>
              <p className="text-xs font-semibold text-white/75">Verified Pros →</p>
            </Link>
            <Link
              href="/creators"
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition hover:bg-white/10"
            >
              <p className="font-mono text-xl font-extrabold text-white tabular-nums">
                {creators.length}
              </p>
              <p className="text-xs font-semibold text-white/75">Gaming Creators →</p>
            </Link>
          </div>
        </div>

        {/* Extra CMS-configured home_sections */}
        {extraSections.map((sec) => (
          <section key={sec.id} className="et-card mt-8 p-6">
            <h2 className="font-heading text-lg font-bold text-[#190D33]">
              {sec.title}
            </h2>
            {sec.subtitle && (
              <p className="mt-1 text-sm text-[#5B5373]">{sec.subtitle}</p>
            )}
          </section>
        ))}
      </section>
    </div>
  )
}
