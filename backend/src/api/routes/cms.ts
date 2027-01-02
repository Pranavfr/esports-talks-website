import { Hono, type Context } from 'hono'
import { deleteCookie, setCookie } from 'hono/cookie'
import { eq } from 'drizzle-orm'
import {
  listCommunitySubmissions,
  reviewCommunitySubmission,
} from '../../services/community-submissions'
import { getDb, isDatabaseConfigured } from '../../db/client'
import {
  homeSections,
  mediaAssets,
  siteSettings,
  type SocialLinkConfig,
} from '../../db/schema/cms'
import { adminUsers, auditLogs } from '../../db/schema/editorial'
import {
  addManualTenure,
  addPlayerTournamentStat,
  archiveEntity,
  authenticateAdminUser,
  bulkAddTournamentTeams,
  bulkImportOrgs,
  bulkImportPlayers,
  bulkImportCreators,
  changeOwnPassword,
  concludeTournament,
  deleteAdminUser,
  deleteArticle,
  deleteContributorApplication,
  deleteCreator,
  deleteGame,
  deleteLiveStream,
  deleteNavigationItem,
  deleteOrg,
  deletePage,
  deletePlayer,
  deleteRankingSnapshot,
  deleteReviewQueueItem,
  deleteTeam,
  deletePlayerTenure,
  deleteTournament,
  deleteTournamentMatch,
  deleteTournamentStage,
  deleteTournamentTier,
  deleteTransfer,
  endPlayerTenure,
  findDuplicateCandidates,
  globalCmsSearch,
  listArchivedEntities,
  listContributorApplications,
  listCreatorsAll,
  listLiveStreamsAdmin,
  listRankingsAdmin,
  listReviewQueue,
  massSaveTournamentDesk,
  mergeSocialIdentityEntities,
  processContributorApplication,
  processReviewQueueItem,
  publishArticleDraft,
  publishTournamentDraft,
  recalculateTournamentStandingsFromMatches,
  recordOrUpdateBrMatch,
  recordOrUpdateSeriesMatch,
  reorderTournamentMatches,
  saveTournamentFixtureBatch,
  removeCreatorFromOrg,
  removeTournamentParticipant,
  updateTournamentParticipantStage,
  saveArticleWithRbac,
  savePageWithRbac,
  saveRankingSnapshot,
  saveTournamentOverallStandings,
  syncOrgDivisions,
  switchPlayerOrg,
  toggleEntityVerified,
  toggleTournamentLock,
  upsertAdminUser,
  upsertCreator,
  upsertGame,
  upsertLiveStream,
  upsertNavigationItem,
  upsertOrg,
  upsertPlayer,
  upsertTeam,
  upsertTournament,
  upsertTournamentParticipantPlacement,
  upsertTournamentStage,
  upsertTournamentTier,
} from '../../services/cms-ops'
import {
  applyCodexTemplatePack,
  bulkImportCodexEntries,
  deleteCodexCategory,
  deleteCodexEntry,
  listCodexDataForGame,
  listCodexOverviewForCms,
  upsertCodexCategory,
  upsertCodexEntry,
} from '../../services/codex-ops'
import {
  assertPermission,
  canAccessGame,
  hasPermission,
  type AdminActor,
} from '../../services/rbac'
import { triggerFrontendRevalidate } from '../../services/revalidation'
import { auditSocialIdentityMatches } from '../../services/social-identity'
import {
  deleteMediaAsset,
  listMediaAssets,
  renameMediaAsset,
} from '../../services/store'
import {
  deleteCmsAlertCampaign,
  getAlertsAdminDashboard,
  getMyActivityData,
  getMyReviewQueueItemById,
  listUserNotifications,
  markUserNotificationsRead,
  resubmitReturnedReviewItem,
  sendCmsAlertCampaign,
  triggerAlertRuleNow,
  updateCmsAlertRule,
  withdrawReturnedReviewItem,
} from '../../services/activity-alerts'
import {
  finishCreatorPlatformOAuth,
  startCreatorPlatformOAuth,
  syncCreatorAudienceCounts,
} from '../../services/creator-audience'
import { uploadMediaBuffer } from '../../storage/r2'
import {
  CMS_COOKIE_NAME,
  createSessionToken,
  getCmsActorFromContext,
  verifyAdminPassword,
} from '../middleware/cms-auth'

export const cmsRoutes = new Hono()
export const cmsApi = cmsRoutes

async function requireActor(c: Context): Promise<AdminActor | null> {
  return getCmsActorFromContext(c)
}

function errStatus(msg: string): 400 | 403 {
  return msg.includes('Permission denied') || msg.includes('locked')
    ? 403
    : 400
}

function formatFriendlyError(err: unknown, fallback = 'Operation failed'): string {
  const e = err as { message?: string; cause?: { message?: string } } | null
  const rawMessage = e?.message || fallback
  const causeMessage = e?.cause?.message || ''
  const combined = `${causeMessage} ${rawMessage}`.trim()

  if (/UNIQUE constraint failed/i.test(combined)) {
    const colMatch = combined.match(/UNIQUE constraint failed:\s*([^\n\r]+)/i)
    const cols = colMatch?.[1]?.trim() || 'unique field'
    if (cols.includes('tournaments.game_id') || cols.includes('tournaments.slug')) {
      return 'Duplicate tournament: a tournament with this slug already exists for this game (check drafts too). Delete this duplicate review card or edit the existing tournament instead.'
    }
    if (cols.includes('slug')) {
      return `Duplicate record: an entry with this same slug already exists (${cols}).`
    }
    return `Duplicate record: ${cols} must be unique.`
  }
  if (/FOREIGN KEY constraint failed/i.test(combined)) {
    return 'Invalid reference: one of the linked IDs (game, org, team, player, or tournament) does not exist.'
  }
  if (/NOT NULL constraint failed/i.test(combined)) {
    const colMatch = combined.match(/NOT NULL constraint failed:\s*([^\n\r]+)/i)
    return `Missing required field: ${colMatch?.[1]?.trim() || 'required column'}.`
  }
  if (rawMessage.startsWith('Failed query:')) {
    return causeMessage || 'Database save failed due to a duplicate or invalid field.'
  }
  return rawMessage
}

function isQueuedResult(res: unknown): res is { queued: true; reviewItem: unknown } {
  return Boolean(
    res &&
      typeof res === 'object' &&
      'queued' in res &&
      (res as { queued?: boolean }).queued === true
  )
}

