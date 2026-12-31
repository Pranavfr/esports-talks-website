import { NextRequest, NextResponse } from 'next/server'
import { desc, eq, isNull } from 'drizzle-orm'
import {
  auditLogs,
  getDb,
  getEwcHubData,
  hasPermission,
  isDatabaseConfigured,
  orgs,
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
  const orgQ = (req.nextUrl.searchParams.get('orgQ') ?? '').trim().toLowerCase()
  const year = yearParam ? Number(yearParam) : undefined

  const hub = await getEwcHubData(Number.isFinite(year) ? year : undefined)

  let orgCandidates: Array<{ id: string; name: string; slug: string; shortCode: string; logoUrl: string | null; isEwcPartner: boolean }> = []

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

    if (orgQ) {
      const oRows = await db
        .select({
          id: orgs.id,
          name: orgs.name,
          slug: orgs.slug,
          shortCode: orgs.shortCode,
          logoUrl: orgs.logoUrl,
          isEwcPartner: orgs.isEwcPartner,
        })
        .from(orgs)
        .where(isNull(orgs.archivedAt))
        .limit(400)
      orgCandidates = oRows
        .filter((o) => o.name.toLowerCase().includes(orgQ) || o.shortCode.toLowerCase().includes(orgQ) || o.slug.toLowerCase().includes(orgQ))
        .slice(0, 20)
    }
  }

  return NextResponse.json({ hub, candidates, orgCandidates })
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
      action?: 'tag' | 'untag' | 'club_points' | 'partner_club'
      tournamentId?: string
      seasonYear?: number
      participantId?: string
      clubPointsOverride?: number | null
      orgId?: string
      isPartner?: boolean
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
        .set({ seriesSlug: 'ewc-excluded', seasonYear: null })
        .where(eq(tournaments.id, body.tournamentId))
        .returning({ id: tournaments.id, name: tournaments.name })
      if (!updated) return NextResponse.json({ error: 'Tournament not found' }, { status: 404 })
      await db.insert(auditLogs).values({
        actorEmail: actor.email.toLowerCase(),
        action: 'untag_ewc_tournament',
        entityType: 'tournament',
        entityId: updated.id,
        afterData: { seriesSlug: 'ewc-excluded', seasonYear: null },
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

    if (body.action === 'partner_club' && body.orgId) {
      if (!hasPermission(actor, 'manage_orgs') && actor.role !== 'super_admin') {
        return NextResponse.json({ error: 'Permission denied: manage_orgs required' }, { status: 403 })
      }
      const isPartner = Boolean(body.isPartner)
      const yr = isPartner ? Number(body.seasonYear) || new Date().getUTCFullYear() : null
      const [updated] = await db
        .update(orgs)
        .set({ isEwcPartner: isPartner, ewcPartnerYear: yr })
        .where(eq(orgs.id, body.orgId))
        .returning({ id: orgs.id, name: orgs.name, isEwcPartner: orgs.isEwcPartner, ewcPartnerYear: orgs.ewcPartnerYear })
      if (!updated) return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
      await db.insert(auditLogs).values({
        actorEmail: actor.email.toLowerCase(),
        action: 'set_ewc_partner_club',
        entityType: 'org',
        entityId: updated.id,
        afterData: { isEwcPartner: isPartner, ewcPartnerYear: yr },
        details: { source: 'cms', name: updated.name },
      })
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
