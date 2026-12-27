import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Flame,
  Sparkles,
} from 'lucide-react'
import {
  cachedShellData,
  cachedHomeSections,
  cachedTournamentsList,
  cachedTournamentDetail,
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
import { BattlegroundScroller } from '@/components/home/BattlegroundScroller'
import { PowerIndexCard } from '@/components/home/PowerIndexCard'
import {
  CyberFeatureCard,
  EditorialBriefCard,
  RostermaniaWireItem,
  StatPulseShell,
} from '@/components/ui/EsportsCards'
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
  const defaultGame =
    shell.games.find((g) => g.slug === 'bgmi') ??
    shell.games[0] ??
    null
  const defaultGameSlug = defaultGame?.slug ?? 'bgmi'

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

  // All games for horizontal left-to-right scroll (top flagship titles first)
  const TOP_GAME_SLUGS = ['bgmi', 'valorant', 'cs2', 'lol', 'dota2', 'free-fire']
  const orderedGames = [
    ...TOP_GAME_SLUGS.map((slug) => shell.games.find((g) => g.slug === slug)).filter(
      (g): g is NonNullable<typeof g> => Boolean(g)
    ),
  ]
  const seenGameSlugs = new Set(orderedGames.map((g) => g.slug))
  for (const g of shell.games) {
    if (!seenGameSlugs.has(g.slug)) {
      orderedGames.push(g)
      seenGameSlugs.add(g.slug)
    }
  }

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
  const playerPhotoById = new Map<string, string>()
  for (const pl of players) {
    playerTeamById.set(pl.id, pl.teamName ?? null)
    if (pl.photoUrl) playerPhotoById.set(pl.id, pl.photoUrl)
  }

  const leadDetail =
    !usingPreviewTournaments && leadTournament?.slug
      ? await cachedTournamentDetail(leadTournament.gameSlug, leadTournament.slug)
      : null

  // Live tournament MVP Watch (strictly stats from leadTournament, NOT overall career!)
  const liveEventFraggersMap = new Map<
    string,
    {
      playerId: string
      playerSlug: string
      ign: string
      teamName: string | null
      elims: number
      matchesPlayed: number
    }
  >()
  if (leadDetail?.playerStats && leadDetail.playerStats.length > 0) {
    for (const ps of leadDetail.playerStats) {
      const prev = liveEventFraggersMap.get(ps.playerId)
      if (prev) {
        prev.elims += ps.elims ?? 0
        prev.matchesPlayed += ps.matchesPlayed ?? 1
      } else {
        liveEventFraggersMap.set(ps.playerId, {
          playerId: ps.playerId,
          playerSlug: ps.playerSlug ?? '',
          ign: ps.playerIgn,
          teamName: ps.teamTag ?? playerTeamById.get(ps.playerId) ?? null,
          elims: ps.elims ?? 0,
          matchesPlayed: ps.matchesPlayed ?? 1,
        })
      }
    }
  }
  const liveTournamentFraggers = Array.from(liveEventFraggersMap.values())
    .sort((a, b) => b.elims - a.elims)
    .slice(0, 5)
    .map((row, idx) => ({
      ...row,
      rank: idx + 1,
      teamLogoUrl: resolveLogo(row.teamName),
    }))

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
    photoUrl: playerPhotoById.get(row.playerId) ?? null,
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
      {/* 1. HERO (Tight mobile above-the-fold + seamless desktop blend) */}
      <section
        aria-label="Welcome to EsportsTalks"
        className="relative overflow-hidden pt-20 pb-8 text-white sm:pt-36 sm:pb-24"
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
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B0814]/60 via-[#120926]/45 to-transparent"
        />
        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="font-heading text-[28px] leading-[1.12] font-extrabold tracking-tight text-white drop-shadow-sm sm:text-5xl">
              {shell.settings.heroHeadline || 'Esports, explained simply.'}
            </h1>
            <p className="mx-auto mt-2.5 max-w-2xl text-[13px] leading-relaxed font-medium text-white/90 drop-shadow-sm sm:mt-3 sm:text-lg">
              {shell.settings.heroSubheadline ||
                'Every player, team, tournament and rank in one place, with plain-language summaries.'}
            </p>
            <HeroSearchButton />

            {/* Mobile Prediction Arena Spotlight */}
            <nav aria-label="Quick navigation" className="mt-4 text-left sm:hidden">
              <Link
                href="/predictions"
                className="group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-amber-400/45 bg-[#120A22]/85 p-3.5 shadow-[0_14px_34px_-12px_rgba(245,158,11,0.42)] backdrop-blur-xl transition active:scale-[0.985]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-300 via-orange-400 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.26),transparent_62%),radial-gradient(ellipse_at_bottom_left,rgba(142,92,246,0.22),transparent_60%)]"
                />
                <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-[#190D33] shadow-[0_0_20px_rgba(251,191,36,0.35)] ring-1 ring-white/40">
                  <Flame className="h-5 w-5 fill-[#190D33]/15" strokeWidth={2.3} aria-hidden="true" />
                </span>
                <div className="relative z-10 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-heading text-[15px] font-extrabold tracking-tight text-white">
                      Prediction Arena
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-300/35 bg-amber-400/15 px-1.5 py-0.5 font-mono text-[8.5px] font-extrabold tracking-wider text-amber-200 uppercase">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                      Free
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] font-medium text-amber-100/80">
                    Pick winners · Win ET Coins &amp; rewards
                  </p>
                </div>
                <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-300/40 bg-amber-400/15 text-amber-200 transition group-active:translate-x-0.5">
                  <ChevronRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                </span>
              </Link>
            </nav>
          </div>
        </div>
      </section>

      {/* 2. CORE TOOLS SPOTLIGHT: Swipeable on mobile, 3-col on desktop */}
      <section
        aria-label="Core EsportsTalks Tools"
        className="mx-auto max-w-[1240px] px-4 pt-5 sm:px-6 sm:pt-8"
      >
        <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2 sm:mb-5">
          <div>
            <span className="font-mono text-[10px] font-semibold tracking-widest text-[#C4A8FF] uppercase sm:text-xs">
              Database &amp; Analysis Tools
            </span>
            <h2 className="mt-0.5 font-heading text-xl font-extrabold text-white sm:mt-1 sm:text-2xl">
              Explore every player, rulebook &amp; matchup
            </h2>
          </div>
          <span className="font-mono text-[10px] font-semibold text-white/45 md:hidden">
            Swipe →
          </span>
        </div>

        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0">
          <div className="w-[82vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none">
            <CyberFeatureCard
              href="/players"
              imageUrl="/card-pro-index.jpg"
              imageAlt="Pro Index — Players, Orgs & Gear"
              title="Players, Orgs & Gear"
              description="Search verified pro careers, active org contracts, loan spells, and sensitivity setups."
              ctaLabel="Open Pro Index"
              secondaryLinks={[
                { label: 'Players', href: '/players' },
                { label: 'Organisations', href: '/orgs' },
              ]}
            />
          </div>
          <div className="w-[82vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none">
            <CyberFeatureCard
              href="/codex"
              imageUrl="/card-game-codex.jpg"
              imageAlt="Game Codex — Weapons, Maps & Rules"
              title="Weapons, Maps & Rules"
              description="Plain-language encyclopedia of weapons, throwables, agents, maps, and scoring rules."
              ctaLabel="Open Game Codex"
            />
          </div>
          <div className="w-[82vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none">
            <CyberFeatureCard
              href={`/${defaultGameSlug}/compare`}
              imageUrl="/card-compare-pros.jpg"
              imageAlt="Compare Pros — Head-to-Head Player Lab"
              title="Head-to-Head Player Lab"
              description="Compare career kills, tournament finishes, roles, and sensitivity settings side-by-side."
              ctaLabel="Compare Players"
            />
          </div>
        </div>
      </section>

      {/* 3. MATCHDAY LIVE SCOREBOARD & TOURNAMENT DESK */}
      <section
        aria-label="Matchday Live"
        className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-6 sm:pt-12"
      >
        <div>
          {/* Header Row */}
          <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-white/15 bg-[#0B0814]/65 p-4 text-white shadow-md backdrop-blur-md sm:mb-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-400/40 bg-rose-500/20 text-rose-300 backdrop-blur-xs sm:h-10 sm:w-10">
                <BroadcastSignalMark className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="et-pulse-ring absolute inline-flex h-full w-full rounded-full bg-rose-500" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
                  </span>
                  <span className="font-mono text-[10px] font-bold tracking-widest text-rose-300 uppercase sm:text-[11px]">
                    Matchday Live
                  </span>
                  {usingPreviewTournaments && (
                    <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                      PREVIEW
                    </span>
                  )}
                </div>
                <h2 className="truncate font-heading text-lg font-extrabold text-white sm:text-2xl">
                  {isLiveSpotlight ? 'Live Broadcasts & Standings' : 'Upcoming Major Events'}
                </h2>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-2.5">
              <Link
                href="/live"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-rose-500 sm:py-2"
              >
                Watch Live
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/tournaments"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/20 sm:py-2"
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
              <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/80 text-white shadow-xl backdrop-blur-xl">
                {/* Tournament Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-white/[0.04] px-5 py-4 sm:px-6">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={leadTournament.status} />
                      <span className="rounded-md border border-[#8E5CF6]/35 bg-[#8E5CF6]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                        {leadTournament.gameSlug} · {leadTournament.tier}
                      </span>
                      <span className="font-mono text-[11px] text-white/60">
                        {formatDateShort(leadTournament.startsAt) ?? 'Live'}
                      </span>
                    </div>
                    <Link
                      href={
                        leadTournament.slug
                          ? tournamentProfileHref(leadTournament.gameSlug, leadTournament.slug)
                          : `/${leadTournament.gameSlug}/tournaments`
                      }
                      className="mt-1.5 block truncate font-heading text-lg font-extrabold text-white transition-colors hover:text-[#C4A8FF] sm:text-xl"
                    >
                      {leadTournament.name}
                    </Link>
                    {leadTournament.formatSummary && (
                      <p className="mt-0.5 truncate text-xs text-white/60">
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
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#8E5CF6] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#9D70F8]"
                  >
                    Full Standings
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {/* 8-Row Points Table: Compact Mobile Rows + Full Desktop Table */}
                {leadTournament.standings && leadTournament.standings.length > 0 ? (
                  <>
                    {/* Mobile Compact View (no horizontal scroll!) */}
                    <div className="divide-y divide-white/10 sm:hidden">
                      <div className="grid grid-cols-[28px_minmax(0,1fr)_40px_48px_52px] items-center gap-2 bg-white/[0.06] px-3.5 py-2 font-mono text-[9px] font-bold tracking-wider text-white/70 uppercase">
                        <span>#</span>
                        <span>Squad</span>
                        <span className="text-center">W</span>
                        <span className="text-right">Kills</span>
                        <span className="text-right">Pts</span>
                      </div>
                      {leadTournament.standings.slice(0, 8).map((row) => {
                        const rankBadge =
                          row.rank === 1
                            ? 'bg-amber-400 text-[#190D33]'
                            : row.rank === 2
                              ? 'bg-slate-200 text-[#190D33]'
                              : row.rank === 3
                                ? 'bg-amber-200 text-amber-950'
                                : 'bg-white/10 text-white/75'
                        return (
                          <div
                            key={`m-${row.rank}-${row.teamName}`}
                            className="grid grid-cols-[28px_minmax(0,1fr)_40px_48px_52px] items-center gap-2 px-3.5 py-2.5 text-xs"
                          >
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-[10px] font-extrabold tabular-nums ${rankBadge}`}
                            >
                              {row.rank}
                            </span>
                            <div className="flex min-w-0 items-center gap-2">
                              <OrgBadge
                                name={row.teamName}
                                logoUrl={row.teamLogoUrl || resolveLogo(row.teamName, row.teamId)}
                                size="sm"
                              />
                              <span className="truncate font-heading text-xs font-extrabold text-white">
                                {row.teamName}
                              </span>
                            </div>
                            <span className="text-center font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                              {row.wwcd}
                            </span>
                            <span className="text-right font-mono text-[11px] font-semibold text-white/70 tabular-nums">
                              {row.elimPoints}
                            </span>
                            <span className="text-right font-mono text-sm font-extrabold text-[#C4A8FF] tabular-nums">
                              {row.totalPoints}
                            </span>
                          </div>
                        )
                      })}
                    </div>

                    {/* Desktop Full 8-Column Broadcast Table */}
                    <div className="hidden overflow-x-auto sm:block">
                      <table className="w-full min-w-[560px] border-collapse text-left">
                        <thead>
                          <tr className="border-b border-white/10 bg-white/[0.06] font-mono text-[10px] font-bold tracking-wider text-white/70 uppercase">
                            <th className="py-3 pl-5 pr-2 w-12">#</th>
                            <th className="py-3 px-2">Squad</th>
                            <th className="py-3 px-2 text-center">M</th>
                            <th className="py-3 px-2 text-center">WWCD</th>
                            <th className="py-3 px-2 text-right">Place</th>
                            <th className="py-3 px-2 text-right">Elims</th>
                            <th className="py-3 px-2 text-right">Last</th>
                            <th className="py-3 pl-3 pr-5 text-right bg-[#8E5CF6]/20 text-white">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10 text-xs">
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
                                    : 'bg-white/10 text-white/75'

                            return (
                              <tr
                                key={`${row.rank}-${row.teamName}`}
                                className="group transition-colors hover:bg-white/[0.05]"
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
                                      <p className="truncate font-heading text-xs font-extrabold text-white group-hover:text-[#C4A8FF] sm:text-sm">
                                        {row.teamName}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-2.5 px-2 text-center font-mono text-white/65 tabular-nums">
                                  {row.matchesPlayed}
                                </td>
                                <td className="py-2.5 px-2 text-center font-mono tabular-nums">
                                  {row.wwcd > 0 ? (
                                    <span className="inline-flex items-center rounded-md border border-amber-400/30 bg-amber-400/15 px-1.5 py-0.5 font-bold text-amber-300">
                                      {row.wwcd}
                                    </span>
                                  ) : (
                                    <span className="text-white/35">0</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono text-white/65 tabular-nums">
                                  {row.placementPoints}
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono font-semibold text-white/90 tabular-nums">
                                  {row.elimPoints}
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                                  {row.lastMatchPoints !== null ? (
                                    <span
                                      className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${row.lastMatchPoints >= 15
                                        ? 'border border-emerald-400/30 bg-emerald-500/20 text-emerald-300'
                                        : 'bg-white/10 text-white/70'
                                        }`}
                                    >
                                      +{row.lastMatchPoints}
                                    </span>
                                  ) : (
                                    <span className="text-white/35">—</span>
                                  )}
                                </td>
                                <td className="bg-white/[0.04] py-2.5 pl-3 pr-5 text-right">
                                  <div className="flex flex-col items-end">
                                    <span className="font-mono text-sm font-extrabold text-[#C4A8FF] tabular-nums">
                                      {row.totalPoints}
                                    </span>
                                    <div className="mt-1 h-1 w-14 overflow-hidden rounded-full bg-white/15">
                                      <div
                                        className="h-full rounded-full bg-[#8E5CF6]"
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
                  </>
                ) : (
                  <div className="p-8 text-center text-sm text-white/60">
                    Standings will populate once Match 1 concludes.
                  </div>
                )}
              </div>
            )}

            {/* Right Column: Top Fraggers Watch + Other Tournaments Queue */}
            <div className="flex flex-col gap-4">
              {/* Tournament Top Fraggers (Strictly for the live/lead tournament shown on the left!) */}
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/80 p-4 text-white shadow-xl backdrop-blur-xl sm:p-5">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-bold tracking-widest text-[#C4A8FF] uppercase">
                      MVP Watch{leadTournament ? ` · ${leadTournament.shortName || leadTournament.name}` : ''}
                    </span>
                    <h3 className="truncate font-heading text-base font-extrabold text-white">
                      Tournament Top Fraggers
                    </h3>
                  </div>
                  <Link
                    href={
                      leadTournament?.slug
                        ? tournamentProfileHref(leadTournament.gameSlug, leadTournament.slug)
                        : '/tournaments'
                    }
                    className="shrink-0 text-xs font-bold text-[#C4A8FF] hover:text-white hover:underline"
                  >
                    Full stats →
                  </Link>
                </div>

                {liveTournamentFraggers.length > 0 ? (
                  <div className="mt-3 divide-y divide-white/10">
                    {liveTournamentFraggers.map((fr) => (
                      <Link
                        key={fr.playerId}
                        href={
                          fr.playerSlug
                            ? playerProfileHref(leadTournament?.gameSlug || defaultGameSlug, fr.playerSlug)
                            : `/${leadTournament?.gameSlug || defaultGameSlug}/rankings?board=players`
                        }
                        className="group flex items-center justify-between gap-3 py-2.5 transition hover:px-1"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-extrabold ${fr.rank === 1
                              ? 'bg-amber-400 text-[#190D33]'
                              : 'bg-white/10 text-white/75'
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
                            <p className="truncate font-heading text-xs font-extrabold text-white group-hover:text-[#C4A8FF]">
                              {fr.ign}
                            </p>
                            <p className="truncate font-mono text-[10px] text-white/60">
                              {fr.teamName ?? 'Free Agent'}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md border border-[#8E5CF6]/35 bg-[#8E5CF6]/20 px-2 py-1 font-mono text-xs font-extrabold text-[#C4A8FF] tabular-nums">
                          {fr.elims} elims
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center">
                    <p className="font-heading text-sm font-bold text-white">
                      MVP standings not started yet
                    </p>
                    <p className="mt-1 text-xs text-white/60">
                      Player eliminations for {leadTournament?.shortName || leadTournament?.name || 'this tournament'} will appear here once Match 1 concludes.
                    </p>
                  </div>
                )}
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
                    className="group flex items-center gap-3.5 rounded-2xl border border-white/15 bg-[#0B0814]/80 p-3.5 text-white backdrop-blur-xl transition hover:border-[#8E5CF6]/60 hover:bg-[#140E24]/90"
                  >
                    <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/5">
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
                        <span className="font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                          {t.gameSlug} · {t.tier}
                        </span>
                      </div>
                      <h3 className="mt-1 truncate font-heading text-xs font-extrabold text-white group-hover:text-[#C4A8FF]">
                        {t.name}
                      </h3>
                      <p className="mt-0.5 truncate font-mono text-[10px] text-white/60">
                        {leader
                          ? `Leading: ${leader}`
                          : `Starts ${formatDateShort(t.startsAt) ?? 'Soon'}`}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-white/50 transition group-hover:text-[#C4A8FF]"
                      aria-hidden="true"
                    />
                  </Link>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. CHOOSE YOUR BATTLEGROUND (2-col compact on mobile, 4-col on desktop) */}
      <section aria-label="Choose your battleground" className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-6 sm:pt-12">
        <div className="mb-3.5 flex flex-wrap items-end justify-between gap-3 sm:mb-5">
          <div>
            <span className="font-mono text-[10px] font-semibold tracking-widest text-[#C4A8FF] uppercase sm:text-xs">
              Game Hubs
            </span>
            <h2 className="mt-0.5 font-heading text-xl font-extrabold text-white sm:mt-1 sm:text-2xl">
              Choose your battleground
            </h2>
          </div>
          <Link
            href="/games"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold text-white backdrop-blur-xs transition hover:bg-white hover:text-[#190D33] sm:px-4 sm:py-2 sm:text-xs"
          >
            All {shell.games.length} games
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <BattlegroundScroller
          games={orderedGames.map((g) => ({
            id: g.id,
            slug: g.slug,
            name: g.name,
            shortName: g.shortName,
            logoUrl: g.logoUrl,
          }))}
        />
      </section>

      {/* 5. ET INDIA POWER RANKING (with Org Logos) + ROSTERMANIA WIRE */}
      <section
        aria-label="Power rankings and rostermania"
        className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-6 sm:pt-12"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_1fr]">
          {/* Left: ET India Power Ranking (Squads + Top Fraggers toggle) */}
          <PowerIndexCard
            gameSlug={defaultGameSlug}
            gameLogoUrl={defaultGame?.logoUrl ?? null}
            gameName={defaultGame?.shortName || defaultGame?.name || defaultGameSlug.toUpperCase()}
            squads={activeRankings}
            fraggers={activeFraggers}
            isPreviewSquads={usingPreviewRankings}
            isPreviewFraggers={usingPreviewFraggers}
          />

          {/* Right: Rostermania Timeline Wire with Org Logos */}
          <StatPulseShell
            icon={<RostermaniaVectorMark className="h-5 w-5" />}
            eyebrow="Rostermania Feed"
            title="Latest Transfers & Loans"
            isPreview={usingPreviewTransfers}
            rightSlot={
              <Link
                href={`/${defaultGameSlug}/transfers`}
                className="text-xs font-bold text-[#C4A8FF] hover:text-white hover:underline"
              >
                All moves →
              </Link>
            }
          >
            <div className="relative space-y-5 pl-6 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-[2px] before:bg-gradient-to-b before:from-[#8E5CF6] before:to-white/10">
              {activeTransfers.map((tr) => {
                const fromLogo = resolveLogo(tr.fromTeamName)
                const toLogo = resolveLogo(tr.toTeamName)
                return (
                  <RostermaniaWireItem
                    key={tr.id}
                    playerHref={
                      tr.playerSlug
                        ? playerProfileHref(tr.gameSlug, tr.playerSlug)
                        : `/${tr.gameSlug}/transfers`
                    }
                    playerIgn={tr.playerIgn}
                    credibility={tr.credibility}
                    fromName={tr.fromTeamName ?? 'Free Agent'}
                    toName={tr.toTeamName ?? 'Free Agent'}
                    fromBadge={
                      <OrgBadge
                        name={tr.fromTeamName ?? 'FA'}
                        logoUrl={fromLogo}
                        size="sm"
                      />
                    }
                    toBadge={
                      <OrgBadge
                        name={tr.toTeamName ?? 'FA'}
                        logoUrl={toLogo}
                        size="sm"
                      />
                    }
                  />
                )
              })}
            </div>
          </StatPulseShell>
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
            <CyberFeatureCard
              href={leadArticle.slug ? `/news/${leadArticle.slug}` : '/news'}
              imageUrl={leadArticle.coverImageUrl}
              imageAlt={leadArticle.title}
              fallbackText={leadArticle.category}
              eyebrow={leadArticle.category}
              meta={leadArticle.publishedAt ? formatDateShort(leadArticle.publishedAt) : null}
              title={leadArticle.title}
              description={leadArticle.excerpt}
              ctaLabel="Read full story"
              aspectClass="aspect-[16/9]"
              priority
            />

            {/* Right Editorial Stack */}
            <div className="flex flex-col justify-between gap-4">
              {secondaryArticles.map((article) => (
                <EditorialBriefCard
                  key={article.id}
                  href={article.slug ? `/news/${article.slug}` : '/news'}
                  imageUrl={article.coverImageUrl}
                  category={article.category}
                  publishedLabel={article.publishedAt ? formatDateShort(article.publishedAt) : null}
                  title={article.title}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 7. COMMUNITY & WIKI CALLOUT STRIP */}
      <section aria-label="Join EsportsTalks" className="mx-auto max-w-[1240px] px-4 pt-8 pb-4 sm:px-6 sm:pt-12">
        <div className="relative overflow-hidden rounded-3xl bg-[#190D33] p-5 text-white shadow-xl sm:p-10">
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
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Link
                href="/contribute"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#190D33] shadow-sm transition hover:bg-[#EDE6FA] sm:w-auto"
              >
                Become a Contributor
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/glossary"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-bold text-white transition hover:bg-white/20 sm:w-auto"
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
          <section
            key={sec.id}
            className="mt-8 rounded-3xl border border-white/15 bg-[#0B0814]/70 p-6 text-white backdrop-blur-xl"
          >
            <h2 className="font-heading text-lg font-bold text-white">
              {sec.title}
            </h2>
            {sec.subtitle && (
              <p className="mt-1 text-sm text-white/70">{sec.subtitle}</p>
            )}
          </section>
        ))}
      </section>
    </div>
  )
}