// ---------- Auth ----------
cmsApi.post('/auth/login', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    email?: string
    password?: string
    totpCode?: string
  }
  const email = (body.email ?? 'admin@esportstalks.in').trim().toLowerCase()
  const password = body.password ?? ''
  const totpCode = (body.totpCode ?? '').trim()

  if (!email || !password) {
    return c.json({ error: 'Email and password are required' }, 400)
  }

  const db = isDatabaseConfigured() ? getDb() : null
  const [userRow] = db
    ? await db
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.email, email))
        .limit(1)
    : []

  if (userRow?.lockedUntil) {
    const lockMs = new Date(userRow.lockedUntil).getTime()
    if (!Number.isNaN(lockMs) && lockMs > Date.now()) {
      const minsLeft = Math.max(1, Math.ceil((lockMs - Date.now()) / 60_000))
      return c.json(
        { error: `Account temporarily locked due to too many failed attempts. Try again in ${minsLeft} min.` },
        429
      )
    }
  }

  try {
    const actor = await authenticateAdminUser(
      email,
      password,
      verifyAdminPassword
    )

    if (userRow?.totpEnabled && userRow.totpSecret) {
      if (!totpCode) {
        return c.json({ requiresTotp: true, error: 'Enter your 6-digit authenticator code (or backup code).' }, 401)
      }
      const { verifyTotpCode, hashBackupCode } = await import('../../services/totp')
      const totpOk = verifyTotpCode(userRow.totpSecret, totpCode)
      let backupMatchedIndex = -1
      if (!totpOk && Array.isArray(userRow.totpBackupCodes)) {
        const hashed = hashBackupCode(totpCode)
        backupMatchedIndex = userRow.totpBackupCodes.indexOf(hashed)
      }
      if (!totpOk && backupMatchedIndex === -1) {
        return c.json({ requiresTotp: true, error: 'Invalid authenticator or backup code.' }, 401)
      }
      if (backupMatchedIndex !== -1 && db) {
        const nextCodes = [...(userRow.totpBackupCodes ?? [])]
        nextCodes.splice(backupMatchedIndex, 1)
        await db.update(adminUsers).set({ totpBackupCodes: nextCodes }).where(eq(adminUsers.id, userRow.id))
      }
    }

    if (db && userRow) {
      await db
        .update(adminUsers)
        .set({ failedLoginAttempts: 0, lockedUntil: null })
        .where(eq(adminUsers.id, userRow.id))
      await db
        .insert(auditLogs)
        .values({
          actorId: userRow.id,
          actorEmail: email,
          action: 'login_success',
          entityType: 'auth',
          entityId: userRow.id,
          details: { used2fa: Boolean(userRow.totpEnabled) },
        })
        .catch(() => {})
    }

    const token = createSessionToken(actor.email)
    const isHttps =
      c.req.header('x-forwarded-proto') === 'https' ||
      c.req.url.startsWith('https://')

    setCookie(c, CMS_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'Lax',
      secure: isHttps,
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })

    return c.json({
      ok: true,
      email: actor.email,
      role: actor.role,
    })
  } catch (error) {
    if (db && userRow) {
      const nextAttempts = (userRow.failedLoginAttempts ?? 0) + 1
      const lockedUntil = nextAttempts >= 5 ? new Date(Date.now() + 15 * 60_000) : null
      await db
        .update(adminUsers)
        .set({ failedLoginAttempts: lockedUntil ? 0 : nextAttempts, lockedUntil })
        .where(eq(adminUsers.id, userRow.id))
        .catch(() => {})
      await db
        .insert(auditLogs)
        .values({
          actorId: userRow.id,
          actorEmail: email,
          action: lockedUntil ? 'login_locked' : 'login_failed',
          entityType: 'auth',
          entityId: userRow.id,
          details: { attempts: nextAttempts },
        })
        .catch(() => {})
    }
    const message =
      error instanceof Error ? error.message : 'Account not authorized'
    const isInvalidCreds = message.toLowerCase().includes('password')
    return c.json({ error: message }, isInvalidCreds ? 401 : 403)
  }
})

cmsApi.post('/auth/logout', (c) => {
  deleteCookie(c, CMS_COOKIE_NAME, { path: '/' })
  return c.json({ ok: true })
})

cmsApi.post('/auth/change-password', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    await changeOwnPassword(actor, body, verifyAdminPassword)
    return c.json({ ok: true })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Password change failed' },
      400
    )
  }
})

// ---------- Revalidate & Archive ----------
cmsApi.post('/revalidate', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const result = await triggerFrontendRevalidate([
    '/',
    '/news',
    '/live',
    '/pickem',
    '/bgmi',
    '/bgmi/tournaments',
    '/bgmi/rankings',
    '/bgmi/transfers',
  ])
  return c.json(result)
})

cmsApi.get('/archive', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const typeParam = c.req.query('entityType')
    const validType =
      typeParam === 'org' ||
      typeParam === 'team' ||
      typeParam === 'player' ||
      typeParam === 'creator' ||
      typeParam === 'tournament' ||
      typeParam === 'codex_entry'
        ? typeParam
        : undefined
    const items = await listArchivedEntities(actor, validType)
    return c.json({ items })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Forbidden' },
      403
    )
  }
})

cmsApi.post('/archive', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await archiveEntity(actor, body)
    await triggerFrontendRevalidate()
    return c.json(result)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to update archive state' },
      403
    )
  }
})

