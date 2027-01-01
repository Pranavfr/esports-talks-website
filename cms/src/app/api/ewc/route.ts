import { NextRequest, NextResponse } from 'next/server'
import { and, asc, desc, eq, isNull, or } from 'drizzle-orm'
import {
  auditLogs,
  ciLike,
  getDb,
  getEwcHubData,
  hasPermission,
  isDatabaseConfigured,
  orgs,
  teams,
  tournamentParticipants,
  tournaments,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { revalidatePath } from 'next/cache'

export const dynamic = 'force-dynamic'

function canManageEwc(actor: NonNullable<Awaited<ReturnType<typeof getCmsActor>>>) {
  return (
    actor.role === 'super_admin' ||
    hasPermission(actor, 'manage_ewc') ||
    hasPermission(actor, 'manage_tournaments')
  )
}

export async function GET(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!canManageEwc(actor)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const yearParam = req.nextUrl.searchParams.get('year')
  const q = (req.nextUrl.searchParams.get('q') ?? '').trim()
  const orgQ = (req.nextUrl.searchParams.get('orgQ') ?? '').trim()
  const participantsFor = (req.nextUrl.searchParams.get('participantsFor') ?? '').trim()
  const year = yearParam ? Number(yearParam) : undefined

  // Optional fast path: fetch participants of a specific EWC event for inline manual editing
  if (participantsFor && isDatabaseConfigured()) {
    const db = getDb()
    const pRows = await db
      .select()
      .from(tournamentParticipants)
      .where(eq(tournamentParticipants.tournamentId, participantsFor))
      .orderBy(asc(tournamentParticipants.finalPlacement))

    const [tRows, oRows] = await Promise.all([
      db.select({ id: teams.id, name: teams.name, tag: teams.tag, orgId: teams.orgId }).from(teams),
      db.select({ id: orgs.id, name: orgs.name, shortCode: orgs.shortCode, isEwcPartner: orgs.isEwcPartner }).from(orgs),
    ])
    const teamMap = new Map(tRows.map((t) => [t.id, t]))
    const orgMap = new Map(oRows.map((o) => [o.id, o]))

    const participants = pRows.map((p) => {
      const tm = teamMap.get(p.teamId)
      const org = orgMap.get(p.orgId || tm?.orgId || '')
      return {
        id: p.id,
        teamId: p.teamId,
        teamName: tm?.name ?? 'Unknown Team',
        teamTag: tm?.tag ?? '',
        orgId: org?.id ?? null,
        orgName: org?.name ?? 'Independent',
        isEwcPartner: Boolean(org?.isEwcPartner),
        finalPlacement: p.finalPlacement ?? null,
        prizeWonUsd: p.prizeWonUsd ?? 0,
        prizeWonInr: p.prizeWonInr ?? 0,
        clubPointsOverride: p.clubPointsOverride ?? null,
        qualificationPath: p.qualificationPath ?? null,
      }
    })
    return NextResponse.json({ participants })
  }

  const hub = await getEwcHubData(Number.isFinite(year) ? year : undefined)

  let orgCandidates: Array<{
    id: string
    name: string
    slug: string
    shortCode: string
    logoUrl: string | null
    isEwcPartner: boolean
  }> = []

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

    // Use SQL ILIKE across ALL tournaments (no 400-row blind spot)
    const tWhere = q
      ? and(
          isNull(tournaments.archivedAt),
          or(ciLike(tournaments.name, `%${q}%`), ciLike(tournaments.slug, `%${q}%`))
        )
      : and(
          isNull(tournaments.archivedAt),
          or(ciLike(tournaments.name, '%ewc%'), ciLike(tournaments.name, '%esports world cup%'))
        )

    const tRows = await db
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
      .where(tWhere)
      .orderBy(desc(tournaments.startsAt))
      .limit(80)

    candidates = tRows
      .filter((t) => (t.seriesSlug ?? '').toLowerCase() !== 'ewc')
      .slice(0, 40)

    // Use SQL ILIKE across ALL 2,400+ orgs (no 400-row blind spot)
    if (orgQ) {
      orgCandidates = await db
        .select({
          id: orgs.id,
          name: orgs.name,
          slug: orgs.slug,
          shortCode: orgs.shortCode,
          logoUrl: orgs.logoUrl,
          isEwcPartner: orgs.isEwcPartner,
        })
        .from(orgs)
        .where(
          and(
            isNull(orgs.archivedAt),
            or(
              ciLike(orgs.name, `%${orgQ}%`),
              ciLike(orgs.shortCode, `%${orgQ}%`),
              ciLike(orgs.slug, `%${orgQ}%`)
            )
          )
        )
        .orderBy(asc(orgs.name))
        .limit(30)
    }
  }

  return NextResponse.json({
    hub,
    candidates,
    orgCandidates,
    isSuperAdmin: actor.role === 'super_admin',
  })
}

