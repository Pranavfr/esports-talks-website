import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import {
  getDb,
  isDatabaseConfigured,
  players,
  transfers,
  games,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsSession } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const session = await getCmsSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'Connect DATABASE_URL in .env to execute transfers.' },
      { status: 400 }
    )
  }

  const body = (await request.json()) as {
    gameSlug: string
    playerId: string
    toTeamId: string | null
    credibility: string
    summary: string
  }

  const db = getDb()
  const [g] = await db
    .select()
    .from(games)
    .where(eq(games.slug, body.gameSlug))
    .limit(1)
  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.id, body.playerId))
    .limit(1)

  if (!g || !player) {
    return NextResponse.json(
      { error: 'Game or player not found' },
      { status: 404 }
    )
  }

  await db.insert(transfers).values({
    gameId: g.id,
    playerId: player.id,
    fromTeamId: player.currentTeamId,
    toTeamId: body.toTeamId || null,
    transferType: body.toTeamId ? 'signed' : 'released',
    credibility: body.credibility || 'official',
    summary: body.summary,
    announcedAt: new Date(),
  })

  if (body.credibility !== 'rumor') {
    await db
      .update(players)
      .set({
        currentTeamId: body.toTeamId || null,
        status: body.toTeamId ? 'active' : 'free_agent',
      })
      .where(eq(players.id, player.id))
  }

  const reval = await triggerFrontendRevalidate([
    '/',
    `/${body.gameSlug}`,
    `/${body.gameSlug}/transfers`,
    `/${body.gameSlug}/teams`,
    `/${body.gameSlug}/players`,
  ])

  return NextResponse.json({ ok: true, revalidated: reval })
}