// ---------- Articles & Pages ----------
cmsApi.post('/articles', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  if (!isDatabaseConfigured()) {
    return c.json(
      { error: 'Connect Cloudflare D1 (CLOUDFLARE_API_TOKEN & D1_DATABASE_ID) to publish articles.' },
      400
    )
  }
  try {
    const body = await c.req.json()
    const saved = await saveArticleWithRbac(actor, body)
    const reval =
      saved.status === 'published'
        ? await triggerFrontendRevalidate([
            '/',
            '/news',
            `/news/${saved.slug}`,
          ])
        : null
    return c.json({
      ok: true,
      id: saved.id,
      slug: saved.slug,
      status: saved.status,
      authorName: saved.authorName,
      queuedForReview: saved.queuedForReview,
      revalidated: reval,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save article'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/articles/publish', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  if (!isDatabaseConfigured()) {
    return c.json(
      { error: 'Connect Cloudflare D1 (CLOUDFLARE_API_TOKEN & D1_DATABASE_ID) to publish articles.' },
      400
    )
  }
  try {
    const body = await c.req.json()
    const published = await publishArticleDraft(actor, body)
    const reval =
      published.status === 'published'
        ? await triggerFrontendRevalidate([
            '/',
            '/news',
            `/news/${published.slug}`,
          ])
        : null
    return c.json({
      ok: true,
      ...published,
      revalidated: reval,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to publish draft'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/pages', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  if (!isDatabaseConfigured()) {
    return c.json(
      { error: 'Connect Cloudflare D1 (CLOUDFLARE_API_TOKEN & D1_DATABASE_ID) to save pages.' },
      400
    )
  }
  try {
    const body = await c.req.json()
    const saved = await savePageWithRbac(actor, body)
    const reval = saved.isPublished
      ? await triggerFrontendRevalidate([`/p/${saved.slug}`, '/'])
      : null
    return c.json({
      ok: true,
      slug: saved.slug,
      isPublished: saved.isPublished,
      revalidated: reval,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save page'
    return c.json({ error: msg }, errStatus(msg))
  }
})

// ---------- Media (Cloudflare R2) ----------
cmsApi.get('/media', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const assets = await listMediaAssets()
  return c.json({ ok: true, assets })
})

cmsApi.post('/media', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    assertPermission(actor, 'manage_media')
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Forbidden' },
      403
    )
  }

  const formData = await c.req.parseBody()
  const file = formData.file
  const folder = String(formData.folder ?? 'general')
  const rawCustomName =
    typeof formData.customName === 'string' ? formData.customName.trim() : ''

  if (!(file instanceof File)) {
    return c.json({ error: 'File is required' }, 400)
  }

  let resolvedFilename = file.name
  if (rawCustomName) {
    const extMatch = file.name.match(/(\.[a-zA-Z0-9]{1,8})$/)
    const hasCustomExt = /\.[a-zA-Z0-9]{1,8}$/.test(rawCustomName)
    resolvedFilename =
      hasCustomExt || !extMatch ? rawCustomName : `${rawCustomName}${extMatch[1]}`
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  try {
    const uploaded = await uploadMediaBuffer({
      buffer,
      filename: resolvedFilename,
      mimeType: file.type || 'image/webp',
      folder,
    })

    if (isDatabaseConfigured()) {
      const db = getDb()
      await db.insert(mediaAssets).values({
        filename: resolvedFilename,
        url: uploaded.url,
        key: uploaded.key,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        folder,
      })
    }

    return c.json({
      ok: true,
      asset: { ...uploaded, filename: resolvedFilename },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upload failed'
    return c.json({ error: message }, 500)
  }
})

cmsApi.patch('/media', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    assertPermission(actor, 'manage_media')
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Forbidden' },
      403
    )
  }

  const body = (await c.req.json().catch(() => null)) as {
    id?: string
    filename?: string
  } | null
  if (!body?.id || !body?.filename?.trim()) {
    return c.json({ error: 'Asset id and filename are required' }, 400)
  }

  const result = await renameMediaAsset(body.id, body.filename)
  if (!result.ok) {
    return c.json({ error: result.error ?? 'Rename failed' }, 404)
  }
  return c.json(result)
})

cmsApi.delete('/media', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    assertPermission(actor, 'manage_media')
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Forbidden' },
      403
    )
  }

  const body = (await c.req.json().catch(() => null)) as { id?: string } | null
  if (!body?.id) {
    return c.json({ error: 'Asset id is required' }, 400)
  }

  const result = await deleteMediaAsset(body.id)
  if (!result.ok) {
    return c.json({ error: result.error ?? 'Delete failed' }, 404)
  }
  return c.json(result)
})

// ---------- Site & Navigation ----------
cmsApi.post('/site', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    assertPermission(actor, 'manage_site')
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Forbidden' },
      403
    )
  }
  if (!isDatabaseConfigured()) {
    return c.json(
      { error: 'Connect Cloudflare D1 (CLOUDFLARE_API_TOKEN & D1_DATABASE_ID) to save CMS changes.' },
      400
    )
  }

  const body = (await c.req.json()) as {
    siteName: string
    tagline: string
    announcementText: string
    announcementUrl: string
    announcementActive: boolean
    logoUrl?: string | null
    heroHeadline: string
    heroSubheadline: string
    heroBannerUrl?: string | null
    defaultRegion: string
    primaryColor?: string
    socials?: SocialLinkConfig[]
    sections?: {
      id: string
      title: string
      isEnabled: boolean
      sortOrder: number
    }[]
  }

  const db = getDb()
  await db
    .insert(siteSettings)
    .values({
      id: 'default',
      siteName: body.siteName,
      tagline: body.tagline,
      announcementText: body.announcementText,
      announcementUrl: body.announcementUrl,
      announcementActive: body.announcementActive,
      logoUrl: body.logoUrl || '/esportstalks-mark.jpg',
      heroHeadline: body.heroHeadline,
      heroSubheadline: body.heroSubheadline,
      heroBannerUrl: body.heroBannerUrl || null,
      defaultRegion: body.defaultRegion,
      primaryColor: body.primaryColor || '#7C3AED',
      socials: Array.isArray(body.socials) ? body.socials : [],
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: siteSettings.id,
      set: {
        siteName: body.siteName,
        tagline: body.tagline,
        announcementText: body.announcementText,
        announcementUrl: body.announcementUrl,
        announcementActive: body.announcementActive,
        ...(body.logoUrl !== undefined
          ? { logoUrl: body.logoUrl || '/esportstalks-mark.jpg' }
          : {}),
        heroHeadline: body.heroHeadline,
        heroSubheadline: body.heroSubheadline,
        heroBannerUrl: body.heroBannerUrl || null,
        defaultRegion: body.defaultRegion,
        ...(body.primaryColor ? { primaryColor: body.primaryColor } : {}),
        ...(Array.isArray(body.socials) ? { socials: body.socials } : {}),
        updatedAt: new Date(),
      },
    })

  if (Array.isArray(body.sections)) {
    for (const sec of body.sections) {
      await db
        .update(homeSections)
        .set({
          title: sec.title,
          isEnabled: sec.isEnabled,
          sortOrder: sec.sortOrder,
          updatedAt: new Date(),
        })
        .where(eq(homeSections.id, sec.id))
    }
  }

  const reval = await triggerFrontendRevalidate(['/'])
  return c.json({ ok: true, revalidated: reval })
})

cmsApi.post('/site/nav', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const item = await upsertNavigationItem(actor, body)
    await triggerFrontendRevalidate()
    return c.json({ ok: true, item })
  } catch (err) {
    return c.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to save navigation link',
      },
      400
    )
  }
})

cmsApi.delete('/site/nav', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.query('id')
  if (!id) return c.json({ error: 'Nav item id required' }, 400)
  try {
    await deleteNavigationItem(actor, id)
    await triggerFrontendRevalidate()
    return c.json({ ok: true })
  } catch (err) {
    return c.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to delete navigation link',
      },
      403
    )
  }
})

// ---------- Games, Tiers, Orgs, Teams, Creators ----------
cmsApi.post('/games', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const saved = await upsertGame(actor, body)
    if (isQueuedResult(saved)) {
      return c.json({
        ok: true,
        queued: true,
        reviewItem: saved.reviewItem,
        message: 'Game change submitted to Review Queue for Lead Approval.',
      })
    }
    await triggerFrontendRevalidate(['/', `/${saved?.slug ?? ''}`])
    return c.json({ ok: true, game: saved })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Validation failed' },
      400
    )
  }
})

cmsApi.post('/tiers', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const saved = await upsertTournamentTier(actor, body)
    await triggerFrontendRevalidate(['/'])
    return c.json({ ok: true, tier: saved })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Validation failed' },
      400
    )
  }
})

