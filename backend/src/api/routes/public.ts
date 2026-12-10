import { Hono } from 'hono'
import {
  getPublicShellData,
  getPublishedArticles,
  getTournamentsList,
  getTeamsList,
  getPlayersList,
  getTeamRankings,
  getTransfersList,
  getLiveStreamsList,
} from '../../services/store'
import { submitContributorApplication } from '../../services/cms-ops'
import { getPublicCodexByGame } from '../../services/codex-ops'

export const publicRoutes = new Hono()

publicRoutes.get('/shell', async (c) => c.json(await getPublicShellData()))

publicRoutes.get('/articles', async (c) => {
  const game = c.req.query('game')
  return c.json(await getPublishedArticles(game))
})

publicRoutes.get('/tournaments', async (c) => {
  const game = c.req.query('game')
  return c.json(await getTournamentsList(game))
})

publicRoutes.get('/teams', async (c) => {
  const game = c.req.query('game')
  return c.json(await getTeamsList(game))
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

publicRoutes.get('/codex', async (c) => {
  const game = c.req.query('game') ?? 'bgmi'
  const category = c.req.query('category') ?? undefined
  return c.json(await getPublicCodexByGame(game, category))
})
