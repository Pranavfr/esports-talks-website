import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import {
  getPublicShellData,
  getHomeSectionsData,
  getPublishedArticles,
  getArticleBySlug,
  getTournamentsList,
  getPublicTournamentDetail,
  getTeamsList,
  getPublicTeamHistoryAndAchievements,
  getPlayersList,
  getPublicPlayerProfile,
  getTransfersList,
  getTeamRankings,
  getPlayerRankings,
  getLiveStreamsList,
  getPublicOrgsList,
  getPublicOrgBySlug,
  getPublicCreatorsList,
  getPublicCreatorBySlug,
  getPublicContributorsList,
  getPublicContributorByHandle,
  getPublicEntityCredits,
  getPageBySlug,
  getPublicCodexByGame,
  getTournamentDirectoryList,
  getHomeCountsAndLogos,
  getPlayersBriefByIds,
  getPublicPlayersPage,
  getSitemapData,
  getTopOrgsByEarnings,
  getLiveMatchesGlobal,
  getPickemArenaData,
} from '@esportstalks/backend'
import {
  getPublicPlayerSummaryBySlug,
  getPublicTeamBySlug,
  getPublicTournamentSummaryBySlug,
} from '@/lib/direct-queries'

export const CACHE_TAGS = {
  shell: 'shell',
  home: 'home',
  articles: 'articles',
  tournaments: 'tournaments',
  teams: 'teams',
  players: 'players',
  orgs: 'orgs',
  creators: 'creators',
  contributors: 'contributors',
  credits: 'credits',
  transfers: 'transfers',
  rankings: 'rankings',
  codex: 'codex',
  live: 'live',
  pages: 'pages',
} as const

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS]

// Longer default TTLs cut D1/Worker read calls dramatically while CMS/MCP
// edits still trigger instant on-demand revalidateTag() updates.
const DEFAULT_REVALIDATE = 1800 // 30 min (was 5 min)
const STATIC_REVALIDATE = 3600 // 1 hr for shell, contributors, credits, pages
const EDITORIAL_REVALIDATE = 900 // 15 min for home sections & articles

export const cachedShellData = unstable_cache(
  () => getPublicShellData(),
  ['public-shell-data'],
  { tags: [CACHE_TAGS.shell], revalidate: STATIC_REVALIDATE }
)

export const cachedHomeSections = unstable_cache(
  () => getHomeSectionsData(),
  ['home-sections-data'],
  { tags: [CACHE_TAGS.home], revalidate: EDITORIAL_REVALIDATE }
)