export async function POST(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!canManageEwc(actor)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 500 })
  }

  try {
    const body = (await req.json()) as {
      action?: 'tag' | 'untag' | 'club_points' | 'participant_override' | 'partner_club'
      tournamentId?: string
      seasonYear?: number
      participantId?: string
      finalPlacement?: number | null
      prizeWonUsd?: number | null
      prizeWonInr?: number | null
      clubPointsOverride?: number | null
      qualificationPath?: string | null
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
        .returning({
          id: tournaments.id,
          name: tournaments.name,
          seriesSlug: tournaments.seriesSlug,
          seasonYear: tournaments.seasonYear,
        })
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

    if (
      (body.action === 'club_points' || body.action === 'participant_override') &&
      body.participantId
    ) {
      const patch: Record<string, unknown> = {}
      if (body.clubPointsOverride !== undefined) {
        patch.clubPointsOverride =
          body.clubPointsOverride === null || String(body.clubPointsOverride).trim() === ''
            ? null
            : Math.max(0, Math.round(Number(body.clubPointsOverride) || 0))
      }
      if (body.finalPlacement !== undefined) {
        patch.finalPlacement =
          body.finalPlacement === null || String(body.finalPlacement).trim() === ''
            ? null
            : Math.max(1, Math.round(Number(body.finalPlacement) || 1))
      }
      if (body.prizeWonUsd !== undefined) {
        patch.prizeWonUsd =
          body.prizeWonUsd === null ? 0 : Math.max(0, Math.round(Number(body.prizeWonUsd) || 0))
      }
      if (body.prizeWonInr !== undefined) {
        patch.prizeWonInr =
          body.prizeWonInr === null ? 0 : Math.max(0, Math.round(Number(body.prizeWonInr) || 0))
      }
      if (body.qualificationPath !== undefined) {
        patch.qualificationPath =
          body.qualificationPath === null || body.qualificationPath.trim() === ''
            ? null
            : body.qualificationPath.trim().slice(0, 120)
      }

      const [updated] = await db
        .update(tournamentParticipants)
        .set(patch)
        .where(eq(tournamentParticipants.id, body.participantId))
        .returning()
      if (!updated) return NextResponse.json({ error: 'Participant not found' }, { status: 404 })

      await db.insert(auditLogs).values({
        actorEmail: actor.email.toLowerCase(),
        action: 'update_ewc_participant',
        entityType: 'tournament_participants',
        entityId: updated.id,
        afterData: patch,
        details: { source: 'cms' },
      })
      revalidatePath('/ewc')
      return NextResponse.json({ ok: true, item: updated })
    }

    if (body.action === 'partner_club' && body.orgId) {
      if (
        actor.role !== 'super_admin' &&
        !hasPermission(actor, 'manage_orgs') &&
        !hasPermission(actor, 'manage_ewc')
      ) {
        return NextResponse.json({ error: 'Permission denied: manage_orgs or manage_ewc required' }, { status: 403 })
      }
      const isPartner = Boolean(body.isPartner)
      const yr = isPartner ? Number(body.seasonYear) || new Date().getUTCFullYear() : null
      const [updated] = await db
        .update(orgs)
        .set({ isEwcPartner: isPartner, ewcPartnerYear: yr })
        .where(eq(orgs.id, body.orgId))
        .returning({
          id: orgs.id,
          name: orgs.name,
          isEwcPartner: orgs.isEwcPartner,
          ewcPartnerYear: orgs.ewcPartnerYear,
        })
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