cmsApi.post('/orgs', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const saved = await upsertOrg(actor, body)
    if (isQueuedResult(saved)) {
      return c.json({
        ok: true,
        queued: true,
        reviewItem: saved.reviewItem,
        message: 'Organization change submitted to Review Queue for Lead Approval.',
      })
    }
    const paths = ['/', '/orgs']
    if (saved && 'slug' in saved && typeof saved.slug === 'string') {
      paths.push(`/orgs/${saved.slug}`)
    }
    await triggerFrontendRevalidate(paths)
    return c.json({ ok: true, org: saved })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Validation failed' },
      400
    )
  }
})

cmsApi.post('/orgs/sync-divisions', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as {
      orgId?: string
      gameIds?: string[]
      region?: string | null
    }
    if (!body?.orgId) return c.json({ error: 'orgId is required' }, 400)
    const result = await syncOrgDivisions(actor, {
      orgId: body.orgId,
      gameIds: body.gameIds,
      region: body.region,
    })
    await triggerFrontendRevalidate(['/', '/orgs'])
    return c.json(result)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to sync divisions' },
      400
    )
  }
})

cmsApi.post('/teams', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const saved = await upsertTeam(actor, body)
    if (isQueuedResult(saved)) {
      return c.json({
        ok: true,
        queued: true,
        reviewItem: saved.reviewItem,
        message: 'Team roster change submitted to Review Queue for Lead Approval.',
      })
    }
    await triggerFrontendRevalidate(['/'])
    return c.json({ ok: true, team: saved })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Validation failed' },
      400
    )
  }
})

cmsApi.delete('/teams', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json().catch(() => null)) as { id?: string } | null
    if (!body?.id) return c.json({ error: 'Team id is required' }, 400)
    const res = await deleteTeam(actor, body.id)
    await triggerFrontendRevalidate(['/'])
    return c.json(res)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Delete failed' },
      400
    )
  }
})

cmsApi.get('/creators', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const orgId = c.req.query('orgId') ?? undefined
  const creators = await listCreatorsAll(orgId)
  return c.json({ creators })
})

cmsApi.post('/creators', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const creator = await upsertCreator(actor, body)
    if (isQueuedResult(creator)) {
      return c.json({
        ok: true,
        queued: true,
        reviewItem: creator.reviewItem,
        message: 'Creator change submitted to Review Queue for Lead Approval.',
      })
    }
    await triggerFrontendRevalidate(['/', '/creators'])
    return c.json({ ok: true, creator })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to save creator' },
      400
    )
  }
})

cmsApi.post('/orgs/remove-creator', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await removeCreatorFromOrg(actor, body)
    if (isQueuedResult(result)) {
      return c.json({
        ok: true,
        queued: true,
        reviewItem: result.reviewItem,
        message: 'Creator removal submitted to Review Queue for Lead Approval.',
      })
    }
    await triggerFrontendRevalidate(['/', '/orgs', '/creators'])
    return c.json({ ok: true, creator: result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to remove creator from organization'
    return c.json({ error: msg }, errStatus(msg))
  }
})

// ---------- Players & Transfers ----------
cmsApi.post('/players', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const saved = await upsertPlayer(actor, body)
    if (isQueuedResult(saved)) {
      return c.json({
        ok: true,
        queued: true,
        reviewItem: saved.reviewItem,
        message: 'Player change submitted to Review Queue for Lead Approval.',
      })
    }
    await triggerFrontendRevalidate(['/', '/players'])
    return c.json({ ok: true, player: saved })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Validation failed' },
      400
    )
  }
})

cmsApi.post('/players/stats', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const stat = await addPlayerTournamentStat(actor, body)
    await triggerFrontendRevalidate(['/'])
    return c.json({ ok: true, stat })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to save stat' },
      400
    )
  }
})

cmsApi.post('/players/switch-org', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await switchPlayerOrg(actor, body)
    if (isQueuedResult(result)) {
      return c.json({
        ok: true,
        queued: true,
        reviewItem: result.reviewItem,
        message:
          'message' in result && typeof result.message === 'string'
            ? result.message
            : 'Roster transfer submitted to Review Queue for Lead Approval.',
      })
    }
    await triggerFrontendRevalidate(['/', '/players'])
    return c.json(result)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Transfer failed' },
      400
    )
  }
})

cmsApi.post('/players/tenure', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const tenure = await addManualTenure(actor, body)
    await triggerFrontendRevalidate(['/', '/players', '/orgs'])
    return c.json({ ok: true, tenure })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to add history' },
      400
    )
  }
})

cmsApi.post('/players/tenure/end', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await endPlayerTenure(actor, body)
    await triggerFrontendRevalidate(['/', '/players', '/orgs'])
    return c.json(result)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to end tenure' },
      400
    )
  }
})

cmsApi.delete('/players/tenure/:id', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const playerId = c.req.query('playerId')
    const result = await deletePlayerTenure(actor, {
      tenureId: c.req.param('id'),
      ...(playerId ? { playerId } : {}),
    })
    await triggerFrontendRevalidate(['/', '/players', '/orgs'])
    return c.json(result)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to delete career history entry' },
      400
    )
  }
})

cmsApi.post('/roster/transfer', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  if (!isDatabaseConfigured()) {
    return c.json(
      { error: 'Connect Cloudflare D1 (CLOUDFLARE_API_TOKEN & D1_DATABASE_ID) to execute transfers.' },
      400
    )
  }
  try {
    const body = (await c.req.json()) as {
      playerId: string
      toTeamId?: string | null
      toOrgId?: string | null
      role?: string
      credibility?: 'official' | 'confirmed' | 'rumor'
      summary: string
      sourceUrl?: string | null
    }
    const result = await switchPlayerOrg(actor, {
      playerId: body.playerId,
      toOrgId: body.toOrgId ?? null,
      toTeamId: body.toTeamId ?? null,
      role: body.role || 'Player',
      tenureType: 'permanent',
      credibility: body.credibility || 'official',
      summary: body.summary,
      sourceUrl: body.sourceUrl ?? null,
      postToTransfers: true,
    })
    if (isQueuedResult(result)) {
      return c.json({
        ok: true,
        queued: true,
        reviewItem: result.reviewItem,
        message:
          'message' in result && typeof result.message === 'string'
            ? result.message
            : 'Roster transfer submitted to Review Queue for Lead Approval.',
      })
    }
    const reval = await triggerFrontendRevalidate(['/'])
    return c.json({ ok: true, result, revalidated: reval })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Transfer failed'
    return c.json({ error: msg }, errStatus(msg))
  }
})

// ---------- Rankings, Streams, Reviews, Team RBAC ----------
cmsApi.get('/rankings', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const gameId = c.req.query('gameId') ?? undefined
  const rankings = await listRankingsAdmin(gameId)
  return c.json({ rankings })
})

cmsApi.post('/rankings', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const snapshot = await saveRankingSnapshot(actor, body)
    await triggerFrontendRevalidate()
    return c.json({ ok: true, snapshot })
  } catch (err) {
    return c.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to publish ranking snapshot',
      },
      400
    )
  }
})

cmsApi.get('/streams', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const streams = await listLiveStreamsAdmin()
  return c.json({ streams })
})

