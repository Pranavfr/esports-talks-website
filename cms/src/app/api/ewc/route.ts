import { NextRequest, NextResponse } from 'next/server'
import { desc, eq, isNull } from 'drizzle-orm'
import {
  auditLogs,
  getDb,
  getEwcHubData,
  hasPermission,
  isDatabaseConfigured,
  tournamentParticipants,
  tournaments,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { revalidatePath } from 'next/cache'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasPermission(actor, 'manage_tournaments') && actor.role !== 'super_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const yearParam = req.nextUrl.searchParams.get('year')
  const q = (req.nextUrl.searchParams.get('q') ?? '').trim().toLowerCase()
  const year = yearParam ? Number(yearParam) : undefined

  const hub = await getEwcHubData(Number.isFinite(year) ? year : undefined)

  let candidates: Array<{
    id: string
    name: string
    slug: string
    seriesSlug: string | null
    seasonYear: number | null
    status: string
    tier: string
  }> = []

  if (isDatabaseConfigured()) {
    const db = getDb()
    const rows = await db
      .select({
        id: tournaments.id,
        name: tournaments.name,
        slug: tournaments.slug,
        seriesSlug: tournaments.seriesSlug,
        seasonYear: tournaments.seasonYear,
        status: tournaments.status,
        tier: tournaments.tier,
      })
      .from(tournaments)
      .where(isNull(tournaments.archivedAt))
      .orderBy(desc(tournaments.startsAt))
      .limit(400)

    candidates = rows
      .filter((t) => {
        if ((t.seriesSlug ?? '').toLowerCase() === 'ewc') return false
        if (q) {
          return t.name.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q)
        }
        return /\besports world cup\b|\bewc\b/i.test(t.name)
      })
      .slice(0, 40)
  }

  return NextResponse.json({ hub, candidates })
}

export async function POST(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasPermission(actor, 'manage_tournaments') && actor.role !== 'super_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 500 })
  }

  try {
    const body = (await req.json()) as {
      action?: 'tag' | 'untag' | 'club_points'
      tournamentId?: string
      seasonYear?: number
      participantId?: string
      clubPointsOverride?: number | null
    }
    const db = getDb()

    if (body.action === 'tag' && body.tournamentId) {
      const yr = Number(body.seasonYear) || new Date().getUTCFullYear()
      const [updated] = await db
        .update(tournaments)
        .set({ seriesSlug: 'ewc', seasonYear: yr })
        .where(eq(tournaments.id, body.tournamentId))
        .returning({ id: tournaments.id, name: tournaments.name, seriesSlug: tournaments.seriesSlug, seasonYear: tournaments.seasonYear })
      if (!updated) return NextResponse.json({ error: 'Tournament not found' }, { status: 404 })
      await db.insert(auditLogs).values({
        actorEmail: actor.email.toLowerCase(),
        action: 'tag_ewc_tournament',
        entityType: 'tournament',
        entityId: updated.id,
        afterData: { seriesSlug: 'ewc', seasonYear: yr },
        details: { source: 'cms', name: updated.name },
      })
      revalidatePath('/ewc')
      return NextResponse.json({ ok: true, item: updated })
    }

    if (body.action === 'untag' && body.tournamentId) {
      const [updated] = await db
        .update(tournaments)
        .set({ seriesSlug: null, seasonYear: null })
        .where(eq(tournaments.id, body.tournamentId))
        .returning({ id: tournaments.id, name: tournaments.name })
      if (!updated) return NextResponse.json({ error: 'Tournament not found' }, { status: 404 })
      await db.insert(auditLogs).values({
        actorEmail: actor.email.toLowerCase(),
        action: 'untag_ewc_tournament',
        entityType: 'tournament',
        entityId: updated.id,
        afterData: { seriesSlug: null, seasonYear: null },
        details: { source: 'cms', name: updated.name },
      })
      revalidatePath('/ewc')
      return NextResponse.json({ ok: true, item: updated })
    }

    if (body.action === 'club_points' && body.participantId) {
      const overrideVal =
        body.clubPointsOverride === null || body.clubPointsOverride === undefined
          ? null
          : Math.max(0, Math.round(Number(body.clubPointsOverride) || 0))
      const [updated] = await db
        .update(tournamentParticipants)
        .set({ clubPointsOverride: overrideVal })
        .where(eq(tournamentParticipants.id, body.participantId))
        .returning()
      if (!updated) return NextResponse.json({ error: 'Participant not found' }, { status: 404 })
      revalidatePath('/ewc')
      return NextResponse.json({ ok: true, item: updated })
    }

    return NextResponse.json({ error: 'Invalid action payload' }, { status: 400 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'EWC action failed' },
      { status: 400 }
    )
  }
}
