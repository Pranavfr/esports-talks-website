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
} from '../../services/store.js'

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