export const cachedTopOrgsByEarnings = (limit = 6) =>
  unstable_cache(
    () => getTopOrgsByEarnings(limit),
    ['top-orgs-by-earnings', String(limit)],
    { tags: [CACHE_TAGS.orgs, CACHE_TAGS.tournaments], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedLiveMatchesGlobal = (limit = 6) =>
  unstable_cache(
    () => getLiveMatchesGlobal(limit),
    ['live-matches-global', String(limit)],
    { tags: [CACHE_TAGS.tournaments, CACHE_TAGS.live], revalidate: 60 }
  )()

export const cachedPublishedArticles = (gameSlug?: string) =>
  unstable_cache(
    () => getPublishedArticles(gameSlug),
    ['published-articles', gameSlug ?? 'all'],
    { tags: [CACHE_TAGS.articles], revalidate: EDITORIAL_REVALIDATE }
  )()

export const cachedArticleBySlug = (slug: string) =>
  unstable_cache(
    () => getArticleBySlug(slug),
    ['article-by-slug', slug],
    { tags: [CACHE_TAGS.articles, `article:${slug}`], revalidate: EDITORIAL_REVALIDATE }
  )()

export const cachedTournamentsList = (gameSlug?: string) =>
  unstable_cache(
    () => getTournamentsList(gameSlug),
    ['tournaments-list', gameSlug ?? 'all'],
    { tags: [CACHE_TAGS.tournaments], revalidate: 180 }
  )()

export const cachedTournamentDirectoryList = (gameSlug?: string) =>
  unstable_cache(
    () => getTournamentDirectoryList(gameSlug),
    ['tournament-directory-list', gameSlug ?? 'all'],
    { tags: [CACHE_TAGS.tournaments], revalidate: 180 }
  )()

export const cachedTournamentDetail = (gameSlug: string, slug: string) =>
  unstable_cache(
    () => getPublicTournamentDetail(gameSlug, slug),
    ['tournament-detail', gameSlug, slug],
    {
      tags: [CACHE_TAGS.tournaments, `tournament:${gameSlug}:${slug}`],
      revalidate: 180,
    }
  )()

export const cachedTeamsList = (gameSlug?: string) =>
  unstable_cache(
    () => getTeamsList(gameSlug),
    ['teams-list', gameSlug ?? 'all'],
    { tags: [CACHE_TAGS.teams], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedPlayersList = (gameSlug?: string) =>
  unstable_cache(
    () => getPlayersList(gameSlug),
    ['players-list', gameSlug ?? 'all'],
    { tags: [CACHE_TAGS.players], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedPlayerProfile = (gameSlug: string, playerSlug: string) =>
  unstable_cache(
    () => getPublicPlayerProfile(gameSlug, playerSlug),
    ['player-profile', gameSlug, playerSlug],
    {
      tags: [CACHE_TAGS.players, `player:${gameSlug}:${playerSlug}`],
      revalidate: DEFAULT_REVALIDATE,
    }
  )()

export const cachedTransfersList = (gameSlug?: string) =>
  unstable_cache(
    () => getTransfersList(gameSlug),
    ['transfers-list', gameSlug ?? 'all'],
    { tags: [CACHE_TAGS.transfers], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedTeamRankings = (gameSlug = 'bgmi') =>
  unstable_cache(
    () => getTeamRankings(gameSlug),
    ['team-rankings', gameSlug],
    { tags: [CACHE_TAGS.rankings], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedPlayerRankings = (gameSlug = 'bgmi') =>
  unstable_cache(
    () => getPlayerRankings(gameSlug),
    ['player-rankings', gameSlug],
    { tags: [CACHE_TAGS.rankings], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedLiveStreams = unstable_cache(
  () => getLiveStreamsList(),
  ['live-streams'],
  { tags: [CACHE_TAGS.live], revalidate: 60 }
)

export const cachedPublicPickemArena = unstable_cache(
  () => getPickemArenaData(null),
  ['public-pickem-arena'],
  { tags: [CACHE_TAGS.home, CACHE_TAGS.tournaments], revalidate: 60 }
)

export const cachedOrgsList = unstable_cache(
  () => getPublicOrgsList(),
  ['orgs-list'],
  { tags: [CACHE_TAGS.orgs], revalidate: DEFAULT_REVALIDATE }
)

export const cachedHomeCountsAndLogos = unstable_cache(
  () => getHomeCountsAndLogos(),
  ['home-counts-and-logos'],
  { tags: [CACHE_TAGS.home, CACHE_TAGS.orgs, CACHE_TAGS.players, CACHE_TAGS.teams], revalidate: DEFAULT_REVALIDATE }
)

export const cachedPlayersBriefByIds = (ids: string[]) => {
  const key = Array.from(new Set(ids.filter(Boolean))).sort().join(',')
  return unstable_cache(
    () => getPlayersBriefByIds(ids),
    ['players-brief-by-ids', key],
    { tags: [CACHE_TAGS.players], revalidate: DEFAULT_REVALIDATE }
  )()
}

export const cachedPublicPlayersPage = (params: {
  gameSlug?: string
  q?: string
  page?: number
  pageSize?: number
}) =>
  unstable_cache(
    () => getPublicPlayersPage(params),
    [
      'public-players-page',
      params.gameSlug || 'all',
      (params.q || '').trim().toLowerCase(),
      String(params.page ?? 1),
      String(params.pageSize ?? 24),
    ],
    { tags: [CACHE_TAGS.players], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedSitemapData = unstable_cache(
  () => getSitemapData(),
  ['sitemap-data-v2'],
  {
    tags: [
      CACHE_TAGS.shell,
      CACHE_TAGS.articles,
      CACHE_TAGS.tournaments,
      CACHE_TAGS.teams,
      CACHE_TAGS.players,
      CACHE_TAGS.orgs,
      CACHE_TAGS.creators,
    ],
    revalidate: 3600,
  }
)

export const cachedOrgBySlug = (slugOrId: string) =>
  unstable_cache(
    () => getPublicOrgBySlug(slugOrId),
    ['org-by-slug', slugOrId],
    { tags: [CACHE_TAGS.orgs, `org:${slugOrId}`], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedCreatorsList = (orgSlug?: string) =>
  unstable_cache(
    () => getPublicCreatorsList(orgSlug),
    ['creators-list', orgSlug ?? 'all'],
    { tags: [CACHE_TAGS.creators], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedCreatorBySlug = (slug: string) =>
  unstable_cache(
    () => getPublicCreatorBySlug(slug),
    ['creator-by-slug', slug],
    { tags: [CACHE_TAGS.creators, `creator:${slug}`], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedContributorsList = unstable_cache(
  () => getPublicContributorsList(),
  ['contributors-list'],
  { tags: [CACHE_TAGS.contributors], revalidate: STATIC_REVALIDATE }
)

export const cachedContributorByHandle = (handle: string) =>
  unstable_cache(
    () => getPublicContributorByHandle(handle),
    ['contributor-by-handle', handle],
    { tags: [CACHE_TAGS.contributors, `contributor:${handle}`], revalidate: STATIC_REVALIDATE }
  )()

export const cachedEntityCredits = (
  entityType: 'org' | 'player' | 'tournament' | 'codex_entry' | 'team' | 'org_creator' | 'creator',
  entityId: string
) =>
  unstable_cache(
    () => getPublicEntityCredits(entityType, entityId),
    ['entity-credits', entityType, entityId],
    { tags: [CACHE_TAGS.credits], revalidate: STATIC_REVALIDATE }
  )()

export const cachedPageBySlug = (slug: string) =>
  unstable_cache(
    () => getPageBySlug(slug),
    ['page-by-slug', slug],
    { tags: [CACHE_TAGS.pages, `page:${slug}`], revalidate: STATIC_REVALIDATE }
  )()

// In-memory TTL cache for full game codex payloads (e.g. MLBB with 134 heroes
// exceeds Next.js's 2 MB unstable_cache item limit, so storing in-process with
// a 30-min TTL avoids hitting D1 on every /codex/[game] visit).
const CODEX_MEM_TTL_MS = 30 * 60 * 1000
const CODEX_MEM_MAX_ENTRIES = 24
const codexMemCache = new Map<
  string,
  { data: Awaited<ReturnType<typeof getPublicCodexByGame>>; expiresAt: number }
>()

export const cachedCodexByGame = cache(
  async (gameSlug: string, categorySlug?: string) => {
    const key = `${gameSlug}::${categorySlug ?? 'all'}`
    const now = Date.now()
    const hit = codexMemCache.get(key)
    if (hit && hit.expiresAt > now) return hit.data

    const data = await getPublicCodexByGame(gameSlug, categorySlug)
    if (codexMemCache.size >= CODEX_MEM_MAX_ENTRIES) {
      const oldestKey = codexMemCache.keys().next().value
      if (oldestKey) codexMemCache.delete(oldestKey)
    }
    codexMemCache.set(key, { data, expiresAt: now + CODEX_MEM_TTL_MS })
    return data
  }
)

export const cachedPlayerSummaryBySlug = (slug: string, gameSlug?: string) =>
  unstable_cache(
    () => getPublicPlayerSummaryBySlug(slug, gameSlug),
    ['player-summary-by-slug', slug, gameSlug ?? 'any'],
    { tags: [CACHE_TAGS.players], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedTeamBySlug = (slug: string, gameSlug?: string) =>
  unstable_cache(
    () => getPublicTeamBySlug(slug, gameSlug),
    ['team-by-slug', slug, gameSlug ?? 'any'],
    { tags: [CACHE_TAGS.teams], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedTeamHistoryAndAchievements = (teamId: string) =>
  unstable_cache(
    () => getPublicTeamHistoryAndAchievements(teamId),
    ['team-history-achievements', teamId],
    { tags: [CACHE_TAGS.teams, CACHE_TAGS.tournaments, CACHE_TAGS.players], revalidate: DEFAULT_REVALIDATE }
  )()

export const cachedTournamentSummaryBySlug = (slug: string, gameSlug?: string) =>
  unstable_cache(
    () => getPublicTournamentSummaryBySlug(slug, gameSlug),
    ['tournament-summary-by-slug', slug, gameSlug ?? 'any'],
    { tags: [CACHE_TAGS.tournaments], revalidate: 180 }
  )()
