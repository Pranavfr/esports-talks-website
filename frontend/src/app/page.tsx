import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ChevronRight,
  Crown,
  Map as MapIcon,
  Newspaper,
  Radio,
  Sparkles,
} from 'lucide-react'
import {
  cachedShellData,
  cachedTournamentsList,
  cachedTournamentDetail,
  cachedPublishedArticles,
  cachedTeamRankings,
  cachedPlayerRankings,
  cachedTransfersList,
  cachedHomeCountsAndLogos,
  cachedPlayersBriefByIds,
  cachedPlayerSummaryBySlug,
  cachedCreatorsList,
  cachedTopOrgsByEarnings,
  cachedLiveMatchesGlobal,
  cachedOrgsList,
  cachedTeamsList,
  cachedPublicPickemArena,
} from '@/lib/cache'
import { HeroSearchButton } from '@/components/home/HeroSearchButton'
import { HeroGamesCarousel } from '@/components/home/HeroGamesCarousel'
import { HeroPredictionCard } from '@/components/home/HeroPredictionCard'
import { PlatformTrendingClient } from '@/components/home/PlatformTrendingClient'
import {
  PowerDistributionCarousel,
  type PowerDistributionSlide,
} from '@/components/home/PowerDistributionCarousel'
import {
  RegionalOrgsGlobe,
  type GlobeEntityItem,
  type GlobeRegionBucket,
} from '@/components/home/RegionalOrgsGlobe'
import { Media } from '@/components/ui/Media'
import { formatDateShort } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'
import { resolveOrgCountry, tournamentProfileHref } from '@/lib/profile-hrefs'
import { buildPageMetadata } from '@/lib/seo'

export const metadata = buildPageMetadata({
  title: 'EsportsTalks — Live Esports Tournaments, Rankings, Rosters & Stats',
  description:
    'Follow live esports tournaments, decay-weighted team power rankings, pro player profiles, roster transfers, EWC Hub, and trending creators across 148+ games.',
  path: '/',
})

export const revalidate = 900

