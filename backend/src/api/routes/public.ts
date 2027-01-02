import { Hono } from 'hono'
import {
  getPublicShellData,
  getPublishedArticles,
  incrementArticleView,
  getTournamentsList,
  getTeamsList,
  getPublicTeamHistoryAndAchievements,
  getPlayersList,
  getTeamRankings,
  getTransfersList,
  getLiveStreamsList,
  getTopOrgsByEarnings,
  getLiveMatchesGlobal,
} from '../../services/store'
import { submitContributorApplication } from '../../services/cms-ops'
import { getPublicCodexByGame } from '../../services/codex-ops'
import { runAiSearch } from '../../services/ai-search'
import {
  checkDuplicateEntities,
  createCommunitySubmission,
  getSubmissionByTrackingCode,
} from '../../services/community-submissions'

export const publicRoutes = new Hono()

publicRoutes.get('/shell', async (c) => c.json(await getPublicShellData()))

publicRoutes.get('/articles', async (c) => {
  const game = c.req.query('game')
  return c.json(await getPublishedArticles(game))
})

publicRoutes.post('/articles/:slug/view', async (c) => {
  const slug = c.req.param('slug')
  const viewCount = await incrementArticleView(slug)
  return c.json({ ok: viewCount !== null, viewCount })
})

publicRoutes.get('/tournaments', async (c) => {
  const game = c.req.query('game')
  return c.json(await getTournamentsList(game))
})

publicRoutes.get('/teams', async (c) => {
  const game = c.req.query('game')
  return c.json(await getTeamsList(game))
})

publicRoutes.get('/teams/:id/history', async (c) => {
  const id = c.req.param('id')
  return c.json(await getPublicTeamHistoryAndAchievements(id))
})

publicRoutes.get('/players', async (c) => {
  const game = c.req.query('game')
  return c.json(await getPlayersList(game))
})

publicRoutes.get('/rankings', async (c) => {
  const game = c.req.query('game') ?? 'bgmi'
  return c.json(await getTeamRankings(game))
})

publicRoutes.get('/transfers', async (c) => {
  const game = c.req.query('game')
  return c.json(await getTransfersList(game))
})

publicRoutes.get('/live', async (c) => c.json(await getLiveStreamsList()))

publicRoutes.get('/live-matches', async (c) => {
  const limit = Math.min(20, Math.max(1, Number(c.req.query('limit') ?? 6) || 6))
  return c.json(await getLiveMatchesGlobal(limit))
})

publicRoutes.get('/org-earnings', async (c) => {
  const limit = Math.min(50, Math.max(1, Number(c.req.query('limit') ?? 6) || 6))
  return c.json(await getTopOrgsByEarnings(limit))
})

publicRoutes.post('/contribute', async (c) => {
  try {
    const body = await c.req.json()
    const created = await submitContributorApplication(body)
    return c.json({ ok: true, application: created }, 201)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Invalid application payload' },
      400
    )
  }
})

publicRoutes.post('/submissions', async (c) => {
  try {
    const body = await c.req.json()
    const ip =
      c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
      c.req.header('x-real-ip') ||
      null
    const created = await createCommunitySubmission(body, ip)
    return c.json({ ok: true, submission: created }, 201)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Invalid submission payload' },
      400
    )
  }
})

publicRoutes.get('/submissions/track/:code', async (c) => {
  const code = c.req.param('code')
  const item = await getSubmissionByTrackingCode(code)
  if (!item) return c.json({ error: 'Tracking code not found' }, 404)
  return c.json({ submission: item })
})

publicRoutes.get('/submissions/duplicates', async (c) => {
  const type = c.req.query('type') as
    | 'player'
    | 'org'
    | 'team'
    | 'tournament'
    | undefined
  const q = c.req.query('q') ?? ''
  if (!type || !['player', 'org', 'team', 'tournament'].includes(type)) {
    return c.json({ matches: [] })
  }
  const matches = await checkDuplicateEntities(type, q)
  return c.json({ matches })
})

publicRoutes.get('/codex', async (c) => {
  const game = c.req.query('game') ?? 'bgmi'
  const category = c.req.query('category') ?? undefined
  return c.json(await getPublicCodexByGame(game, category))
})

publicRoutes.post('/ai-search', async (c) => {
  try {
    const body = (await c.req.json().catch(() => ({}))) as { question?: string }
    const ip =
      c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
      c.req.header('x-real-ip') ||
      null
    const res = await runAiSearch(body.question ?? '', ip)
    return c.json(res)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'AI search failed' },
      500
    )
  }
})