cmsApi.post('/streams', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const stream = await upsertLiveStream(actor, body)
    await triggerFrontendRevalidate()
    return c.json({ ok: true, stream })
  } catch (err) {
    return c.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to save live stream',
      },
      400
    )
  }
})

cmsApi.delete('/streams', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.query('id')
  if (!id) return c.json({ error: 'Stream id required' }, 400)
  try {
    await deleteLiveStream(actor, id)
    await triggerFrontendRevalidate()
    return c.json({ ok: true })
  } catch (err) {
    return c.json(
      {
        error: err instanceof Error ? err.message : 'Failed to delete stream',
      },
      403
    )
  }
})

cmsApi.get('/reviews', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const items = await listReviewQueue(actor)
    return c.json({ items })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Forbidden' },
      403
    )
  }
})

cmsApi.post('/reviews', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const updated = await processReviewQueueItem(actor, body)
    await triggerFrontendRevalidate([
      '/',
      '/news',
      '/orgs',
      '/players',
      '/creators',
      '/tournaments',
      '/bgmi',
    ])
    return c.json({ ok: true, item: updated })
  } catch (err) {
    const msg = formatFriendlyError(err, 'Failed to review item')
    return c.json({ error: msg }, errStatus(msg))
  }
})

// ---------- Search, Duplicates, Verification Locks & Bulk Import ----------
cmsApi.get('/search', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const q = c.req.query('q') ?? ''
  const results = await globalCmsSearch(q, actor)
  return c.json({ results })
})

cmsApi.get('/duplicates', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const rawType = c.req.query('type') ?? 'player'
  const type =
    rawType === 'org' || rawType === 'game' || rawType === 'player'
      ? rawType
      : 'player'
  const q = c.req.query('q') ?? ''
  const candidates = await findDuplicateCandidates(type, q)
  return c.json({ candidates })
})

cmsApi.get('/social-identity/audit', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  if (actor.role !== 'super_admin') {
    return c.json({ error: 'Only Super Admins can run the social identity audit.' }, 403)
  }
  const scope = c.req.query('scope') ?? 'all'
  if (!['all', 'org', 'player', 'creator'].includes(scope)) {
    return c.json({ error: 'scope must be all, org, player, or creator.' }, 400)
  }
  try {
    const result = await auditSocialIdentityMatches(
      scope as 'all' | 'org' | 'player' | 'creator'
    )
    return c.json({ ok: true, ...result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Social identity audit failed'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/social-identity/merge', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  if (actor.role !== 'super_admin') {
    return c.json({ error: 'Only Super Admins can merge social identity matches.' }, 403)
  }
  try {
    const body = await c.req.json()
    const result = await mergeSocialIdentityEntities(actor, body)
    const paths =
      result.entityType === 'org'
        ? ['/', '/orgs', '/players', '/creators']
        : result.entityType === 'player'
          ? ['/', '/players', '/creators']
          : ['/', '/creators', '/orgs']
    await triggerFrontendRevalidate(paths)
    return c.json(result)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Social identity merge failed'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/verify-entity', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const updated = await toggleEntityVerified(actor, body)
    await triggerFrontendRevalidate(['/', '/orgs', '/players'])
    return c.json({ ok: true, entity: updated })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to toggle lock'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/bulk-import/orgs', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await bulkImportOrgs(actor, body)
    if (result.created > 0) {
      await triggerFrontendRevalidate(['/', '/orgs'])
    }
    return c.json(result)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Bulk import failed'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/bulk-import/players', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await bulkImportPlayers(actor, body)
    if (result.created > 0) {
      await triggerFrontendRevalidate(['/', '/players', '/bgmi'])
    }
    return c.json(result)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Bulk import failed'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/bulk-import/creators', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await bulkImportCreators(actor, body)
    if (result.created > 0) {
      await triggerFrontendRevalidate(['/', '/creators', '/orgs'])
    }
    return c.json(result)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Bulk import failed'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/team', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const member = await upsertAdminUser(actor, body)
    return c.json({ ok: true, member })
  } catch (err) {
    return c.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to save team member',
      },
      403
    )
  }
})

cmsApi.delete('/team', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.query('id')
  if (!id) return c.json({ error: 'Member id required' }, 400)
  try {
    await deleteAdminUser(actor, id)
    return c.json({ ok: true })
  } catch (err) {
    return c.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to remove team member',
      },
      403
    )
  }
})

// ---------- Tournaments & Match Desk ----------
cmsApi.post('/tournaments', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const tournament = await upsertTournament(actor, body)
    if (isQueuedResult(tournament)) {
      return c.json({
        ok: true,
        queued: true,
        reviewItem: tournament.reviewItem,
        message: 'Tournament change submitted to Review Queue for Lead Approval.',
      })
    }
    if (tournament?.status !== 'draft') {
      await triggerFrontendRevalidate(['/', '/tournaments'])
    }
    return c.json({ ok: true, tournament })
  } catch (err) {
    return c.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to save tournament',
      },
      400
    )
  }
})

cmsApi.post('/tournaments/publish', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await publishTournamentDraft(actor, body)
    if (isQueuedResult(result)) {
      return c.json({
        ok: true,
        queued: true,
        reviewItem: result.reviewItem,
        message: 'Tournament publish request submitted to Review Queue for Lead Approval.',
      })
    }
    await triggerFrontendRevalidate(['/', '/tournaments'])
    return c.json({ ok: true, tournament: result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to publish tournament draft'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/tournaments/bulk-teams', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await bulkAddTournamentTeams(actor, body)
    await triggerFrontendRevalidate(['/'])
    return c.json(result)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to add teams' },
      400
    )
  }
})

cmsApi.post('/tournaments/lock', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as {
      tournamentId: string
      locked: boolean
    }
    const updated = await toggleTournamentLock(
      actor,
      body.tournamentId,
      body.locked
    )
    return c.json({ ok: true, tournament: updated })
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to toggle lock' },
      403
    )
  }
})

cmsApi.post('/tournaments/mass-save', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await massSaveTournamentDesk(actor, body)
    await triggerFrontendRevalidate(['/'])
    return c.json(result)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Mass save failed' },
      400
    )
  }
})