function LogoMark({
  name,
  logoUrl,
  size = 'sm',
}: {
  name: string
  logoUrl?: string | null
  size?: 'xs' | 'sm' | 'md' | 'lg'
}) {
  const dims =
    size === 'xs'
      ? 'h-5 w-5 rounded text-[8px]'
      : size === 'lg'
        ? 'h-12 w-12 rounded-xl text-xs'
        : size === 'md'
          ? 'h-9 w-9 rounded-lg text-[10px]'
          : 'h-6 w-6 rounded-md text-[9px]'

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()

  if (logoUrl) {
    return (
      <span className={`flex shrink-0 items-center justify-center ${dims}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl}
          alt={name}
          className="h-full w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
        />
      </span>
    )
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 font-mono font-bold text-[#DDD6FE] ${dims}`}
    >
      {initials || 'ET'}
    </span>
  )
}

export default async function HomePage() {
  const [shell, tournaments, articles, transfers, homeSummary, creatorsList, orgsList, teamsList, pickemArena] = await Promise.all([
    cachedShellData(),
    cachedTournamentsList(),
    cachedPublishedArticles(),
    cachedTransfersList(),
    cachedHomeCountsAndLogos(),
    cachedCreatorsList(),
    cachedOrgsList().catch(() => []),
    cachedTeamsList().catch(() => []),
    cachedPublicPickemArena().catch(() => null),
  ])

  const defaultGame = shell.games.find((g) => g.slug === 'bgmi') ?? shell.games[0] ?? null
  const defaultGameSlug = defaultGame?.slug ?? 'bgmi'

  const [rankings, playerRankings, valRankings, cs2Rankings, lolRankings, topOrgsByEarnings, globalLiveMatches] = await Promise.all([
    cachedTeamRankings(defaultGameSlug),
    cachedPlayerRankings(defaultGameSlug),
    cachedTeamRankings('valorant'),
    cachedTeamRankings('cs2'),
    cachedTeamRankings('lol'),
    cachedTopOrgsByEarnings(6),
    cachedLiveMatchesGlobal(6),
  ])

  // Grab 1 flagship tournament per series game (Valorant, CS2, LoL) to pull real 1v1 match cards
  const pickEvent = (slug: string) => {
    const list = tournaments.filter((t) => t.gameSlug === slug)
    return list.find((t) => t.status === 'live') ?? list[0] ?? null
  }
  const valEvent = pickEvent('valorant')
  const cs2Event = pickEvent('cs2')
  const lolEvent = pickEvent('lol')

  const [valDetail, cs2Detail, lolDetail] = await Promise.all([
    valEvent?.slug ? cachedTournamentDetail(valEvent.gameSlug, valEvent.slug) : Promise.resolve(null),
    cs2Event?.slug ? cachedTournamentDetail(cs2Event.gameSlug, cs2Event.slug) : Promise.resolve(null),
    lolEvent?.slug ? cachedTournamentDetail(lolEvent.gameSlug, lolEvent.slug) : Promise.resolve(null),
  ])

  type SeriesShowcase = {
    slug: string
    name: string
    badge: string
    href: string
    eventTitle: string | null
    bannerUrl: string | null
    logoUrl: string | null
    patternClass: string
    borderClass: string
    badgeClass: string
    scoreClass: string
    matches: {
      id: string
      teamA: string
      teamALogo: string | null
      scoreA: number
      teamB: string
      teamBLogo: string | null
      scoreB: number
      meta: string
      isWinA: boolean
      isWinB: boolean
    }[]
    topTwo: { name: string; logo: string | null; pts: number }[]
  }

  const buildSeriesCard = (
    slug: string,
    name: string,
    badge: string,
    event: typeof valEvent,
    detail: typeof valDetail,
    ranks: typeof valRankings,
    patternClass: string,
    borderClass: string,
    badgeClass: string,
    scoreClass: string
  ): SeriesShowcase => {
    const gameMeta = shell.games.find((g) => g.slug === slug)
    const rawMatches = (detail?.matches ?? [])
      .filter((m) => m.teamAName && m.teamBName)
      .slice(0, 3)
      .map((m) => {
        const sA = m.teamAScore ?? 0
        const sB = m.teamBScore ?? 0
        return {
          id: m.id,
          teamA: m.teamATag || m.teamAName || 'TBD',
          teamALogo: m.teamALogoUrl ?? resolveLogo(m.teamAName),
          scoreA: sA,
          teamB: m.teamBTag || m.teamBName || 'TBD',
          teamBLogo: m.teamBLogoUrl ?? resolveLogo(m.teamBName),
          scoreB: sB,
          meta: m.bestOf ? `BO${m.bestOf}` : m.title || 'Series',
          isWinA: sA > sB,
          isWinB: sB > sA,
        }
      })
    const topTwo = ranks.slice(0, 2).map((r) => ({
      name: r.teamName,
      logo: resolveLogo(r.teamName, r.teamId),
      pts: r.points,
    }))
    return {
      slug,
      name,
      badge,
      href: event ? tournamentProfileHref(event.gameSlug, event.slug) : `/${slug}`,
      eventTitle: event?.shortName || event?.name || null,
      bannerUrl: gameMeta?.bannerUrl ?? null,
      logoUrl: gameMeta?.logoUrl ?? null,
      patternClass,
      borderClass,
      badgeClass,
      scoreClass,
      matches: rawMatches,
      topTwo,
    }
  }

  const logoByTeamId = new Map<string, string>()
  const logoByName = new Map<string, string>()
  for (const org of homeSummary.orgLogos) {
    logoByName.set(org.name.toLowerCase(), org.logoUrl)
    if (org.shortCode) logoByName.set(org.shortCode.toLowerCase(), org.logoUrl)
  }
  for (const t of homeSummary.teamLogos) {
    logoByTeamId.set(t.id, t.logoUrl)
    logoByName.set(t.name.toLowerCase(), t.logoUrl)
    if (t.tag) logoByName.set(t.tag.toLowerCase(), t.logoUrl)
  }
  const resolveLogo = (teamName?: string | null, teamId?: string | null) => {
    if (teamId && logoByTeamId.has(teamId)) return logoByTeamId.get(teamId) ?? null
    if (!teamName) return null
    const clean = teamName.replace(/\s*\(.*?\)\s*/g, '').trim().toLowerCase()
    return logoByName.get(clean) ?? logoByName.get(teamName.toLowerCase()) ?? null
  }

  // Flagship games ordering
  const TOP_GAME_SLUGS = ['bgmi', 'valorant', 'cs2', 'lol', 'dota2', 'free-fire', 'pubgm', 'pubg', 'mlbb', 'codm']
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

  const liveTournaments = tournaments.filter((t) => t.status === 'live').slice(0, 5)
  const upcomingTournaments = tournaments
    .filter((t) => t.status === 'upcoming')
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 5)
  const recentTournaments = tournaments.filter((t) => t.status === 'completed').slice(0, 5)

  const spotlightPool = liveTournaments.length > 0 ? liveTournaments : recentTournaments
  const leadTournament =
    [...spotlightPool].sort(
      (a, b) => ((b.standings?.length ?? 0) > 0 ? 1 : 0) - ((a.standings?.length ?? 0) > 0 ? 1 : 0)
    )[0] ?? null

  // Player lookups (including real portraits for Top Players!)
  const neededPlayerIds = Array.from(
    new Set([
      ...playerRankings.slice(0, 10).map((p) => p.playerId),
    ])
  )
  const briefPlayers = await cachedPlayersBriefByIds(neededPlayerIds)
  const playerTeamById = new Map<string, string | null>()
  const playerPhotoById = new Map<string, string>()
  for (const pl of briefPlayers) {
    playerTeamById.set(pl.id, pl.teamName ?? null)
    if (pl.photoUrl) playerPhotoById.set(pl.id, pl.photoUrl)
  }

  const topPlayers = playerRankings.slice(0, 6).map((p) => {
    const tn = playerTeamById.get(p.playerId) ?? null
    return {
      rank: p.rank,
      playerId: p.playerId,
      playerSlug: p.playerSlug,
      ign: p.playerIgn,
      teamName: tn,
      value: p.points,
      meta: `${p.eventsCount}ev`,
      logoUrl: resolveLogo(tn),
      photoUrl: playerPhotoById.get(p.playerId) ?? null,
    }
  })

  const topTeams = rankings.slice(0, 5).map((r) => ({
    rank: r.rank,
    teamId: r.teamId,
    teamSlug: r.teamSlug,
    teamName: r.teamName,
    points: r.points,
    logoUrl: resolveLogo(r.teamName, r.teamId),
  }))
  const makePowerSlide = (
    slug: string,
    name: string,
    shortName: string,
    bgImage: string | null,
    accentBar: string,
    rows: typeof rankings
  ): PowerDistributionSlide | null => {
    if (!rows || rows.length === 0) return null
    const gMeta = shell.games.find((g) => g.slug === slug)
    return {
      slug,
      name,
      shortName,
      logoUrl: gMeta?.logoUrl ?? null,
      bgImage,
      accentBar,
      teams: rows.slice(0, 5).map((r) => ({
        rank: r.rank,
        teamId: r.teamId,
        teamSlug: r.teamSlug,
        teamName: r.teamName,
        points: r.points,
        logoUrl: resolveLogo(r.teamName, r.teamId),
      })),
    }
  }
  const powerSlides: PowerDistributionSlide[] = [
    makePowerSlide(defaultGameSlug, defaultGame?.name || 'BGMI', defaultGame?.shortName || 'BGMI', '/home-bgmi-card-bg.webp', 'border-white/20 bg-gradient-to-t from-[#241A3B] to-[#8B5CF6]/85', rankings),
    makePowerSlide('valorant', 'VALORANT', 'VAL', '/home-val-card-bg.webp', 'border-rose-200/30 bg-gradient-to-t from-rose-950/70 to-rose-500/80', valRankings),
    makePowerSlide('cs2', 'Counter-Strike 2', 'CS2', '/home-cs2-card-bg.webp', 'border-amber-200/30 bg-gradient-to-t from-stone-900/80 to-amber-500/80', cs2Rankings),
    makePowerSlide('lol', 'League of Legends', 'LoL', '/home-lol-card-bg.webp', 'border-cyan-200/30 bg-gradient-to-t from-slate-900/80 to-cyan-500/80', lolRankings),
  ].filter((x): x is PowerDistributionSlide => Boolean(x))
  const maxTeamPts = Math.max(1, ...topTeams.map((t) => t.points))
  const maxPlayerVal = Math.max(1, ...topPlayers.map((p) => p.value))

  // Top games by tournament count
  const tourneyCountByGame = new Map<string, number>()
  for (const t of tournaments) {
    tourneyCountByGame.set(t.gameSlug, (tourneyCountByGame.get(t.gameSlug) ?? 0) + 1)
  }
  const topGames = [...shell.games]
    .map((g) => ({
      slug: g.slug,
      name: g.name,
      shortName: g.shortName || g.name,
      logoUrl: g.logoUrl ?? null,
      count: tourneyCountByGame.get(g.slug) ?? 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
  const maxGameCount = Math.max(1, ...topGames.map((g) => g.count))

  const leadStandings = (leadTournament?.standings ?? []).slice(0, 8)
  const activeTransfers = transfers.slice(0, 5)
  const transferSummaries = await Promise.all(
    activeTransfers.map((tr) =>
      cachedPlayerSummaryBySlug(tr.playerSlug, tr.gameSlug).catch(() => null)
    )
  )
  const transferIds = Array.from(
    new Set(
      transferSummaries
        .map((s) => s?.id)
        .filter((id): id is string => Boolean(id) && !playerPhotoById.has(id!))
    )
  )
  if (transferIds.length > 0) {
    const extraBriefs = await cachedPlayersBriefByIds(transferIds).catch(() => [])
    for (const pl of extraBriefs) {
      if (pl.photoUrl) playerPhotoById.set(pl.id, pl.photoUrl)
    }
  }
  const transferPhotoById = new Map<string, string | null>()
  activeTransfers.forEach((tr, idx) => {
    const pid = transferSummaries[idx]?.id
    transferPhotoById.set(tr.id, pid ? (playerPhotoById.get(pid) ?? null) : null)
  })
  const activeArticles = articles.slice(0, 5)
  const leadArticle = activeArticles[0] ?? null
  const sideArticles = activeArticles.slice(1, 5)

  const seriesShowcases: SeriesShowcase[] = [
    {
      ...buildSeriesCard(
        'valorant',
        'VALORANT',
        'Series Results',
        valEvent,
        valDetail,
        valRankings,
        'bg-transparent',
        'rounded-xl border-white/[0.1] bg-[#101015] hover:border-white/[0.22]',
        'border-transparent bg-transparent p-0 text-[#9CA3AF]',
        'text-white'
      ),
      bannerUrl: '/home-val-card-bg.webp',
    },
    {
      ...buildSeriesCard(
        'cs2',
        'Counter-Strike 2',
        'Series Results',
        cs2Event,
        cs2Detail,
        cs2Rankings,
        'bg-transparent',
        'rounded-xl border-white/[0.1] bg-[#101014] hover:border-white/[0.22]',
        'border-transparent bg-transparent p-0 text-[#9CA3AF]',
        'text-white'
      ),
      bannerUrl: '/home-cs2-card-bg.webp',
    },
    {
      ...buildSeriesCard(
        'lol',
        'League of Legends',
        'Series Results',
        lolEvent,
        lolDetail,
        lolRankings,
        'bg-transparent',
        'rounded-xl border-white/[0.1] bg-[#0D1116] hover:border-white/[0.22]',
        'border-transparent bg-transparent p-0 text-[#9CA3AF]',
        'text-white'
      ),
      bannerUrl: '/home-lol-card-bg.webp',
    },
  ]

  // Top tournaments by prize pool (real DB values — zero fake numbers!)
  const formatPrize = (usd?: number | null, inr?: number | null) => {
    if (usd && usd > 0) return `$${usd >= 1_000_000 ? `${(usd / 1_000_000).toFixed(2)}M` : usd.toLocaleString()}`
    if (inr && inr > 0) return `₹${inr >= 10_000_000 ? `${(inr / 10_000_000).toFixed(2)}Cr` : `${Math.round(inr / 100_000)}L`}`
    return 'TBA'
  }
  const newlyAnnouncedEvents = [...tournaments]
    .filter((t) => t.status === 'upcoming' || t.status === 'live')
    .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime())
    .slice(0, 5)
  const topPrizeEvents = newlyAnnouncedEvents.length > 0 ? newlyAnnouncedEvents : tournaments.slice(0, 5)
  const totalPrizeUsdEst = tournaments.reduce(
    (sum, t) => sum + (t.prizePoolUsd ?? 0) + Math.round((t.prizePoolInr ?? 0) / 84),
    0
  )
  const trendingEvents = [...tournaments]
    .sort((a, b) => {
      const tierScore = (tier?: string | null) => (tier?.toUpperCase().startsWith('S') ? 3 : tier?.toUpperCase().startsWith('A') ? 2 : 1)
      return tierScore(b.tier) - tierScore(a.tier) || (b.status === 'live' ? 1 : 0) - (a.status === 'live' ? 1 : 0)
    })
    .slice(0, 5)

  // Group real verified orgs & teams with logos by region & country for the Interactive 3D Globe
  const GLOBE_REGION_META: Record<
    string,
    { label: string; lat: number; lng: number; order: number }
  > = {
    IN: { label: 'South Asia / IN', lat: 21.1, lng: 79.1, order: 1 },
    SEA: { label: 'Southeast Asia', lat: 3.1, lng: 108.5, order: 2 },
    EA: { label: 'East Asia (KR / JP / CN)', lat: 36.5, lng: 122.0, order: 3 },
    EU: { label: 'Europe & CIS', lat: 50.4, lng: 14.5, order: 4 },
    NA: { label: 'North America', lat: 39.5, lng: -98.3, order: 5 },
    MENA: { label: 'MENA', lat: 24.7, lng: 46.7, order: 6 },
    LATAM: { label: 'Latin America', lat: -14.2, lng: -52.0, order: 7 },
    OCE: { label: 'Oceania', lat: -25.2, lng: 134.0, order: 8 },
    GLOBAL: { label: 'Global Hubs', lat: 25.2, lng: 55.3, order: 9 },
  }

  const normalizeGlobeRegion = (rawRegion?: string | null, rawCountry?: string | null): string => {
    const val = `${rawRegion ?? ''} ${rawCountry ?? ''}`.trim().toLowerCase()
    if (!val) return 'GLOBAL'
    if (/\b(in|india|ind|south asia|pk|pakistan|np|nepal|bd|bangladesh|lk|sri lanka)\b/.test(val)) return 'IN'
    if (/\b(sea|southeast asia|id|indonesia|my|malaysia|ph|philippines|th|thailand|sg|singapore|vn|vietnam|mm|myanmar|kh|cambodia|apac)\b/.test(val)) return 'SEA'
    if (/\b(kr|korea|south korea|jp|japan|cn|china|tw|taiwan|hk|hong kong|east asia)\b/.test(val)) return 'EA'
    if (/\b(eu|europe|emea|cis|uk|gb|united kingdom|de|germany|fr|france|es|spain|se|sweden|dk|denmark|pl|poland|ru|russia|ua|ukraine|tr|turkey)\b/.test(val)) return 'EU'
    if (/\b(na|north america|us|usa|united states|ca|canada|mx|mexico)\b/.test(val)) return 'NA'
    if (/\b(mena|middle east|saudi|saudi arabia|ksa|uae|ae|eg|egypt|iq|iraq|qa|qatar|kw|kuwait|jo|jordan)\b/.test(val)) return 'MENA'
    if (/\b(latam|br|brazil|south america|ar|argentina|cl|chile|co|colombia|pe|peru)\b/.test(val)) return 'LATAM'
    if (/\b(oce|oceania|au|australia|nz|new zealand)\b/.test(val)) return 'OCE'
    return 'GLOBAL'
  }

  const normalizeNaturalEarthCountry = (
    rawRegion?: string | null,
    rawCountry?: string | null
  ): string | undefined => {
    const resolved = resolveOrgCountry(rawRegion, rawCountry).trim()
    if (!resolved || resolved === 'Global') return undefined
    const lower = resolved.toLowerCase()
    const ALIASES: Record<string, string> = {
      in: 'India',
      ind: 'India',
      india: 'India',
      pk: 'Pakistan',
      pakistan: 'Pakistan',
      np: 'Nepal',
      nepal: 'Nepal',
      bd: 'Bangladesh',
      bangladesh: 'Bangladesh',
      lk: 'Sri Lanka',
      'sri lanka': 'Sri Lanka',
      us: 'United States of America',
      usa: 'United States of America',
      'united states': 'United States of America',
      'united states of america': 'United States of America',
      ca: 'Canada',
      canada: 'Canada',
      mx: 'Mexico',
      mexico: 'Mexico',
      br: 'Brazil',
      brazil: 'Brazil',
      ar: 'Argentina',
      argentina: 'Argentina',
      cl: 'Chile',
      chile: 'Chile',
      co: 'Colombia',
      colombia: 'Colombia',
      pe: 'Peru',
      peru: 'Peru',
      uk: 'United Kingdom',
      gb: 'United Kingdom',
      england: 'United Kingdom',
      'united kingdom': 'United Kingdom',
      de: 'Germany',
      germany: 'Germany',
      fr: 'France',
      france: 'France',
      es: 'Spain',
      spain: 'Spain',
      it: 'Italy',
      italy: 'Italy',
      pt: 'Portugal',
      portugal: 'Portugal',
      nl: 'Netherlands',
      netherlands: 'Netherlands',
      be: 'Belgium',
      belgium: 'Belgium',
      ch: 'Switzerland',
      switzerland: 'Switzerland',
      at: 'Austria',
      austria: 'Austria',
      pl: 'Poland',
      poland: 'Poland',
      se: 'Sweden',
      sweden: 'Sweden',
      dk: 'Denmark',
      denmark: 'Denmark',
      no: 'Norway',
      norway: 'Norway',
      fi: 'Finland',
      finland: 'Finland',
      ua: 'Ukraine',
      ukraine: 'Ukraine',
      ru: 'Russia',
      russia: 'Russia',
      'russian federation': 'Russia',
      by: 'Belarus',
      belarus: 'Belarus',
      uz: 'Uzbekistan',
      uzbekistan: 'Uzbekistan',
      tr: 'Turkey',
      tur: 'Turkey',
      turkey: 'Turkey',
      türkiye: 'Turkey',
      cz: 'Czechia',
      czechia: 'Czechia',
      'czech republic': 'Czechia',
      kr: 'South Korea',
      korea: 'South Korea',
      'south korea': 'South Korea',
      jp: 'Japan',
      japan: 'Japan',
      cn: 'China',
      china: 'China',
      tw: 'Taiwan',
      taiwan: 'Taiwan',
      mn: 'Mongolia',
      mongolia: 'Mongolia',
      id: 'Indonesia',
      indonesia: 'Indonesia',
      my: 'Malaysia',
      malaysia: 'Malaysia',
      ph: 'Philippines',
      philippines: 'Philippines',
      th: 'Thailand',
      thailand: 'Thailand',
      vn: 'Vietnam',
      vietnam: 'Vietnam',
      mm: 'Myanmar',
      myanmar: 'Myanmar',
      kh: 'Cambodia',
      cambodia: 'Cambodia',
      sg: 'Malaysia',
      singapore: 'Malaysia',
      sa: 'Saudi Arabia',
      ksa: 'Saudi Arabia',
      saudi: 'Saudi Arabia',
      'saudi arabia': 'Saudi Arabia',
      ae: 'United Arab Emirates',
      uae: 'United Arab Emirates',
      'united arab emirates': 'United Arab Emirates',
      qa: 'Qatar',
      qatar: 'Qatar',
      kw: 'Kuwait',
      kuwait: 'Kuwait',
      eg: 'Egypt',
      egypt: 'Egypt',
      jo: 'Jordan',
      jordan: 'Jordan',
      iq: 'Iraq',
      iraq: 'Iraq',
      au: 'Australia',
      australia: 'Australia',
      nz: 'New Zealand',
      'new zealand': 'New Zealand',
      za: 'South Africa',
      'south africa': 'South Africa',
      kz: 'Kazakhstan',
      kazakhstan: 'Kazakhstan',
    }
    return ALIASES[lower]
  }

  const bucketMap = new Map<string, { items: GlobeEntityItem[]; totalCount: number; seenNames: Set<string> }>()
  for (const k of Object.keys(GLOBE_REGION_META)) {
    bucketMap.set(k, { items: [], totalCount: 0, seenNames: new Set() })
  }

  const sortedOrgsForGlobe = [...orgsList].sort((a, b) => {
    const aScore = a.teamsCount + a.playersCount + a.creatorsCount
    const bScore = b.teamsCount + b.playersCount + b.creatorsCount
    return bScore - aScore || a.name.localeCompare(b.name)
  })

  const allGlobeEntities: GlobeEntityItem[] = []
  const seenGlobalIds = new Set<string>()
  const perCountryCount = new Map<string, number>()

  // Pass 1: Ensure every country gets represented first (up to 12 orgs per country, logo preferred)
  // Pass 2: Fill remaining capacity with top-ranked orgs across the globe
  const appendOrgToGlobe = (o: (typeof sortedOrgsForGlobe)[number], requireLogo: boolean) => {
    const resolvedCountry = resolveOrgCountry(o.region, o.country)
    const rKey = normalizeGlobeRegion(o.region, resolvedCountry)
    const countryName = normalizeNaturalEarthCountry(o.region, o.country)
    if (requireLogo && !o.logoUrl) return
    const cleanName = o.name.trim().toLowerCase()
    if (seenGlobalIds.has(cleanName)) return
    const cKey = (countryName || rKey).toLowerCase()
    const currentInCountry = perCountryCount.get(cKey) ?? 0
    if (currentInCountry >= 12 && allGlobeEntities.length >= 600) return

    const item: GlobeEntityItem = {
      id: `org-${o.id}`,
      name: o.name,
      shortCode: o.shortCode || o.name.slice(0, 4).toUpperCase(),
      logoUrl: o.logoUrl || '',
      href: `/orgs/${o.slug}`,
      regionKey: rKey,
      regionLabel: GLOBE_REGION_META[rKey].label,
      countryName,
      kind: 'org',
      metricLabel: o.teamsCount > 0 ? `${o.teamsCount} squads` : undefined,
    }
    if (allGlobeEntities.length < 1200) {
      seenGlobalIds.add(cleanName)
      perCountryCount.set(cKey, currentInCountry + 1)
      allGlobeEntities.push(item)
    }
    const bucket = bucketMap.get(rKey)!
    if (o.logoUrl && !bucket.seenNames.has(cleanName) && bucket.items.length < 18) {
      bucket.seenNames.add(cleanName)
      bucket.items.push(item)
    }
  }

  // Count total orgs per region
  for (const o of sortedOrgsForGlobe) {
    const resolvedCountry = resolveOrgCountry(o.region, o.country)
    const rKey = normalizeGlobeRegion(o.region, resolvedCountry)
    bucketMap.get(rKey)!.totalCount += 1
  }

  // Pass 1: orgs with logos across all countries
  for (const o of sortedOrgsForGlobe) {
    appendOrgToGlobe(o, true)
  }
  // Pass 2: include orgs without logos too so smaller countries (e.g. Russia, KZ, etc.) still show details
  for (const o of sortedOrgsForGlobe) {
    appendOrgToGlobe(o, false)
  }

  for (const t of teamsList) {
    const rKey = normalizeGlobeRegion(t.region, null)
    const countryName = normalizeNaturalEarthCountry(t.region, null)
    const bucket = bucketMap.get(rKey)!
    const cleanName = t.name.trim().toLowerCase()
    const item: GlobeEntityItem = {
      id: `team-${t.id}`,
      name: t.name,
      shortCode: t.tag || t.name.slice(0, 4).toUpperCase(),
      logoUrl: t.logoUrl || '',
      href: `/team/${t.slug}?game=${t.gameSlug}`,
      regionKey: rKey,
      regionLabel: GLOBE_REGION_META[rKey].label,
      countryName,
      kind: 'team',
      metricLabel: t.gameSlug.toUpperCase(),
    }
    if (!seenGlobalIds.has(cleanName) && allGlobeEntities.length < 1500) {
      seenGlobalIds.add(cleanName)
      allGlobeEntities.push(item)
    }
    if (t.logoUrl && !bucket.seenNames.has(cleanName) && bucket.items.length < 18) {
      bucket.seenNames.add(cleanName)
      bucket.items.push(item)
    }
  }

  const globeRegions: GlobeRegionBucket[] = Object.entries(GLOBE_REGION_META)
    .map(([key, meta]) => {
      const b = bucketMap.get(key)!
      return {
        key,
        label: meta.label,
        lat: meta.lat,
        lng: meta.lng,
        totalCount: b.totalCount || b.items.length,
        items: b.items,
        order: meta.order,
      }
    })
    .filter((b) => b.items.length > 0)
    .sort((a, b) => a.order - b.order)
    .map((b) => ({
      key: b.key,
      label: b.label,
      lat: b.lat,
      lng: b.lng,
      totalCount: b.totalCount,
      items: b.items,
    }))

  const allContests = pickemArena?.contests ?? []
  const openContestsCount = allContests.filter((c) => c.status === 'open').length

  return (
    <div className="min-h-screen pb-14 text-white sm:pb-20">
      {/* 1. CLEAN MATTE EDITORIAL HERO (Zero disco glow) */}
      <section className="et-home-hero-background relative overflow-hidden border-b border-white/[0.08] pt-20 pb-6 sm:pt-24 sm:pb-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C4B5FD]/80 to-transparent"
        />

        <div className="relative z-10 mx-auto max-w-[1600px] px-3.5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-y-5 sm:gap-y-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-x-12 lg:gap-y-0">
            {/* LEFT: Clean Editorial Statement (zero pill spam) */}
            {/* LEFT: Clean Editorial Headline (zero repetitive eyebrow) */}
            <div className="lg:col-start-1 lg:row-start-1">
              <h1 className="font-heading text-3xl leading-[1.05] font-black tracking-tight text-white uppercase sm:text-5xl xl:text-[58px]">
                Every stat. Every roster.{' '}
                <span className="text-[#C4B5FD]">
                  Every game.
                </span>
              </h1>

              <p className="mt-2.5 max-w-xl text-[13px] leading-relaxed text-[#A1A1AA] sm:mt-4 sm:text-base">
                {shell.settings.heroSubheadline ||
                  'Broadcast-grade standings, verified player leaderboards, real-time roster moves, and interactive 8K tactical maps.'}
              </p>

              <div className="mt-4 max-w-xl sm:mt-6 [&_button]:w-full [&_button]:justify-start">
                <HeroSearchButton />
              </div>
            </div>

            {/* RIGHT: Interactive 3D Regional & Country Esports Globe */}
            <div className="relative lg:col-start-2 lg:row-span-3">
              <RegionalOrgsGlobe
                regions={globeRegions}
                allEntities={allGlobeEntities}
                totalOrgs={homeSummary.counts.orgs}
                totalTeams={teamsList.length}
                variant="hero"
              />
            </div>

            {/* Clean Divided Stat Strip (exact minimalist telemetry style) */}
            <div className="mt-0 grid grid-cols-2 border-y border-white/[0.12] px-3 py-3 sm:mt-0 sm:grid-cols-4 sm:px-0 sm:py-5 lg:mt-7">
              {[
                { label: 'Tournaments', value: tournaments.length, href: '/tournaments' },
                { label: 'Players', value: homeSummary.counts.players, href: '/players' },
                { label: 'Orgs', value: homeSummary.counts.orgs, href: '/orgs' },
                { label: 'Games', value: shell.games.length, href: '/games' },
              ].map((s, idx) => (
                <Link
                  key={s.label}
                  href={s.href}
                  className={`group block transition-opacity hover:opacity-85 ${
                    idx % 2 === 0
                      ? 'border-r border-white/[0.12] pr-3 sm:pr-6'
                      : 'pl-3'
                  } ${
                    idx < 2
                      ? 'border-b border-white/[0.12] pb-3 sm:border-b-0 sm:pb-0'
                      : 'pt-3 sm:pt-0'
                  } ${idx > 0 ? 'sm:pl-6' : 'sm:pl-0'} ${
                    idx < 3 ? 'sm:border-r sm:border-white/[0.12]' : ''
                  }`}
                >
                  <p className="font-heading text-2xl font-extrabold tracking-tight text-white tabular-nums sm:text-[26px]">
                    {s.value.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs font-medium text-zinc-400">
                    {s.label}
                  </p>
                </Link>
              ))}
            </div>

            <div className="-mt-5 sm:-mt-6 lg:col-start-1 lg:row-start-3 lg:mt-0">
              <HeroPredictionCard openCount={openContestsCount} />
            </div>
          </div>

          {/* Continuously Moving All-Games Carousel with Navigation Controls */}
          <HeroGamesCarousel
            games={orderedGames.map((g) => ({
              id: g.id,
              slug: g.slug,
              name: g.name,
              shortName: g.shortName,
              logoUrl: g.logoUrl,
            }))}
          />
            </div>
          </section>

          <main className="mx-auto max-w-[1600px] space-y-6 px-3.5 pt-6 sm:space-y-7 sm:px-6 sm:pt-8 lg:px-8">
            {/* LIVE / FEATURED MATCHES STRIP (Esports Charts vertical-ribbon style) */}
            {(() => {
              const allSeriesLive = [
                ...(valDetail?.matches ?? []).map((m) => ({ ...m, gameSlug: 'valorant', eventName: valEvent?.name ?? 'VALORANT', href: valEvent ? tournamentProfileHref(valEvent.gameSlug, valEvent.slug) : '/valorant' })),
                ...(cs2Detail?.matches ?? []).map((m) => ({ ...m, gameSlug: 'cs2', eventName: cs2Event?.name ?? 'CS2', href: cs2Event ? tournamentProfileHref(cs2Event.gameSlug, cs2Event.slug) : '/cs2' })),
                ...(lolDetail?.matches ?? []).map((m) => ({ ...m, gameSlug: 'lol', eventName: lolEvent?.name ?? 'LoL', href: lolEvent ? tournamentProfileHref(lolEvent.gameSlug, lolEvent.slug) : '/lol' })),
              ].filter((m) => m.teamAName && m.teamBName)

              const globalLiveMapped = globalLiveMatches
                .filter((m) => m.teamAName && m.teamBName)
                .map((m) => ({
                  id: m.id,
                  gameSlug: m.gameSlug,
                  eventName: m.eventName,
                  href: tournamentProfileHref(m.gameSlug, m.tournamentSlug),
                  status: m.status,
                  bestOf: m.bestOf,
                  teamAName: m.teamAName,
                  teamATag: m.teamATag,
                  teamALogoUrl: m.teamALogoUrl,
                  teamBName: m.teamBName,
                  teamBTag: m.teamBTag,
                  teamBLogoUrl: m.teamBLogoUrl,
                }))

              const liveSeriesCards = (
                globalLiveMapped.length > 0
                  ? globalLiveMapped
                  : allSeriesLive.filter((m) => m.status === 'live')
              ).slice(0, 4)

              const fallbackCards =
                liveSeriesCards.length > 0
                  ? liveSeriesCards
                  : allSeriesLive.slice(0, 3)

              const eventFallbackPool =
                liveTournaments.length > 0
                  ? liveTournaments.slice(0, 3)
                  : [...upcomingTournaments, ...recentTournaments].slice(0, 3)

              const usingEventFallback = fallbackCards.length === 0 && eventFallbackPool.length > 0

              if (fallbackCards.length === 0 && !usingEventFallback) return null

              const hasAnyLive = liveSeriesCards.length > 0 || (usingEventFallback && liveTournaments.length > 0)

              return (
                <section aria-label={hasAnyLive ? 'Live matches' : 'Featured matches'} className="pb-2">
                  <div className="mb-4 flex items-center justify-between sm:mb-5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#16161C]">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            hasAnyLive
                              ? 'animate-pulse bg-[#FF5A52] shadow-[0_0_8px_rgba(255,90,82,0.85)]'
                              : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.65)]'
                          }`}
                        />
                      </span>
                      <h2 className="font-heading text-base font-black tracking-tight text-white">
                        {hasAnyLive ? 'LIVE matches' : 'Featured matches'}
                      </h2>
                    </div>
                    <Link href="/live" className="font-mono text-[11px] font-semibold text-[#9CA3AF] hover:text-white">
                      Live Hub →
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5 xl:grid-cols-3">
                    {usingEventFallback
                      ? eventFallbackPool.map((t) => {
                        const gLogo = shell.games.find((g) => g.slug === t.gameSlug)?.logoUrl ?? null
                        const isLiveEvt = t.status === 'live'
                        const isUpcomingEvt = t.status === 'upcoming'
                        return (
                          <Link
                            key={t.id}
                            href={tournamentProfileHref(t.gameSlug, t.slug)}
                            className="group flex min-h-[94px] overflow-hidden rounded-xl border border-white/[0.08] bg-[#1A181F] transition hover:border-white/[0.2] sm:min-h-[84px]"
                          >
                            <div className={`flex w-7 shrink-0 items-center justify-center ${isLiveEvt ? 'bg-[#3C1E21]' : 'bg-[#23212C]'}`}>
                              <span
                                className={`-rotate-90 font-mono text-[8px] font-black tracking-[0.14em] uppercase ${
                                  isLiveEvt
                                    ? 'text-[#FF5A52]'
                                    : isUpcomingEvt
                                      ? 'text-amber-300'
                                      : 'text-[#9CA3AF]'
                                }`}
                              >
                                {isLiveEvt ? 'LIVE' : isUpcomingEvt ? 'SOON' : 'EVENT'}
                              </span>
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 px-4 py-3">
                              <div className="flex items-center gap-2 truncate text-sm font-bold text-white">
                                <LogoMark name={t.shortName || t.name} logoUrl={t.logoUrl} size="xs" />
                                <span className="truncate">{t.name}</span>
                              </div>
                              <div className="flex items-center gap-1.5 truncate text-xs text-[#9CA3AF]">
                                {gLogo && (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img src={gLogo} alt="" className="h-3.5 w-3.5 shrink-0 rounded-[2px] object-contain" />
                                )}
                                <span className="truncate uppercase">{t.gameSlug} · {t.tier}</span>
                              </div>
                            </div>
                            <div className="flex w-11 shrink-0 items-center justify-center border-l border-white/[0.06] bg-white/[0.05] text-white/80 transition group-hover:bg-white/[0.1] group-hover:text-white">
                              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                            </div>
                          </Link>
                        )
                      })
                      : fallbackCards.map((m) => {
                        const gLogo = shell.games.find((g) => g.slug === m.gameSlug)?.logoUrl ?? null
                        const isLive = m.status === 'live'
                        return (
                          <Link
                            key={m.id}
                            href={m.href}
                            className="group flex min-h-[94px] overflow-hidden rounded-xl border border-white/[0.08] bg-[#1A181F] transition hover:border-white/[0.2] sm:min-h-[84px]"
                          >
                            <div className={`flex w-7 shrink-0 items-center justify-center ${isLive ? 'bg-[#3C1E21]' : 'bg-[#23212C]'}`}>
                              <span className={`-rotate-90 font-mono text-[9px] font-black tracking-[0.16em] uppercase ${isLive ? 'text-[#FF5A52]' : 'text-[#9CA3AF]'}`}>
                                {isLive ? 'LIVE' : m.bestOf ? `BO${m.bestOf}` : 'MATCH'}
                              </span>
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 px-4 py-3">
                              <div className="flex items-center gap-2 truncate text-sm font-bold text-white">
                                <LogoMark name={m.teamATag || m.teamAName || 'A'} logoUrl={m.teamALogoUrl ?? resolveLogo(m.teamAName)} size="xs" />
                                <span className="truncate">{m.teamATag || m.teamAName}</span>
                                <span className="font-mono text-[11px] font-semibold text-[#9CA3AF]">VS</span>
                                <LogoMark name={m.teamBTag || m.teamBName || 'B'} logoUrl={m.teamBLogoUrl ?? resolveLogo(m.teamBName)} size="xs" />
                                <span className="truncate">{m.teamBTag || m.teamBName}</span>
                              </div>
                              <div className="flex items-center gap-1.5 truncate text-xs text-[#9CA3AF]">
                                {gLogo && (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img src={gLogo} alt="" className="h-3.5 w-3.5 shrink-0 rounded-[2px] object-contain" />
                                )}
                                <span className="truncate">{m.eventName}</span>
                              </div>
                            </div>
                            <div className="flex w-11 shrink-0 items-center justify-center border-l border-white/[0.06] bg-white/[0.05] text-white/80 transition group-hover:bg-white/[0.1] group-hover:text-white">
                              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                            </div>
                          </Link>
                        )
                      })}
                  </div>
                </section>
              )
            })()}

            {/* 2. BENTO SHOWCASE: Featured Standings (wide) + 8K Map Studio (visual) + Rostermania */}
            <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,0.85fr)]">
              {/* LEFT: Featured Standings Table + Vertical Bar Visual */}
              <div className="space-y-4">
                <PowerDistributionCarousel slides={powerSlides} />

                {/* Featured Event Broadcast Standings Table (Gold/Silver/Bronze + Inline Visual Split Bars) */}
                {leadTournament && leadStandings.length > 0 && (() => {
                  const maxTotal = Math.max(1, ...leadStandings.map((r) => r.totalPoints ?? 0))
                  return (
                    <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#101014]">
                      <div className="relative flex flex-wrap items-center justify-between gap-3 overflow-hidden border-b border-white/[0.08] bg-[#15151A] px-5 py-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img loading="lazy" decoding="async" src="/home-bgmi-card-bg.webp"
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 h-full w-full min-h-full min-w-full object-cover object-center opacity-40"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#101014]/95 via-[#101014]/75 to-transparent"
                        />
                        <div className="relative z-10 flex min-w-0 items-center gap-3.5">
                          <LogoMark name={leadTournament.shortName || leadTournament.name} logoUrl={leadTournament.logoUrl} size="md" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-[10px] font-bold tracking-[0.2em] text-amber-300 uppercase">
                                {leadTournament.gameSlug.toUpperCase()} · {leadTournament.tier} Standings
                              </p>
                              {leadTournament.status === 'live' && (
                                <span className="inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-400 uppercase">
                                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                                  Ongoing
                                </span>
                              )}
                            </div>
                            <h2 className="mt-0.5 truncate font-heading text-lg font-black tracking-tight text-white uppercase">
                              {leadTournament.name}
                            </h2>
                            <p className="mt-0.5 font-mono text-[10px] text-[#9CA3AF]">
                              Top {leadStandings.length} of {leadTournament.standings?.length ?? leadStandings.length} teams · {formatPrize(leadTournament.prizePoolUsd, leadTournament.prizePoolInr)}
                            </p>
                          </div>
                        </div>
                        <Link
                          href={tournamentProfileHref(leadTournament.gameSlug, leadTournament.slug)}
                          className="relative z-10 inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-[#09090D] transition hover:bg-amber-300"
                        >
                          Full Leaderboard <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                      <div className="w-full overflow-x-auto sm:overflow-x-visible">
                        <table className="w-full table-fixed text-left text-xs sm:table-auto">
                          <thead>
                            <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[9.5px] font-bold tracking-[0.1em] text-[#9CA3AF] uppercase sm:text-[10px] sm:tracking-[0.14em]">
                              <th className="w-8 py-2.5 pl-2.5 sm:w-auto sm:pl-5">#</th>
                              <th className="py-2.5 pr-1 sm:pr-3">Team</th>
                              <th className="w-8 px-1 py-2.5 text-center sm:w-auto sm:px-2">M</th>
                              <th className="w-9 px-1 py-2.5 text-center sm:w-auto sm:px-2">
                                <span className="sm:hidden">W</span>
                                <span className="hidden sm:inline">WWCD</span>
                              </th>
                              <th className="hidden px-2 py-2.5 text-center md:table-cell">Rank</th>
                              <th className="w-9 px-1 py-2.5 text-center sm:w-auto sm:px-2">
                                <span className="sm:hidden">K</span>
                                <span className="hidden sm:inline">Kills</span>
                              </th>
                              <th className="hidden px-3 py-2.5 text-center sm:table-cell">Playstyle Split</th>
                              <th className="hidden px-2 py-2.5 text-center sm:table-cell">Avg/M</th>
                              <th className="w-12 py-2.5 pr-2.5 text-right sm:w-auto sm:pr-5">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.05]">
                            {leadStandings.map((row, idx) => {
                              const total = row.totalPoints ?? 0
                              const elims = row.rawElims ?? row.elimPoints ?? 0
                              const matches = Math.max(1, row.matchesPlayed ?? 1)
                              const rankPts = Math.max(0, total - elims)
                              const killShare = total > 0 ? Math.min(100, Math.round((elims / total) * 100)) : 50
                              const placeShare = 100 - killShare
                              const avgPts = (total / matches).toFixed(1)
                              const barPct = Math.max(12, Math.round((total / maxTotal) * 100))
                              const isGold = idx === 0
                              const isSilver = idx === 1
                              const isBronze = idx === 2
                              return (
                                <tr
                                  key={row.teamId}
                                  className={`relative border-l-2 transition hover:bg-white/[0.05] ${isGold
                                    ? 'border-l-amber-400 bg-gradient-to-r from-amber-500/20 via-amber-500/[0.06] to-transparent'
                                    : isSilver
                                      ? 'border-l-zinc-300 bg-gradient-to-r from-zinc-200/12 via-white/[0.03] to-transparent'
                                      : isBronze
                                        ? 'border-l-orange-500 bg-gradient-to-r from-orange-500/14 via-orange-500/[0.03] to-transparent'
                                        : 'border-l-transparent'
                                    }`}
                                >
                                  <td className="py-2.5 pl-2.5 font-heading text-xs font-black tabular-nums sm:py-3 sm:pl-4 sm:text-sm">
                                    <span className={isGold ? 'text-amber-300' : isSilver ? 'text-zinc-200' : isBronze ? 'text-orange-400' : 'text-[#9CA3AF]'}>
                                      #{idx + 1}
                                    </span>
                                  </td>
                                  <td className="min-w-0 py-2.5 pr-1 sm:py-3 sm:pr-3">
                                    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
                                      <LogoMark name={row.teamName} logoUrl={resolveLogo(row.teamName, row.teamId)} size="sm" />
                                      <span className="truncate font-heading text-[12px] font-bold tracking-tight text-white sm:text-[13px]">
                                        {row.teamName}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-1 py-2.5 text-center font-mono text-[11px] text-[#A1A1AA] tabular-nums sm:px-2 sm:py-3 sm:text-xs">{row.matchesPlayed ?? 0}</td>
                                  <td className="px-1 py-2.5 text-center font-mono text-[11px] font-bold text-amber-300 tabular-nums sm:px-2 sm:py-3 sm:text-xs">{row.wwcd ?? 0}</td>
                                  <td className="hidden px-2 py-3 text-center font-mono text-xs text-[#C4B5FD] tabular-nums md:table-cell">{rankPts}</td>
                                  <td className="px-1 py-2.5 text-center font-mono text-[11px] font-bold text-white tabular-nums sm:px-2 sm:py-3 sm:text-xs">{elims}</td>
                                  <td className="hidden px-3 py-3 sm:table-cell">
                                    <div className="mx-auto flex w-24 flex-col gap-1">
                                      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                                        <div className="bg-[#8B5CF6]" style={{ width: `${placeShare}%` }} title={`Placement: ${placeShare}%`} />
                                        <div className="bg-amber-400" style={{ width: `${killShare}%` }} title={`Kills: ${killShare}%`} />
                                      </div>
                                      <div className="flex justify-between font-mono text-[8px] text-[#9CA3AF] tabular-nums">
                                        <span>P {placeShare}%</span>
                                        <span>K {killShare}%</span>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="hidden px-2 py-3 text-center font-mono text-xs text-[#D4D4D8] tabular-nums sm:table-cell">{avgPts}</td>
                                  <td className="py-2.5 pr-2.5 text-right sm:py-3 sm:pr-5">
                                    <div className="ml-auto flex w-10 flex-col items-end gap-1 sm:w-16">
                                      <span className={`font-heading text-[13px] font-black tabular-nums sm:text-sm ${isGold ? 'text-amber-300' : 'text-white'}`}>
                                        {total}
                                      </span>
                                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                                        <div
                                          className={`h-full rounded-full ${isGold ? 'bg-amber-400' : isSilver ? 'bg-zinc-300' : isBronze ? 'bg-orange-400' : 'bg-[#8B5CF6]'}`}
                                          style={{ width: `${barPct}%` }}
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
                    </div>
                  )
                })()}
              </div>

              {/* RIGHT: 8K Map Studio Visual Card + Rostermania Wire */}
              <div className="flex flex-col gap-4">
                {/* ACTUAL VISUAL ARTWORK: 8K Map Studio Banner Card */}
                {/* Clean Map Studio Card */}
                <Link
                  href="/bgmi/maps"
                  className="group relative flex min-h-[210px] flex-col justify-end overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111116] p-5 transition duration-200 hover:border-white/[0.2]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img loading="lazy" decoding="async" src="/home-map-studio-bg.webp"
                    alt="Erangel 8K tactical map"
                    className="pointer-events-none absolute inset-0 h-full w-full min-h-full min-w-full object-cover object-center opacity-85 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07060B] via-[#06120F]/65 to-transparent" />
                  <div className="relative z-10">
                    <p className="text-[10px] font-bold tracking-[0.2em] text-emerald-300 uppercase">
                      Interactive Tactical Maps
                    </p>
                    <h3 className="mt-1 font-heading text-2xl font-black tracking-tight text-white uppercase">
                      Map Studio
                    </h3>
                    <p className="mt-1 text-xs text-[#D4D4D8]">
                      Interactive caster &amp; analyst board for BGMI, PUBG &amp; PUBGM. Pin real team logos, map drop spots, draw zone rotations, measure distances, and export 2K graphics for streams or Instagram.
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-300 group-hover:text-white">
                    </span>
                    <div className="mt-3 grid grid-cols-3 gap-1.5 font-mono text-[9px] font-bold text-[#D4D4D8] uppercase">
                      <span className="rounded border border-white/10 bg-black/50 px-2 py-1 text-center sm:backdrop-blur-sm">1. Pick Map</span>
                      <span className="rounded border border-white/10 bg-black/50 px-2 py-1 text-center sm:backdrop-blur-sm">2. Pin &amp; Draw</span>
                      <span className="rounded border border-white/10 bg-black/50 px-2 py-1 text-center sm:backdrop-blur-sm">3. Export 2K</span>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-300 group-hover:text-white">Launch Map Studio <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>

                {/* Rostermania Wire — Clean Editorial with Smooth Hover Motion */}
                <div className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111115]">
                  <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-rose-500/80 via-amber-400/50 to-transparent" />
                  <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#15151A] px-5 py-3.5">
                    <h2 className="flex items-center gap-2 font-heading text-sm font-black tracking-tight text-white uppercase">
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="h-5 w-5 shrink-0"
                      >
                        <defs>
                          <linearGradient id="rm-grad" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#FBBF24" />
                            <stop offset="100%" stopColor="#F43F5E" />
                          </linearGradient>
                        </defs>
                        <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#rm-grad)" fillOpacity="0.16" stroke="url(#rm-grad)" strokeWidth="1.5" />
                        <path d="M6.5 9.2h9.2l-2-2M17.5 14.8H8.3l2 2" fill="none" stroke="url(#rm-grad)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        <circle cx="17.2" cy="9.2" r="1.2" fill="#FBBF24" />
                        <circle cx="6.8" cy="14.8" r="1.2" fill="#F43F5E" />
                      </svg>
                      Rostermania Wire
                    </h2>
                    <Link href="/transfers" className="font-mono text-[10px] font-semibold text-[#A1A1AA] transition hover:text-white">
                      All Moves →
                    </Link>
                  </div>
                  <div className="flex flex-1 flex-col justify-between divide-y divide-white/[0.05]">
                    {activeTransfers.length === 0 ? (
                      <p className="px-5 py-6 text-center text-xs text-[#9CA3AF]">No recent transfers.</p>
                    ) : (
                      activeTransfers.map((tr) => {
                        const gLogo = shell.games.find((g) => g.slug === tr.gameSlug)?.logoUrl ?? null
                        const pPhoto = transferPhotoById.get(tr.id) ?? null
                        return (
                          <Link
                            key={tr.id}
                            href="/transfers"
                            className="group relative flex min-h-[68px] flex-1 items-center justify-between gap-3 overflow-hidden border-l-2 border-l-transparent pr-5 transition-all duration-200 hover:border-l-amber-400 hover:bg-white/[0.04]"
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-3 self-stretch">
                              <div className="relative flex w-14 shrink-0 items-center justify-center self-stretch overflow-hidden sm:w-[68px]">
                                {pPhoto ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={pPhoto}
                                    alt={tr.playerIgn}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                                  />
                                ) : (
                                  <span className="flex h-full w-full items-center justify-center bg-[#15151C] font-heading text-xs font-black text-[#9CA3AF] uppercase">
                                    {tr.playerIgn.slice(0, 2)}
                                  </span>
                                )}
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-[#111115] to-transparent"
                                />
                              </div>
                              <div className="min-w-0 py-2.5">
                                <p className="truncate font-heading text-sm font-black tracking-tight text-white uppercase transition-colors group-hover:text-amber-200 sm:text-[15px]">
                                  {tr.playerIgn}
                                </p>
                                <p className="mt-0.5 flex items-center truncate font-mono text-[10px] text-[#A1A1AA]">
                                  <span className="truncate">{tr.fromTeamName || 'Free Agent'}</span>
                                  <span className="mx-1.5 inline-block text-amber-400 transition-transform duration-200 group-hover:translate-x-0.5">→</span>
                                  <span className="truncate font-semibold text-white">{tr.toTeamName || 'Free Agent'}</span>
                                </p>
                              </div>
                            </div>
                            {gLogo ? (
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center transition-transform duration-200 group-hover:scale-110">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={gLogo} alt={tr.gameSlug} title={tr.gameSlug.toUpperCase()} className="h-full w-full object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)]" />
                              </span>
                            ) : (
                              <span className="shrink-0 rounded border border-white/10 bg-white/[0.05] px-2 py-1 font-mono text-[10px] font-bold text-[#D4D4D8] uppercase">
                                {tr.gameSlug}
                              </span>
                            )}
                          </Link>
                        )
                      })
                    )}
                  </div>
                </div>

                {/* Dual Mini Feature Strip */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <Link
                    href="/predictions"
                    className="group relative flex min-h-[156px] flex-col justify-end overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0E0E13] p-4 transition duration-200 hover:border-amber-300/45 sm:min-h-[150px] sm:p-4"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img loading="lazy" decoding="async" src="/home-predictions-art.webp"
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full min-h-full min-w-full object-cover object-center opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-95"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0B10]/90 via-[#0B0B10]/55 to-transparent" />
                    <div className="relative z-10">
                      <p className="text-[9px] font-bold tracking-[0.2em] text-amber-300 uppercase">Pick&rsquo;Em</p>
                      <p className="mt-1 font-heading text-base font-black tracking-tight text-white uppercase">Predictions</p>
                      <p className="mt-0.5 text-[11px] text-[#D4D4D8]">Call winners &amp; climb rank</p>
                    </div>
                  </Link>

                  <Link
                    href="/contribute"
                    className="group relative flex min-h-[156px] flex-col justify-end overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0E0E13] p-4 transition duration-200 hover:border-[#C4B5FD]/45 sm:min-h-[150px] sm:p-4"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img loading="lazy" decoding="async" src="/home-contributor-art.webp"
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full min-h-full min-w-full object-cover object-center opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-95"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0B10]/90 via-[#0B0B10]/55 to-transparent" />
                    <div className="relative z-10">
                      <p className="text-[9px] font-bold tracking-[0.2em] text-[#C4B5FD] uppercase">Editorial Desk</p>
                      <p className="mt-1 font-heading text-base font-black tracking-tight text-white uppercase">Contribute</p>
                      <p className="mt-0.5 text-[11px] text-[#D4D4D8]">Track rosters &amp; stats</p>
                    </div>
                  </Link>
                </div>

            {/* More on Platform · Discovery Tools */}
            <div className="rounded-2xl border border-white/[0.09] bg-[#111115] p-3.5 sm:p-4">
              <div className="mb-2.5 flex items-center justify-between gap-2 sm:mb-3">
                <div>
                  <p className="text-[9px] font-bold tracking-[0.2em] text-[#9CA3AF] uppercase">More on Platform</p>
                  <p className="mt-0.5 font-heading text-sm font-black tracking-tight text-white uppercase">Discovery &amp; Tools</p>
                </div>
                <Link href="/rankings" className="font-mono text-[10px] font-bold text-[#9CA3AF] uppercase hover:text-white">
                  Rankings →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: 'Contributors', sub: 'Editor board', href: '/contributors' },
                  { label: 'Glossary', sub: 'Terms & stats', href: '/glossary' },
                  { label: 'Submit Data', sub: 'Tips & fixes', href: '/submit' },
                  { label: 'About', sub: 'Our mission', href: '/about' },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5 transition hover:border-white/20 hover:bg-white/[0.06]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-heading text-[11px] font-bold text-white uppercase">{item.label}</p>
                      <p className="truncate text-[9px] text-[#9CA3AF]">{item.sub}</p>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                  </Link>
                ))}
              </div>

            </div>
              </div>
            </section>

            {/* 2B. MULTI-GAME NATIVE FORMAT SHOWCASE (1v1 Series vs MOBA vs BR) */}
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-cyan-300 uppercase">
                    Native Match Formats
                  </p>
                  <h2 className="font-heading text-lg font-extrabold text-white">
                    Across Competitive Esports
                  </h2>
                </div>
                <Link
                  href="/games"
                  className="font-mono text-[11px] font-semibold text-[#A1A1AA] hover:text-white"
                >
                  Explore all {shell.games.length} titles →
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                {seriesShowcases.map((sc) => (
                  <div
                    key={sc.slug}
                    className={`group/sc relative overflow-hidden border p-0 transition duration-200 hover:-translate-y-0.5 ${sc.borderClass}`}
                  >
                    {/* Bespoke Local Game-World Backdrop (zero cloud storage / zero watermark logo) */}
                    {sc.bannerUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={sc.bannerUrl}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 h-full w-full min-h-full min-w-full object-cover object-center opacity-75 transition duration-500 group-hover/sc:scale-105 group-hover/sc:opacity-90"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0B10]/85 via-[#0B0B10]/55 to-transparent"
                    />
                    <div className="relative z-10 flex items-center justify-between border-b border-white/[0.08] bg-black/25 px-4 py-3">
                      <div>
                        <h3 className="font-heading text-sm font-black tracking-tight text-white uppercase">{sc.name}</h3>
                        <p className="text-[10px] font-medium tracking-wider text-[#9CA3AF] uppercase">{sc.badge}</p>
                      </div>
                      <Link
                        href={sc.href}
                        className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#D4D4D8] hover:text-white"
                      >
                        Open <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>

                    {sc.matches.length > 0 ? (
                      <div className="relative z-10 divide-y divide-white/[0.08]">
                        {sc.matches.map((m) => (
                          <Link
                            key={m.id}
                            href={sc.href}
                            className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-4 py-3.5 transition hover:bg-white/[0.04]"
                          >
                            <div className="flex min-w-0 items-center justify-end gap-2">
                              <span className={`truncate text-xs font-bold ${m.isWinA ? 'text-white' : 'text-[#A1A1AA]'}`}>
                                {m.teamA}
                              </span>
                              <LogoMark name={m.teamA} logoUrl={m.teamALogo} size="sm" />
                            </div>

                            <div className="flex flex-col items-center px-2">
                              <div className="flex items-center gap-1.5 font-mono text-sm font-extrabold tabular-nums">
                                <span className={m.isWinA ? sc.scoreClass : 'text-[#9CA3AF]'}>{m.scoreA}</span>
                                <span className="text-[#52525B]">:</span>
                                <span className={m.isWinB ? sc.scoreClass : 'text-[#9CA3AF]'}>{m.scoreB}</span>
                              </div>
                              <span className="font-mono text-[8px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                                {m.meta}
                              </span>
                            </div>

                            <div className="flex min-w-0 items-center justify-start gap-2">
                              <LogoMark name={m.teamB} logoUrl={m.teamBLogo} size="sm" />
                              <span className={`truncate text-xs font-bold ${m.isWinB ? 'text-white' : 'text-[#A1A1AA]'}`}>
                                {m.teamB}
                              </span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    ) : sc.topTwo.length === 2 ? (
                      <Link href={`/${sc.slug}`} className="relative z-10 block px-4 py-5 transition hover:bg-white/[0.04]">
                        <p className="mb-3 text-center font-mono text-[9px] font-bold tracking-widest text-[#9CA3AF] uppercase">
                          Top Ranked Showdown
                        </p>
                        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                          <div className="flex flex-col items-center gap-1.5 text-center">
                            <LogoMark name={sc.topTwo[0].name} logoUrl={sc.topTwo[0].logo} size="lg" />
                            <span className="w-full truncate text-xs font-bold text-white">{sc.topTwo[0].name}</span>
                            <span className={`font-mono text-xs font-extrabold tabular-nums ${sc.scoreClass}`}>
                              {sc.topTwo[0].pts} PTS
                            </span>
                          </div>
                          <span className="font-mono text-xs font-extrabold text-[#52525B]">VS</span>
                          <div className="flex flex-col items-center gap-1.5 text-center">
                            <LogoMark name={sc.topTwo[1].name} logoUrl={sc.topTwo[1].logo} size="lg" />
                            <span className="w-full truncate text-xs font-bold text-white">{sc.topTwo[1].name}</span>
                            <span className="font-mono text-xs font-extrabold text-[#A1A1AA] tabular-nums">
                              {sc.topTwo[1].pts} PTS
                            </span>
                          </div>
                        </div>
                      </Link>
                    ) : (
                      <Link
                        href={`/${sc.slug}`}
                        className="relative z-10 flex items-center justify-between px-4 py-6 text-xs text-[#D4D4D8] hover:text-white"
                      >
                        <span>Explore {sc.name} tournaments, teams &amp; stats</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}

                    {sc.eventTitle && (
                      <div className="relative z-10 border-t border-white/[0.08] bg-black/30 px-4 py-2 font-mono text-[10px] text-[#A1A1AA]">
                        Event: <span className="font-semibold text-white">{sc.eventTitle}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* 2C. EARNINGS, PRIZE MONEY & PEAK VIEWERSHIP (Detailed Editorial) */}
            <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Top Tournaments by Prize Pool / Earnings */}
              {(() => {
                const maxPrizeScore = Math.max(
                  1,
                  ...topPrizeEvents.map((t) => (t.prizePoolUsd ?? 0) + (t.prizePoolInr ?? 0) / 84)
                )
                return (
                  <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111115]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-5 py-3.5">
                      <div>
                        <p className="text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                          Fresh on the Calendar
                        </p>
                        <h2 className="mt-0.5 font-heading text-base font-black tracking-tight text-white uppercase">
                          Newly Announced Tournaments
                        </h2>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-base font-extrabold text-amber-300 tabular-nums">
                          ${totalPrizeUsdEst >= 1_000_000 ? `${(totalPrizeUsdEst / 1_000_000).toFixed(1)}M+` : totalPrizeUsdEst.toLocaleString()}
                        </p>
                        <p className="text-[9px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
                          Total Tracked Pool
                        </p>
                      </div>
                    </div>
                    <div className="divide-y divide-white/[0.05]">
                      {topPrizeEvents.length === 0 ? (
                        <p className="px-5 py-6 text-center text-xs text-[#9CA3AF]">Prize pool data coming soon.</p>
                      ) : (
                        topPrizeEvents.map((t, idx) => {
                          const score = (t.prizePoolUsd ?? 0) + (t.prizePoolInr ?? 0) / 84
                          const barPct = Math.max(10, Math.round((score / maxPrizeScore) * 100))
                          return (
                            <Link
                              key={t.id}
                              href={tournamentProfileHref(t.gameSlug, t.slug)}
                              className="group block px-5 py-3 transition hover:bg-white/[0.03]"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                  <span className={`w-5 font-mono text-xs font-extrabold tabular-nums ${idx === 0 ? 'text-amber-300' : 'text-[#9CA3AF]'}`}>
                                    #{idx + 1}
                                  </span>
                                  <LogoMark name={t.shortName || t.name} logoUrl={t.logoUrl} size="sm" />
                                  <div className="min-w-0">
                                    <p className="truncate text-[13px] font-bold text-white group-hover:text-amber-200">{t.name}</p>
                                    <p className="font-mono text-[10px] text-[#9CA3AF] uppercase">
                                      {t.gameSlug} · {t.tier} · {formatDateShort(t.startsAt) ?? 'TBA'}
                                    </p>
                                  </div>
                                </div>
                                <div className="shrink-0 text-right">
                                  <p className={`font-mono text-sm font-extrabold tabular-nums ${idx === 0 ? 'text-amber-300' : 'text-white'}`}>
                                    {formatPrize(t.prizePoolUsd, t.prizePoolInr)}
                                  </p>
                                  <p className="font-mono text-[9px] text-[#9CA3AF] uppercase">
                                    {Math.round((score / Math.max(1, totalPrizeUsdEst)) * 100)}% share
                                  </p>
                                </div>
                              </div>
                              <div className="mt-2 ml-8 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                                <div
                                  className={`h-full rounded-full ${idx === 0 ? 'bg-amber-400' : 'bg-[#8B5CF6]/75'}`}
                                  style={{ width: `${barPct}%` }}
                                />
                              </div>
                            </Link>
                          )
                        })
                      )}
                    </div>
                    <div className="flex items-center justify-between border-t border-white/[0.06] bg-white/[0.02] px-5 py-2.5 text-[11px] text-[#9CA3AF]">
                      <span>Upcoming, ongoing &amp; announced events</span>
                  <Link href="/tournaments" className="font-semibold text-white hover:text-[#C4B5FD]">
                    All Tournaments →
                  </Link>
                    </div>
                  </div>
                )
              })()}

              {/* Peak Viewership & Broadcast Reach Card (Connected to D1 / CMS / MCP) */}
          {(() => {
            const fmtCompact = (n: number) => {
              if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`
              if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
              return n > 0 ? n.toLocaleString() : '—'
            }
            const withViewers = tournaments.filter((t) => (t.peakViewers ?? 0) > 0)
            const hasRealTelemetry = withViewers.length > 0
            const topPeakVal = hasRealTelemetry
              ? Math.max(...withViewers.map((t) => t.peakViewers ?? 0))
              : 0
            const totalHours = tournaments.reduce((sum, t) => sum + (t.hoursWatched ?? 0), 0)
            const avgOfEvents = withViewers.length
              ? Math.round(withViewers.reduce((sum, t) => sum + (t.avgViewers ?? 0), 0) / withViewers.length)
              : 0

            const viewershipEvents = [...tournaments]
              .sort((a, b) => {
                const pvDiff = (b.peakViewers ?? 0) - (a.peakViewers ?? 0)
                if (pvDiff !== 0) return pvDiff
                const aScore = (a.status === 'live' ? 10 : 0) + (a.tier?.toUpperCase().startsWith('S') ? 5 : 0)
                const bScore = (b.status === 'live' ? 10 : 0) + (b.tier?.toUpperCase().startsWith('S') ? 5 : 0)
                return bScore - aScore
              })
              .slice(0, 4)

            const maxRowPeak = Math.max(1, ...viewershipEvents.map((t) => t.peakViewers ?? 0))

            return (
              <div className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111115]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-5 py-3.5">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.18em] text-amber-300/90 uppercase">
                      {hasRealTelemetry ? 'Broadcast Telemetry · Live Data' : 'Broadcast Telemetry · Connected to CMS'}
                    </p>
                    <h2 className="mt-0.5 font-heading text-base font-black tracking-tight text-white uppercase">
                      Peak Viewership
                    </h2>
                  </div>
                  <Link href="/live" className="font-mono text-[10px] font-semibold text-[#A1A1AA] hover:text-white">
                    Live Hub →
                  </Link>
                </div>

                <div className="grid grid-cols-3 divide-x divide-white/[0.07] border-b border-white/[0.07] bg-white/[0.015]">
                  {[
                    { label: 'Peak Concurrent', value: fmtCompact(topPeakVal), note: hasRealTelemetry ? 'All-time high' : 'Set in CMS' },
                    { label: 'Hours Watched', value: fmtCompact(totalHours), note: hasRealTelemetry ? 'Across events' : 'Set in CMS' },
                    { label: 'Avg Viewers', value: fmtCompact(avgOfEvents), note: hasRealTelemetry ? 'Per broadcast' : 'Set in CMS' },
                  ].map((m, idx) => (
                    <div key={m.label} className="px-2 py-3 text-center sm:px-3 sm:py-3.5">
                      <p className={`font-heading text-lg font-black tracking-tight tabular-nums sm:text-[26px] ${idx === 0 ? 'text-amber-300' : 'text-white'}`}>
                        {m.value}
                      </p>
                      <p className="mt-0.5 font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">{m.label}</p>
                      <p className="text-[9px] text-[#9CA3AF]">{m.note}</p>
                    </div>
                  ))}
                </div>

                <div className="flex-1 divide-y divide-white/[0.05]">
                  {viewershipEvents.map((t, idx) => {
                    const gLogo = shell.games.find((g) => g.slug === t.gameSlug)?.logoUrl ?? null
                    const pv = t.peakViewers ?? 0
                    const pct = pv > 0 ? Math.max(8, Math.round((pv / maxRowPeak) * 100)) : 0
                    return (
                      <Link
                        key={t.id}
                        href={tournamentProfileHref(t.gameSlug, t.slug)}
                        className="group block px-5 py-3 transition hover:bg-white/[0.03]"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className={`w-5 font-mono text-xs font-extrabold tabular-nums ${idx === 0 ? 'text-amber-300' : 'text-[#9CA3AF]'}`}>
                              #{idx + 1}
                            </span>
                            {gLogo ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={gLogo} alt={t.gameSlug} className="h-5 w-5 shrink-0 object-contain" />
                            ) : (
                              <LogoMark name={t.shortName || t.name} logoUrl={t.logoUrl} size="xs" />
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-bold text-white group-hover:text-amber-200">{t.name}</p>
                              <p className="font-mono text-[9px] text-[#9CA3AF] uppercase">
                                {t.gameSlug} · {t.tier} · {t.standings?.length ? `${t.standings.length} teams` : t.status}
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            {pv > 0 ? (
                              <>
                                <p className={`font-mono text-sm font-black tracking-tight tabular-nums sm:text-base ${idx === 0 ? 'text-amber-300' : 'text-white'}`}>
                                  {pv.toLocaleString()}
                                </p>
                                <p className="font-mono text-[8px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                                  Peak Viewers
                                </p>
                              </>
                            ) : (
                              <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wider text-white/45 uppercase">
                                Awaiting data
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="mt-2 ml-8 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={`h-full rounded-full ${idx === 0 ? 'bg-amber-400' : idx === 1 ? 'bg-[#8B5CF6]' : 'bg-white/30'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </Link>
                    )
                  })}
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.06] bg-white/[0.02] px-5 py-2.5 text-[11px] text-[#9CA3AF]">
                  <span>{hasRealTelemetry ? 'Synced from tournaments & live streams' : 'Update in CMS or via MCP upsert_tournament'}</span>
                  <Link href="/tournaments" className="font-semibold text-white hover:text-[#C4B5FD]">
                    All Events →
                  </Link>
                </div>
              </div>
            )
          })()}
            </section>

            {/* 3. CODM WC-STYLE HIGH-DENSITY MINI LEADERBOARDS */}
            <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* MVP / Player Points — Matte BGMI Tactical Backdrop */}
              <div className="group/bgmi relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#101013]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy" decoding="async" src="/home-bgmi-card-bg.webp"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full min-h-full min-w-full object-cover object-center opacity-75 transition duration-500 group-hover/bgmi:scale-105 group-hover/bgmi:opacity-90"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0B10]/88 via-[#0B0B10]/60 to-transparent"
                />
                <div className="relative z-10 flex items-center justify-between border-b border-white/[0.08] bg-black/25 px-4 py-3">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.18em] text-amber-300/90 uppercase">
                      {defaultGameSlug.toUpperCase()} · Player Index
                    </p>
                    <h2 className="mt-0.5 font-heading text-base font-black tracking-tight text-white uppercase">
                      Top Players
                    </h2>
                  </div>
                  <Link href="/players" className="font-mono text-[10px] font-semibold text-[#D4D4D8] hover:text-white">
                    All →
                  </Link>
                </div>
                <div className="relative z-10 divide-y divide-white/[0.06]">
                  {topPlayers.map((p, idx) => {
                    const fill = Math.max(12, Math.round((p.value / maxPlayerVal) * 100))
                    return (
                      <Link
                        key={p.playerId}
                        href={playerProfileHref(defaultGameSlug, p.playerSlug)}
                        className="group relative flex items-center justify-between gap-3 overflow-hidden px-4 py-2.5 transition hover:bg-[#8B5CF6]/[0.08]"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 bg-[#8B5CF6]/[0.06] group-hover:bg-[#8B5CF6]/[0.12]"
                          style={{ width: `${fill}%` }}
                        />
                        <div className="relative z-10 flex min-w-0 items-center gap-2.5">
                          <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[10px] font-extrabold ${idx === 0 ? 'bg-white text-[#09090D]' : 'text-[#9CA3AF]'}`}>
                            {p.rank}
                          </span>
                          {p.photoUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={p.photoUrl}
                              alt={p.ign}
                              className="h-11 w-11 shrink-0 object-cover object-top drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)] transition-transform duration-200 group-hover:scale-110 sm:h-12 sm:w-12"
                            />
                          ) : (
                            <LogoMark name={p.teamName || p.ign} logoUrl={p.logoUrl} size="md" />
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-[13px] font-bold text-white group-hover:text-amber-200">{p.ign}</p>
                              {p.logoUrl && (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={p.logoUrl}
                                  alt={p.teamName || ''}
                                  className="h-4 w-4 shrink-0 object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)] sm:h-[18px] sm:w-[18px]"
                                />
                              )}
                            </div>
                            {p.teamName && (
                              <p className="truncate font-mono text-[9px] text-[#9CA3AF]">
                                {p.teamName}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="relative z-10 font-mono text-sm font-extrabold text-[#DDD6FE] tabular-nums">
                          {p.value.toLocaleString()}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </div>

              {/* Top Organizations by Estimated Earnings */}
          {(() => {
            const maxEarn = Math.max(1, ...topOrgsByEarnings.map((o) => o.estimatedTotalUsd))
            const totalPool = topOrgsByEarnings.reduce((sum, o) => sum + o.estimatedTotalUsd, 0)
            const fmtUsd = (n: number) =>
              n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : `${n.toLocaleString()}`
            const barThemes = [
              { fill: 'from-amber-500/28 via-amber-400/18 to-amber-300/8', rail: 'border-l-amber-300', rank: 'bg-amber-300/20 text-amber-200 ring-1 ring-amber-300/35', val: 'text-amber-300', cap: 'bg-amber-300/75' },
              { fill: 'from-slate-300/18 via-slate-300/10 to-transparent', rail: 'border-l-slate-300/80', rank: 'bg-white/10 text-slate-200 ring-1 ring-white/15', val: 'text-white', cap: 'bg-slate-300/60' },
              { fill: 'from-orange-400/18 via-orange-400/10 to-transparent', rail: 'border-l-orange-300/75', rank: 'bg-orange-400/15 text-orange-200 ring-1 ring-orange-300/25', val: 'text-orange-100', cap: 'bg-orange-300/60' },
              { fill: 'from-[#8B5CF6]/20 via-[#8B5CF6]/10 to-transparent', rail: 'border-l-[#8B5CF6]/80', rank: 'bg-[#8B5CF6]/15 text-[#DDD6FE] ring-1 ring-[#8B5CF6]/30', val: 'text-white', cap: 'bg-[#A78BFA]/65' },
              { fill: 'from-[#8B5CF6]/14 via-[#8B5CF6]/7 to-transparent', rail: 'border-l-[#6D28D9]/70', rank: 'bg-white/[0.06] text-[#A1A1AA] ring-1 ring-white/10', val: 'text-[#E4E4E7]', cap: 'bg-[#8B5CF6]/55' },
            ]
            return (
              <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#100E16]">
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/70 to-transparent" />
                <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#14121C] px-4 py-3">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.18em] text-amber-300/90 uppercase">
                      Est. Prize Money · Top to Bottom
                    </p>
                    <h2 className="mt-0.5 font-heading text-base font-black tracking-tight text-white uppercase">
                      Top Org Earnings
                    </h2>
                  </div>
                  <div className="text-right">
                    {totalPool > 0 && (
                      <p className="font-mono text-xs font-extrabold text-amber-300 tabular-nums">
                        {fmtUsd(totalPool)}
                      </p>
                    )}
                    <Link href="/orgs" className="font-mono text-[10px] font-semibold text-[#9CA3AF] hover:text-white">
                      Orgs →
                    </Link>
                  </div>
                </div>
                <div className="space-y-2 p-3">
                  {topOrgsByEarnings.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <p className="text-xs text-[#9CA3AF]">No tournament payouts recorded yet.</p>
                      <p className="mt-1 font-mono text-[9px] text-[#9CA3AF]">
                        Record via Tournament Placements or MCP <span className="text-white/70">record_tournament_earnings</span>.
                      </p>
                    </div>
                  ) : (
                    topOrgsByEarnings.slice(0, 6).map((org, idx) => {
                      const pct = Math.max(14, Math.round((org.estimatedTotalUsd / maxEarn) * 100))
                      const share = totalPool > 0 ? Math.round((org.estimatedTotalUsd / totalPool) * 100) : 0
                      const theme = barThemes[idx] ?? barThemes[4]!
                      return (
                        <Link
                          key={org.orgId}
                          href={`/orgs/${org.slug}`}
                          className={`group relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-white/[0.06] border-l-2 bg-white/[0.025] px-3 py-2.5 transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.16] ${theme.rail}`}
                        >
                          <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r transition-all duration-500 group-hover:brightness-125 ${theme.fill}`}
                            style={{ width: `${pct}%` }}
                          >
                            <span className={`absolute inset-y-1.5 right-0 w-[2px] rounded-full opacity-80 ${theme.cap}`} />
                          </div>
                          <div className="relative z-10 flex min-w-0 items-center gap-2.5">
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-black tabular-nums ${theme.rank}`}>
                              {idx + 1}
                            </span>
                            <LogoMark name={org.shortCode || org.name} logoUrl={org.logoUrl} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-bold text-white group-hover:text-amber-100">{org.name}</p>
                              <p className="truncate font-mono text-[9px] text-[#A1A1AA] uppercase">
                                {org.eventsCount > 0 ? `${org.eventsCount} events` : org.source === 'teams' ? 'Team total' : 'Ledger'} · {share}% share
                              </p>
                            </div>
                          </div>
                          <div className="relative z-10 shrink-0 text-right">
                            <p className={`font-mono text-sm font-black tracking-tight tabular-nums ${theme.val}`}>
                              {fmtUsd(org.estimatedTotalUsd)}
                            </p>
                            <p className="font-mono text-[8px] font-bold tracking-wider text-[#9CA3AF] uppercase">Est. USD</p>
                          </div>
                        </Link>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })()}

              {/* Top Games Tracked */}
              <div className="relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0F0D16]">
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A78BFA]/70 to-transparent" />
                <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                      Catalog Coverage
                    </p>
                    <h2 className="mt-0.5 font-heading text-base font-black tracking-tight text-white uppercase">
                      Most Tracked Games
                    </h2>
                  </div>
                  <Link href="/games" className="font-mono text-[10px] font-semibold text-[#9CA3AF] hover:text-white">
                    Directory →
                  </Link>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                  {topGames.map((g, idx) => {
                    const pct = Math.max(8, Math.round((g.count / maxGameCount) * 100))
                    return (
                      <Link
                        key={g.slug}
                        href={`/${g.slug}`}
                        className="group flex flex-1 flex-col justify-center rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2 transition hover:border-white/[0.14] hover:bg-white/[0.05]"
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2.5 text-xs">
                          <span className="flex min-w-0 items-center gap-2.5 font-bold text-white group-hover:text-[#DDD6FE]">
                            <span className="w-4 shrink-0 font-mono text-[11px] font-bold text-[#9CA3AF] tabular-nums">{idx + 1}</span>
                            {g.logoUrl && (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={g.logoUrl}
                                alt={g.name}
                                className="h-7 w-7 shrink-0 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] transition-transform duration-200 group-hover:scale-110"
                              />
                            )}
                            <span className="truncate font-heading text-[13px] font-extrabold tracking-tight uppercase">{g.name}</span>
                          </span>
                          <span className="font-mono text-xs font-extrabold text-[#DDD6FE] tabular-nums">{g.count}</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${idx === 0 ? 'bg-amber-400' : 'bg-[#8B5CF6]/85'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            </section>


            {(() => {
          const mapC = (
            c: (typeof creatorsList)[number],
            platform: 'youtube' | 'twitch' | 'kick'
          ) => {
            const pPeaks = c.platformPeaks?.[platform]
            const weekPeak = pPeaks?.week ?? (c.primaryPlatform === platform ? (c.peakViewersWeek ?? 0) : 0)
            const monthPeak = pPeaks?.month ?? (c.primaryPlatform === platform ? (c.peakViewersMonth ?? 0) : 0)
            return {
              id: c.id,
              slug: c.slug,
              name: c.name,
              photoUrl: c.photoUrl ?? null,
              gameName: c.gameName || 'Creator',
              gameLogoUrl: c.gameSlug ? (shell.games.find((g) => g.slug === c.gameSlug)?.logoUrl ?? null) : null,
              orgName: c.orgName ?? null,
              peakViewersWeek: weekPeak,
              peakViewersMonth: monthPeak,
              audienceCount: c.audienceMetrics?.[platform]?.count ?? null,
              audienceMetric: c.audienceMetrics?.[platform]?.metricType ?? null,
              isFeaturedTrending: Boolean(c.isFeaturedTrending),
            }
          }
          const byPlatform = (plat: 'youtube' | 'twitch' | 'kick') => {
            const explicit = creatorsList.filter((c) => c.primaryPlatform === plat)
            if (explicit.length >= 4) return explicit.map((c) => mapC(c, plat))
            const seen = new Set(explicit.map((c) => c.id))
            const socialMatch = creatorsList.filter(
              (c) => !seen.has(c.id) && Boolean(c.socials?.[plat])
            )
            return [...explicit, ...socialMatch].map((c) => mapC(c, plat))
          }
          return (
            <PlatformTrendingClient
              ytCreators={byPlatform('youtube')}
              twCreators={byPlatform('twitch')}
              kickCreators={byPlatform('kick')}
            />
          )
        })()}

            {/* 4. EDITORIAL NEWSROOM (Upgraded Magazine Layout with Thumbnails) */}
            {activeArticles.length > 0 && (
              <section className="et-below-fold overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111116]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.02] px-5 py-3.5">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                      EsportsTalks Editorial
                    </p>
                    <h2 className="mt-0.5 font-heading text-base font-black tracking-tight text-white uppercase">
                      Latest Newsroom
                    </h2>
                  </div>
                  <Link href="/news" className="font-mono text-[11px] font-semibold text-[#9CA3AF] hover:text-white">
                    All stories →
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-3.5 p-3.5 sm:gap-5 sm:p-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                  {leadArticle && (
                    <Link
                      href={`/news/${leadArticle.slug}`}
                      className="group relative flex aspect-[16/10] w-full flex-col justify-end overflow-hidden rounded-xl border border-white/[0.09] bg-[#09090D] sm:aspect-auto sm:h-full sm:min-h-[340px]"
                    >
                      {leadArticle.coverImageUrl && (
                        <Media
                          src={leadArticle.coverImageUrl}
                          alt={leadArticle.title}
                          rounded="none"
                          className="pointer-events-none !absolute inset-0 h-full w-full"
                          imgClassName="h-full w-full object-cover object-center opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-95"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/55 to-transparent" />
                      <div className="relative z-10 p-4 sm:p-6">
                        <p className="text-[10px] font-bold tracking-[0.2em] text-amber-300 uppercase">
                          {leadArticle.category} · Lead Story
                        </p>
                        <h3 className="mt-1.5 font-heading text-lg leading-tight font-black tracking-tight text-white uppercase group-hover:text-[#E4E4E7] sm:mt-2 sm:text-2xl">
                          {leadArticle.title}
                        </h3>
                        <p className="mt-2 font-mono text-[11px] text-[#A1A1AA]">
                          {formatDateShort(leadArticle.publishedAt) ?? 'Recently'} · Read story →
                        </p>
                      </div>
                    </Link>
                  )}

                  <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#0C0C11]">
                    {sideArticles.map((a) => (
                      <Link
                        key={a.id}
                        href={`/news/${a.slug}`}
                        className="group flex items-center gap-3.5 p-3.5 transition hover:bg-white/[0.03]"
                      >
                        <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-[#14141B] sm:h-16 sm:w-24">
                          {a.coverImageUrl ? (
                            <Media
                              src={a.coverImageUrl}
                              alt={a.title}
                              rounded="none"
                              className="h-full w-full"
                              imgClassName="h-full w-full object-cover object-center opacity-85 transition duration-300 group-hover:scale-105 group-hover:opacity-100"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Newspaper className="h-4 w-4 text-[#52525B]" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                            {a.category}
                          </p>
                          <h4 className="mt-0.5 line-clamp-2 font-heading text-[13px] leading-snug font-bold text-white group-hover:text-[#C4B5FD]">
                            {a.title}
                          </h4>
                          <span className="mt-1 block font-mono text-[10px] text-[#9CA3AF]">
                            {formatDateShort(a.publishedAt) ?? 'Recent'}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            )}
            {/* 5. BRAND SIGNATURE STRIP */}
            <section className="et-below-fold rounded-2xl border border-white/[0.08] bg-gradient-to-r from-[#120E1E] via-[#0F0D16] to-[#0D1318] px-4 py-5 sm:px-6 sm:py-6">
              <div className="flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
                <div className="flex items-center gap-3.5">
                  {shell.settings.logoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={shell.settings.logoUrl}
                      alt="EsportsTalks"
                      className="h-11 w-11 rounded-xl border border-white/15 object-cover shadow-md"
                    />
                  ) : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#6D28D9] to-[#A78BFA] font-heading text-sm font-black text-white">
                      ET
                    </span>
                  )}
                  <div>
                    <p className="font-heading text-base font-black tracking-tight text-white uppercase">
                      Built by <span className="text-[#C4B5FD]">EsportsTalks</span>
                    </p>
                    <p className="text-xs text-[#A1A1AA]">
                      Community-verified rosters, native match formats, and analyst tools across {shell.games.length} titles.
                    </p>
                  </div>
                </div>

                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2.5">
                  <Link
                    href="/contribute"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-[11px] font-extrabold text-[#09090D] transition hover:bg-zinc-200 sm:px-4 sm:text-xs"
                  >
                    Become a Contributor
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/submit"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 text-[11px] font-bold text-white transition hover:border-amber-400/60 sm:px-4 sm:text-xs"
                  >
                    Suggest an Edit
                  </Link>
                </div>
              </div>
            </section>
          </main>
        </div>
        )
}