cmsApi.post('/tournaments/match', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown> & {
      mode?: 'br' | 'series'
      tournamentId?: string
    }
    const result =
      body.mode === 'series'
        ? await recordOrUpdateSeriesMatch(actor, body)
        : await recordOrUpdateBrMatch(actor, body)

    const slug = result.gameSlug || 'bgmi'
    const reval = await triggerFrontendRevalidate([
      '/',
      `/${slug}`,
      `/${slug}/tournaments`,
    ])
    return c.json({ ok: true, match: result.match, revalidated: reval })
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to save match'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/tournaments/fixture', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await saveTournamentFixtureBatch(actor, body)
    const slug = result.gameSlug || 'valorant'
    const reval = await triggerFrontendRevalidate([
      '/',
      `/${slug}`,
      `/${slug}/tournaments`,
    ])
    return c.json({ ...result, revalidated: reval })
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to save fixture'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/tournaments/match/reorder', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as {
      tournamentId?: string
      orderedMatchIds?: string[]
    }
    if (!body.tournamentId || !Array.isArray(body.orderedMatchIds)) {
      return c.json(
        { error: 'tournamentId and orderedMatchIds are required' },
        400
      )
    }
    const res = await reorderTournamentMatches(
      actor,
      body.tournamentId,
      body.orderedMatchIds
    )
    await triggerFrontendRevalidate(['/'])
    return c.json(res)
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : 'Failed to reorder matches'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.delete('/tournaments/match', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.query('id')
  if (!id) return c.json({ error: 'Match id required' }, 400)
  try {
    const res = await deleteTournamentMatch(actor, id)
    await triggerFrontendRevalidate(['/'])
    return c.json(res)
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : 'Failed to delete match'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/tournaments/placement', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const placement = await upsertTournamentParticipantPlacement(actor, body)
    await triggerFrontendRevalidate(['/'])
    return c.json({ ok: true, placement })
  } catch (err) {
    return c.json(
      {
        error: err instanceof Error ? err.message : 'Failed to save placement',
      },
      400
    )
  }
})

cmsApi.post('/tournaments/recalculate', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as { tournamentId?: string }
    if (!body.tournamentId) {
      return c.json({ error: 'tournamentId is required' }, 400)
    }
    const res = await recalculateTournamentStandingsFromMatches(
      actor,
      body.tournamentId
    )
    await triggerFrontendRevalidate(['/'])
    return c.json(res)
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Failed to recalculate standings'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/tournaments/overall-standings', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const res = await saveTournamentOverallStandings(actor, body)
    await triggerFrontendRevalidate(['/', '/tournaments'])
    return c.json(res)
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Failed to publish overall standings'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/tournaments/conclude', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const res = await concludeTournament(actor, body)
    await triggerFrontendRevalidate(['/', '/tournaments', '/players'])
    return c.json(res)
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Failed to conclude tournament'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/tournaments/remove-team', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as {
      tournamentId: string
      teamId: string
    }
    const result = await removeTournamentParticipant(
      actor,
      body.tournamentId,
      body.teamId
    )
    return c.json(result)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Remove failed' },
      400
    )
  }
})

cmsApi.post('/tournaments/participant-stage', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as {
      tournamentId: string
      teamId: string
      stageId: string | null
    }
    const result = await updateTournamentParticipantStage(
      actor,
      body.tournamentId,
      body.teamId,
      body.stageId ?? null
    )
    await triggerFrontendRevalidate(['/', '/tournaments'])
    return c.json(result)
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Stage update failed' },
      errStatus(err instanceof Error ? err.message : '')
    )
  }
})

cmsApi.post('/tournaments/stages', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const stage = await upsertTournamentStage(actor, body)
    await triggerFrontendRevalidate(['/'])
    return c.json({ ok: true, stage })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save stage'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.get('/applications', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const applications = await listContributorApplications(actor)
    return c.json({ applications })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Forbidden'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/applications/decision', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await processContributorApplication(actor, body)
    return c.json(result)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to process application'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.delete('/tournaments/stages', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.query('id')
  if (!id) return c.json({ error: 'Stage id required' }, 400)
  try {
    const res = await deleteTournamentStage(actor, id)
    await triggerFrontendRevalidate(['/'])
    return c.json(res)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to delete stage'
    return c.json({ error: msg }, errStatus(msg))
  }
})


function registerHardDeleteRoute<T>(
  path: string,
  deleter: (actor: AdminActor, id: string) => Promise<T>,
  getRevalidatePaths: (deleted: T) => string[]
) {
  cmsApi.delete(path, async (c) => {
    const actor = await requireActor(c)
    if (!actor) return c.json({ error: 'Unauthorized' }, 401)
    const id = c.req.query('id')
    if (!id) return c.json({ error: 'id query param is required' }, 400)
    try {
      const deleted = await deleter(actor, id)
      const paths = getRevalidatePaths(deleted)
      if (paths.length > 0) {
        await triggerFrontendRevalidate(paths)
      }
      return c.json({ ok: true, deleted })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Delete failed'
      return c.json({ error: msg }, errStatus(msg))
    }
  })
}

registerHardDeleteRoute('/articles', deleteArticle, () => ['/', '/news'])
registerHardDeleteRoute('/pages', deletePage, (d) => ['/', `/p/${d.slug}`])
registerHardDeleteRoute('/games', deleteGame, () => ['/'])
registerHardDeleteRoute('/tiers', deleteTournamentTier, () => ['/'])
registerHardDeleteRoute('/orgs', deleteOrg, () => ['/', '/orgs', '/bgmi'])
registerHardDeleteRoute('/players', deletePlayer, () => ['/', '/bgmi'])
registerHardDeleteRoute('/creators', deleteCreator, () => ['/', '/creators'])
registerHardDeleteRoute('/tournaments', deleteTournament, () => ['/', '/bgmi', '/tournaments'])
registerHardDeleteRoute('/rankings', deleteRankingSnapshot, () => ['/', '/bgmi'])
registerHardDeleteRoute('/roster/transfer', deleteTransfer, () => ['/', '/bgmi'])
registerHardDeleteRoute('/reviews', deleteReviewQueueItem, () => [])
registerHardDeleteRoute('/applications', deleteContributorApplication, () => [])

// ---------- Game Codex (Centralized Multi-Game Encyclopedia) ----------
cmsApi.get('/codex', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  if (
    !hasPermission(actor, 'manage_codex') &&
    !hasPermission(actor, 'manage_games')
  ) {
    return c.json(
      { error: `Permission denied: ${actor.role} cannot access Game Codex` },
      403
    )
  }
  const gameId = c.req.query('gameId')
  const categoryId = c.req.query('categoryId') ?? undefined
  if (gameId) {
    if (!canAccessGame(actor, gameId)) {
      return c.json(
        { error: 'Permission denied: you are not assigned to this game.' },
        403
      )
    }
    const data = await listCodexDataForGame(gameId, categoryId)
    return c.json(data)
  }
  const overview = await listCodexOverviewForCms()
  return c.json({
    ...overview,
    games: overview.games.filter((g) => canAccessGame(actor, g.id)),
  })
})

cmsApi.post('/codex/categories', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const saved = await upsertCodexCategory(actor, body)
    if (isQueuedResult(saved)) {
      return c.json({
        ok: true,
        queued: true,
        reviewItem: saved.reviewItem,
        message: 'Codex category change submitted to Review Queue for Lead Approval.',
      })
    }
    await triggerFrontendRevalidate(['/'])
    return c.json({ ok: true, category: saved })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save category'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.delete('/codex/categories', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.query('id')
  if (!id) return c.json({ error: 'Category id required' }, 400)
  try {
    const deleted = await deleteCodexCategory(actor, id)
    await triggerFrontendRevalidate(['/'])
    return c.json({ ok: true, deleted })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to delete category'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/codex/apply-preset', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const res = await applyCodexTemplatePack(actor, body)
    await triggerFrontendRevalidate(['/'])
    return c.json(res)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to apply preset'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/codex/entries', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const saved = await upsertCodexEntry(actor, body)
    if (isQueuedResult(saved)) {
      return c.json({
        ok: true,
        queued: true,
        reviewItem: saved.reviewItem,
        message: 'Codex entry submitted to Review Queue for Lead Approval.',
      })
    }
    await triggerFrontendRevalidate(['/'])
    return c.json({ ok: true, entry: saved })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save codex entry'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/codex/bulk-import', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const result = await bulkImportCodexEntries(actor, body)
    if (result.created > 0) {
      await triggerFrontendRevalidate(['/'])
    }
    return c.json(result)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Bulk import failed'
    return c.json({ error: msg }, errStatus(msg))
  }
})

registerHardDeleteRoute('/codex/entries', deleteCodexEntry, () => ['/'])

// ---------- My Activity, Returned Tasks, Notifications & Alerts ----------
cmsApi.get('/activity', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const data = await getMyActivityData(actor)
    return c.json(data)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to load activity'
    return c.json({ error: msg }, 500)
  }
})

cmsApi.get('/activity/review-item', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.query('id')
  if (!id) return c.json({ error: 'id query param required' }, 400)
  try {
    const item = await getMyReviewQueueItemById(actor, id)
    return c.json({ item })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to load review item'
    return c.json({ error: msg }, msg.includes('Permission') ? 403 : 404)
  }
})

cmsApi.post('/activity/resubmit', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const item = await resubmitReturnedReviewItem(actor, body)
    return c.json({ ok: true, item })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Resubmit failed'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/activity/withdraw', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const item = await withdrawReturnedReviewItem(actor, body)
    return c.json({ ok: true, item })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Withdraw failed'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.get('/notifications', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const data = await listUserNotifications(actor)
    return c.json(data)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to load notifications'
    return c.json({ error: msg }, 500)
  }
})

cmsApi.post('/notifications/read', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const res = await markUserNotificationsRead(actor, body)
    return c.json(res)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to mark notifications'
    return c.json({ error: msg }, 400)
  }
})

cmsApi.get('/alerts', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const data = await getAlertsAdminDashboard(actor)
    return c.json(data)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Forbidden'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/alerts', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const campaign = await sendCmsAlertCampaign(actor, body)
    return c.json({ ok: true, campaign })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to send alert'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.delete('/alerts', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.query('id')
  if (!id) return c.json({ error: 'Campaign id required' }, 400)
  try {
    const res = await deleteCmsAlertCampaign(actor, id)
    return c.json(res)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to delete alert'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/alerts/rules', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = await c.req.json()
    const rule = await updateCmsAlertRule(actor, body)
    return c.json({ ok: true, rule })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to update alert rule'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/alerts/trigger', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json().catch(() => ({}))) as { ruleKey?: string }
    const res = await triggerAlertRuleNow(actor, body.ruleKey ?? '')
    return c.json(res)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to trigger rule'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.get('/community-submissions', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const status = c.req.query('status') || undefined
    const items = await listCommunitySubmissions(actor, status)
    return c.json({ items })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to load community submissions'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/community-submissions/:id/review', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const id = c.req.param('id')
  try {
    const body = (await c.req.json()) as {
      decision?: 'approved' | 'rejected'
      reviewNote?: string
    }
    if (body.decision !== 'approved' && body.decision !== 'rejected') {
      return c.json({ error: 'Decision must be approved or rejected' }, 400)
    }
    const item = await reviewCommunitySubmission(
      actor,
      id,
      body.decision,
      body.reviewNote
    )
    return c.json({ ok: true, item })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to review submission'
    return c.json({ error: msg }, errStatus(msg))
  }
})

function isValidCronSecret(c: Context): boolean {
  const expected = process.env.CRON_SECRET?.trim()
  if (!expected) return false
  const auth = c.req.header('authorization')?.trim() ?? ''
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : ''
  const header = c.req.header('x-cron-secret')?.trim() ?? ''
  return bearer === expected || header === expected
}

cmsApi.post('/sync-stream-telemetry', async (c) => {
  const isCron = isValidCronSecret(c)
  if (!isCron) {
    const actor = await requireActor(c)
    if (!actor) return c.json({ error: 'Unauthorized' }, 401)
    try {
      assertPermission(actor, 'manage_creators')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Forbidden'
      return c.json({ error: msg }, errStatus(msg))
    }
  }
  try {
    const { syncCreatorStreamTelemetry } = await import('../../services/stream-telemetry')
    const summary = await syncCreatorStreamTelemetry()
    if (summary.totalUpdated > 0) {
      await triggerFrontendRevalidate(['/', '/creators'])
    }
    return c.json({ ok: true, ...summary })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to sync stream telemetry'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/teams/:id/achievements', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const teamId = c.req.param('id')
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const { addLineupAchievement } = await import('../../services/lineup-achievements')
    const result = await addLineupAchievement(actor, {
      teamId,
      gameSlug: typeof body.gameSlug === 'string' ? body.gameSlug : null,
      title: String(body.title ?? ''),
      category: typeof body.category === 'string' ? body.category : null,
      placement:
        body.placement !== '' && body.placement !== null && body.placement !== undefined
          ? Number(body.placement)
          : null,
      year: typeof body.year === 'string' ? body.year : null,
      tournamentId: typeof body.tournamentId === 'string' ? body.tournamentId : null,
      tournamentSlug: typeof body.tournamentSlug === 'string' ? body.tournamentSlug : null,
      tournamentName: typeof body.tournamentName === 'string' ? body.tournamentName : null,
      prizeWonUsd:
        body.prizeWonUsd !== '' && body.prizeWonUsd !== null && body.prizeWonUsd !== undefined
          ? Number(body.prizeWonUsd)
          : null,
      prizeWonInr:
        body.prizeWonInr !== '' && body.prizeWonInr !== null && body.prizeWonInr !== undefined
          ? Number(body.prizeWonInr)
          : null,
      sourceUrl: typeof body.sourceUrl === 'string' ? body.sourceUrl : null,
      playerIds: Array.isArray(body.playerIds) ? body.playerIds.map(String) : null,
    })
    return c.json(result)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to add lineup achievement'
    return c.json({ error: formatFriendlyError(msg) }, errStatus(msg))
  }
})

cmsApi.get('/creators/:creatorId/connect/:platform', async (c) => {
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const platform = c.req.param('platform')
  if (platform !== 'twitch' && platform !== 'kick') {
    return c.json({ error: 'Only Twitch and Kick creator connections are supported.' }, 400)
  }
  try {
    assertPermission(actor, 'manage_creators')
    return c.redirect(
      await startCreatorPlatformOAuth(c.req.param('creatorId'), platform),
      302
    )
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to start creator platform connection'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.get('/creator-audience/oauth/:platform/callback', async (c) => {
  const platform = c.req.param('platform')
  if (platform !== 'twitch' && platform !== 'kick') {
    return c.text('Unsupported creator platform.', 400)
  }
  const cmsUrl = (process.env.CMS_URL || 'https://admin.esportstalks.com').replace(/\/$/, '')
  const providerError = c.req.query('error')
  if (providerError) {
    return c.redirect(`${cmsUrl}/creators?audienceConnection=denied`, 302)
  }
  const state = c.req.query('state')
  const code = c.req.query('code')
  if (!state || !code) return c.text('The platform did not return an OAuth code and state.', 400)
  try {
    await finishCreatorPlatformOAuth(platform, state, code)
    await triggerFrontendRevalidate(['/', '/creators'])
    return c.redirect(`${cmsUrl}/creators?audienceConnection=connected`, 302)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Creator platform connection failed'
    return c.text(msg, 400)
  }
})

cmsApi.post('/sync-creator-audience', async (c) => {
  const isCron = isValidCronSecret(c)
  if (!isCron) {
    const actor = await requireActor(c)
    if (!actor) return c.json({ error: 'Unauthorized' }, 401)
    try {
      assertPermission(actor, 'manage_creators')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Forbidden'
      return c.json({ error: msg }, errStatus(msg))
    }
  }
  try {
    const result = await syncCreatorAudienceCounts()
    await triggerFrontendRevalidate(['/', '/creators'])
    return c.json({ ok: true, ...result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to sync creator audience counts'
    return c.json({ error: msg }, errStatus(msg))
  }
})

cmsApi.post('/sync-news-automation', async (c) => {
  const isCron = isValidCronSecret(c)
  if (!isCron) {
    const actor = await requireActor(c)
    if (!actor) return c.json({ error: 'Unauthorized' }, 401)
    try {
      assertPermission(actor, 'manage_articles')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Forbidden'
      return c.json({ error: msg }, errStatus(msg))
    }
  }
  try {
    const body = (await c.req.json().catch(() => ({}))) as {
      maxItems?: number
      sourceIds?: string[]
    }
    const { runNewsAndPatchNotesAutomation } = await import('../../services/news-automation')
    const result = await runNewsAndPatchNotesAutomation({
      maxItems: body.maxItems,
      sourceIds: body.sourceIds,
    })
    if (result.publishedDirectly > 0) {
      await triggerFrontendRevalidate([
        '/',
        '/news',
        ...result.published.map((a) => `/news/${a.slug}`),
      ])
    }
    return c.json({ ok: true, ...result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to run news & patch notes automation'
    return c.json({ error: msg }, errStatus(msg))
  }
})

async function authorizeCronOrAdmin(
  c: Parameters<typeof requireActor>[0],
  permission: Parameters<typeof assertPermission>[1]
): Promise<Response | null> {
  if (isValidCronSecret(c)) return null
  const actor = await requireActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    assertPermission(actor, permission)
    return null
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Forbidden'
    return c.json({ error: msg }, errStatus(msg))
  }
}

// #1 — Rostermania Wire Auto-Detector
cmsApi.post('/sync-rostermania-ai', async (c) => {
  const denied = await authorizeCronOrAdmin(c, 'manage_players')
  if (denied) return denied
  try {
    const body = (await c.req.json().catch(() => ({}))) as { maxArticles?: number }
    const { runRostermaniaAutoDetector } = await import('../../services/ai-automation-suite')
    const result = await runRostermaniaAutoDetector({ maxArticles: body.maxArticles })
    if (result.insertedDirect > 0) {
      await triggerFrontendRevalidate(['/', '/transfers'])
    }
    return c.json({ ok: true, ...result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to run Rostermania auto-detector'
    return c.json({ error: msg }, errStatus(msg))
  }
})

// #3 — Data Health & Missing Bio Enricher
cmsApi.post('/sync-bio-enricher', async (c) => {
  const denied = await authorizeCronOrAdmin(c, 'manage_players')
  if (denied) return denied
  try {
    const body = (await c.req.json().catch(() => ({}))) as {
      maxPlayers?: number
      maxOrgs?: number
    }
    const { runBioEnricher } = await import('../../services/ai-automation-suite')
    const result = await runBioEnricher({
      maxPlayers: body.maxPlayers,
      maxOrgs: body.maxOrgs,
    })
    if (result.enrichedPlayers > 0 || result.enrichedOrgs > 0) {
      await triggerFrontendRevalidate(['/players', '/orgs'])
    }
    return c.json({ ok: true, ...result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to run bio enricher'
    return c.json({ error: msg }, errStatus(msg))
  }
})

// #4 — Auto SEO & Internal Link Injector
cmsApi.post('/sync-article-seo', async (c) => {
  const denied = await authorizeCronOrAdmin(c, 'manage_articles')
  if (denied) return denied
  try {
    const body = (await c.req.json().catch(() => ({}))) as { maxArticles?: number }
    const { runArticleSeoAndLinker } = await import('../../services/ai-automation-suite')
    const result = await runArticleSeoAndLinker({ maxArticles: body.maxArticles })
    if (result.articlesUpdated > 0) {
      await triggerFrontendRevalidate(['/news'])
    }
    return c.json({ ok: true, ...result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to run article SEO linker'
    return c.json({ error: msg }, errStatus(msg))
  }
})

// #5 — Tournament Lifecycle Auto-Flip & Post-Event Recap Bot
cmsApi.post('/sync-tournament-lifecycle', async (c) => {
  const denied = await authorizeCronOrAdmin(c, 'manage_tournaments')
  if (denied) return denied
  try {
    const body = (await c.req.json().catch(() => ({}))) as { maxRecaps?: number }
    const { runTournamentLifecycleAndRecap } = await import('../../services/ai-automation-suite')
    const result = await runTournamentLifecycleAndRecap({ maxRecaps: body.maxRecaps })
    if (result.flippedToLive > 0 || result.flippedToCompleted > 0 || result.recapsPublished > 0) {
      await triggerFrontendRevalidate(['/', '/live', '/tournaments', '/ewc', '/news'])
    }
    return c.json({ ok: true, ...result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to run tournament lifecycle sync'
    return c.json({ error: msg }, errStatus(msg))
  }
})

// #6 — Patch Notes -> Codex Sync
cmsApi.post('/sync-patch-codex', async (c) => {
  const denied = await authorizeCronOrAdmin(c, 'manage_codex')
  if (denied) return denied
  try {
    const body = (await c.req.json().catch(() => ({}))) as { maxArticles?: number }
    const { runPatchNotesCodexSync } = await import('../../services/ai-automation-suite')
    const result = await runPatchNotesCodexSync({ maxArticles: body.maxArticles })
    return c.json({ ok: true, ...result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to run patch notes codex sync'
    return c.json({ error: msg }, errStatus(msg))
  }
})
