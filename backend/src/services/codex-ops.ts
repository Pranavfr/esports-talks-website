import { and, asc, desc, eq, isNull } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import {
  gameCodexCategories,
  gameCodexEntries,
  type CodexFieldDef,
  type CodexRequirementItem,
  type CodexVariantRow,
  type CodexExtraSpec,
} from '../db/schema/codex'
import { games } from '../db/schema/esports'
import { auditLogs, reviewQueue } from '../db/schema/editorial'
import { getCodexTemplatePack } from './codex-presets'
import { dispatchReviewQueueLifecycleNotifications } from './activity-alerts'
import {
  canAccessGame,
  hasPermission,
  requiresApprovalQueue,
  type AdminActor,
} from './rbac'
import {
  applyCodexTemplateSchema,
  bulkImportCodexEntriesSchema,
  slugify,
  upsertCodexCategorySchema,
  upsertCodexEntrySchema,
} from './validators'

function assertCodexPermission(actor: AdminActor, gameId?: string | null) {
  if (
    !hasPermission(actor, 'manage_codex') &&
    !hasPermission(actor, 'manage_games')
  ) {
    throw new Error(
      `Permission denied: ${actor.role} cannot manage Game Codex`
    )
  }
  if (gameId && !canAccessGame(actor, gameId)) {
    throw new Error(
      'Permission denied: you are not assigned to this game (enable All Games access in Team & Roles)'
    )
  }
}

async function writeCodexAudit(params: {
  actor: AdminActor
  action: string
  entityType: string
  entityId?: string | null
  beforeData?: Record<string, unknown> | null
  afterData?: Record<string, unknown> | null
}) {
  const db = getDb()
  await db.insert(auditLogs).values({
    actorId: params.actor.id,
    actorEmail: params.actor.email,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId ?? null,
    beforeData: params.beforeData ?? null,
    afterData: params.afterData ?? null,
  })
}

async function queueCodexReview(params: {
  actor: AdminActor
  entityType: 'codex_category' | 'codex_entry'
  entityId?: string | null
  action: 'create' | 'update'
  payload: Record<string, unknown>
  sourceUrl?: string | null
}) {
  const db = getDb()
  const [reviewItem] = await db
    .insert(reviewQueue)
    .values({
      submittedById: params.actor.id,
      submittedByEmail: params.actor.email,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      action: params.action,
      payload: params.payload,
      sourceUrl: params.sourceUrl ?? null,
      status: 'pending',
    })
    .returning()

  await writeCodexAudit({
    actor: params.actor,
    action: `submit_${params.entityType}_review`,
    entityType: 'review_queue',
    entityId: reviewItem.id,
    afterData: {
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      action: params.action,
    },
  })

  await dispatchReviewQueueLifecycleNotifications({
    event: 'submitted',
    reviewItem,
    actorEmail: params.actor.email,
  }).catch(() => {})

  return { queued: true as const, reviewItem }
}

export async function listCodexOverviewForCms(gameId?: string) {
  if (!isDatabaseConfigured()) {
    return {
      games: [],
      selectedGameId: null as string | null,
      categories: [],
      entries: [],
      gameEntryCounts: {} as Record<string, number>,
    }
  }
  const db = getDb()
  const [gameRows, allCatRows, allEntryRows] = await Promise.all([
    db.select().from(games).orderBy(asc(games.sortOrder), asc(games.name)),
    db
      .select()
      .from(gameCodexCategories)
      .orderBy(asc(gameCodexCategories.sortOrder), asc(gameCodexCategories.name)),
    db
      .select()
      .from(gameCodexEntries)
      .where(isNull(gameCodexEntries.archivedAt))
      .orderBy(asc(gameCodexEntries.sortOrder), asc(gameCodexEntries.name)),
  ])

  const gameEntryCounts: Record<string, number> = {}
  for (const e of allEntryRows) {
    gameEntryCounts[e.gameId] = (gameEntryCounts[e.gameId] ?? 0) + 1
  }

  const activeGameId =
    gameId && gameRows.some((g) => g.id === gameId)
      ? gameId
      : gameRows[0]?.id ?? null

  const categories = activeGameId
    ? allCatRows
        .filter((c) => c.gameId === activeGameId)
        .map((c) => ({
          ...c,
          entryCount: allEntryRows.filter((e) => e.categoryId === c.id).length,
        }))
    : []

  const entries = activeGameId
    ? allEntryRows.filter((e) => e.gameId === activeGameId)
    : []

  return {
    games: gameRows.map((g) => ({
      id: g.id,
      slug: g.slug,
      name: g.name,
      shortName: g.shortName,
      engineType: g.engineType,
      accentColor: g.accentColor,
      logoUrl: g.logoUrl,
      entryCount: gameEntryCounts[g.id] ?? 0,
      categoryCount: allCatRows.filter((c) => c.gameId === g.id).length,
    })),
    selectedGameId: activeGameId,
    categories,
    entries,
    gameEntryCounts,
  }
}

export async function listCodexDataForGame(gameId: string, categoryId?: string) {
  if (!isDatabaseConfigured()) {
    return { categories: [], entries: [] }
  }
  const db = getDb()
  const [cats, rawEntries] = await Promise.all([
    db
      .select()
      .from(gameCodexCategories)
      .where(eq(gameCodexCategories.gameId, gameId))
      .orderBy(asc(gameCodexCategories.sortOrder), asc(gameCodexCategories.name)),
    db
      .select()
      .from(gameCodexEntries)
      .where(
        and(
          eq(gameCodexEntries.gameId, gameId),
          isNull(gameCodexEntries.archivedAt)
        )
      )
      .orderBy(asc(gameCodexEntries.sortOrder), asc(gameCodexEntries.name)),
  ])

  const categories = cats.map((c) => ({
    ...c,
    entryCount: rawEntries.filter((e) => e.categoryId === c.id).length,
  }))

  const entries = categoryId
    ? rawEntries.filter((e) => e.categoryId === categoryId)
    : rawEntries

  return { categories, entries }
}

export async function upsertCodexCategory(actor: AdminActor, rawInput: unknown) {
  const input = upsertCodexCategorySchema.parse(rawInput)
  assertCodexPermission(actor, input.gameId)

  if (requiresApprovalQueue(actor)) {
    return queueCodexReview({
      actor,
      entityType: 'codex_category',
      entityId: input.id ?? null,
      action: input.id ? 'update' : 'create',
      payload: rawInput as Record<string, unknown>,
    })
  }

  const db = getDb()
  const cleanSlug = slugify(input.slug || input.name) || `category-${Date.now()}`

  const values = {
    gameId: input.gameId,
    slug: cleanSlug,
    name: input.name,
    singularName: input.singularName,
    description: input.description ?? null,
    iconKey: input.iconKey,
    accentColor: input.accentColor,
    subCategories: input.subCategories,
    attributeSchema: input.attributeSchema as CodexFieldDef[],
    variantColumns: input.variantColumns,
    sortOrder: input.sortOrder,
    isActive: input.isActive,
    updatedByEmail: actor.email,
    updatedAt: new Date(),
  }

  let saved
  if (input.id) {
    const [updated] = await db
      .update(gameCodexCategories)
      .set(values)
      .where(eq(gameCodexCategories.id, input.id))
      .returning()
    saved = updated
  } else {
    const [inserted] = await db
      .insert(gameCodexCategories)
      .values({ ...values, createdByEmail: actor.email })
      .onConflictDoUpdate({
        target: [gameCodexCategories.gameId, gameCodexCategories.slug],
        set: values,
      })
      .returning()
    saved = inserted
  }

  await writeCodexAudit({
    actor,
    action: input.id ? 'update_codex_category' : 'create_codex_category',
    entityType: 'codex_category',
    entityId: saved?.id,
    afterData: values,
  })
  return saved
}

export async function deleteCodexCategory(actor: AdminActor, id: string) {
  if (!hasPermission(actor, 'hard_delete')) {
    throw new Error('Permission denied: only users with hard_delete can delete categories')
  }
  const db = getDb()
  const [existing] = await db
    .select()
    .from(gameCodexCategories)
    .where(eq(gameCodexCategories.id, id))
    .limit(1)
  if (!existing) throw new Error('Codex category not found')
  assertCodexPermission(actor, existing.gameId)

  const [deleted] = await db
    .delete(gameCodexCategories)
    .where(eq(gameCodexCategories.id, id))
    .returning()

  await writeCodexAudit({
    actor,
    action: 'delete_codex_category',
    entityType: 'codex_category',
    entityId: id,
    beforeData: deleted as unknown as Record<string, unknown>,
  })
  return deleted
}

export async function applyCodexTemplatePack(actor: AdminActor, rawInput: unknown) {
  const input = applyCodexTemplateSchema.parse(rawInput)
  assertCodexPermission(actor, input.gameId)
  if (requiresApprovalQueue(actor)) {
    throw new Error(
      'Contributors cannot bulk-apply template packs directly. Ask a Lead or Game Editor to apply the template pack.'
    )
  }

  const pack = getCodexTemplatePack(input.packId)
  if (!pack) throw new Error(`Template pack "${input.packId}" not found`)

  const db = getDb()
  const existing = await db
    .select()
    .from(gameCodexCategories)
    .where(eq(gameCodexCategories.gameId, input.gameId))

  const existingBySlug = new Map(existing.map((c) => [c.slug, c]))
  let created = 0
  let updated = 0
  let skipped = 0

  for (const tpl of pack.categories) {
    const match = existingBySlug.get(tpl.slug)
    if (match && !input.overwriteExisting) {
      skipped++
      continue
    }

    const values = {
      gameId: input.gameId,
      slug: tpl.slug,
      name: tpl.name,
      singularName: tpl.singularName,
      description: tpl.description,
      iconKey: tpl.iconKey,
      accentColor: tpl.accentColor,
      subCategories: tpl.subCategories,
      attributeSchema: tpl.attributeSchema,
      variantColumns: tpl.variantColumns,
      sortOrder: tpl.sortOrder,
      isActive: true,
      updatedByEmail: actor.email,
      updatedAt: new Date(),
    }

    if (match) {
      await db
        .update(gameCodexCategories)
        .set(values)
        .where(eq(gameCodexCategories.id, match.id))
      updated++
    } else {
      await db
        .insert(gameCodexCategories)
        .values({ ...values, createdByEmail: actor.email })
      created++
    }
  }

  await writeCodexAudit({
    actor,
    action: 'apply_codex_template',
    entityType: 'codex_category',
    entityId: input.gameId,
    afterData: { packId: input.packId, created, updated, skipped },
  })

  return { ok: true, packName: pack.name, created, updated, skipped }
}

export async function upsertCodexEntry(actor: AdminActor, rawInput: unknown) {
  const input = upsertCodexEntrySchema.parse(rawInput)
  assertCodexPermission(actor, input.gameId)
  const db = getDb()

  let existingVerified = false
  if (input.id) {
    const [existingRow] = await db
      .select({ isVerified: gameCodexEntries.isVerified })
      .from(gameCodexEntries)
      .where(eq(gameCodexEntries.id, input.id))
      .limit(1)
    existingVerified = Boolean(existingRow?.isVerified)
  }

  if (
    requiresApprovalQueue(actor) ||
    (existingVerified && !hasPermission(actor, 'lock_verified'))
  ) {
    return queueCodexReview({
      actor,
      entityType: 'codex_entry',
      entityId: input.id ?? null,
      action: input.id ? 'update' : 'create',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: input.sourceUrl ?? null,
    })
  }

  const cleanSlug =
    slugify(input.slug || input.name) || `entry-${Date.now()}`

  const values = {
    gameId: input.gameId,
    categoryId: input.categoryId,
    slug: cleanSlug,
    name: input.name,
    subCategory: input.subCategory || null,
    rarityOrTier: input.rarityOrTier || null,
    patchVersion: input.patchVersion || null,
    summary: input.summary || null,
    descriptionMarkdown: input.descriptionMarkdown || null,
    imageUrl: input.imageUrl ?? null,
    galleryUrls: input.galleryUrls,
    tags: input.tags,
    attributes: input.attributes,
    requirements: input.requirements as CodexRequirementItem[],
    variants: input.variants as CodexVariantRow[],
    extraSpecs: input.extraSpecs as unknown as CodexExtraSpec[],
    sourceUrl: input.sourceUrl ?? null,
    sortOrder: input.sortOrder,
    isActive: input.isActive,
    updatedByEmail: actor.email,
    updatedAt: new Date(),
  }

  let saved
  if (input.id) {
    const [updated] = await db
      .update(gameCodexEntries)
      .set(values)
      .where(eq(gameCodexEntries.id, input.id))
      .returning()
    saved = updated
  } else {
    const [inserted] = await db
      .insert(gameCodexEntries)
      .values({ ...values, createdByEmail: actor.email })
      .onConflictDoUpdate({
        target: [
          gameCodexEntries.gameId,
          gameCodexEntries.categoryId,
          gameCodexEntries.slug,
        ],
        set: values,
      })
      .returning()
    saved = inserted
  }

  await writeCodexAudit({
    actor,
    action: input.id ? 'update_codex_entry' : 'create_codex_entry',
    entityType: 'codex_entry',
    entityId: saved?.id,
    afterData: {
      gameId: values.gameId,
      categoryId: values.categoryId,
      name: values.name,
      subCategory: values.subCategory,
    },
  })
  return saved
}

export async function deleteCodexEntry(actor: AdminActor, id: string) {
  if (!hasPermission(actor, 'hard_delete')) {
    throw new Error('Permission denied: hard_delete required')
  }
  const db = getDb()
  const [existing] = await db
    .select()
    .from(gameCodexEntries)
    .where(eq(gameCodexEntries.id, id))
    .limit(1)
  if (!existing) throw new Error('Codex entry not found')
  assertCodexPermission(actor, existing.gameId)

  const [deleted] = await db
    .delete(gameCodexEntries)
    .where(eq(gameCodexEntries.id, id))
    .returning()

  await writeCodexAudit({
    actor,
    action: 'delete_codex_entry',
    entityType: 'codex_entry',
    entityId: id,
    beforeData: deleted as unknown as Record<string, unknown>,
  })
  return deleted
}

export async function bulkImportCodexEntries(actor: AdminActor, rawInput: unknown) {
  const input = bulkImportCodexEntriesSchema.parse(rawInput)
  assertCodexPermission(actor, input.gameId)

  const db = getDb()
  const existing = await db
    .select({
      slug: gameCodexEntries.slug,
      name: gameCodexEntries.name,
    })
    .from(gameCodexEntries)
    .where(
      and(
        eq(gameCodexEntries.gameId, input.gameId),
        eq(gameCodexEntries.categoryId, input.categoryId)
      )
    )

  const existingSlugs = new Set(existing.map((e) => e.slug.toLowerCase()))
  let created = 0
  let skipped = 0
  let queued = 0
  const errors: string[] = []

  for (const row of input.rows) {
    const cleanSlug = slugify(row.name)
    if (!cleanSlug) {
      errors.push(`Invalid entry name "${row.name}"`)
      continue
    }
    if (input.skipDuplicates && existingSlugs.has(cleanSlug)) {
      skipped++
      continue
    }

    try {
      const res = await upsertCodexEntry(actor, {
        gameId: input.gameId,
        categoryId: input.categoryId,
        slug: cleanSlug,
        name: row.name,
        subCategory: row.subCategory ?? null,
        rarityOrTier: row.rarityOrTier ?? null,
        patchVersion: row.patchVersion ?? null,
        summary: row.summary ?? null,
        tags: row.tags,
        attributes: row.attributes,
        requirements: row.requirements,
        variants: [],
        extraSpecs: [],
        sourceUrl: row.sourceUrl ?? input.sourceUrl ?? null,
        sortOrder: 0,
        isActive: true,
      })
      if (res && 'queued' in res && res.queued) {
        queued++
      } else {
        created++
        existingSlugs.add(cleanSlug)
      }
    } catch (err) {
      errors.push(
        `${row.name}: ${err instanceof Error ? err.message : 'failed'}`
      )
    }
  }

  return { ok: true, created, skipped, queued, errors }
}

export async function getPublicCodexByGame(
  gameSlug: string,
  categorySlug?: string
) {
  if (!isDatabaseConfigured()) {
    return { game: null, categories: [], entries: [] }
  }
  const db = getDb()
  const [game] = await db
    .select()
    .from(games)
    .where(and(eq(games.slug, gameSlug), eq(games.isActive, true)))
    .limit(1)

  if (!game) return { game: null, categories: [], entries: [] }

  const [cats, entries] = await Promise.all([
    db
      .select()
      .from(gameCodexCategories)
      .where(
        and(
          eq(gameCodexCategories.gameId, game.id),
          eq(gameCodexCategories.isActive, true)
        )
      )
      .orderBy(asc(gameCodexCategories.sortOrder), asc(gameCodexCategories.name)),
    db
      .select()
      .from(gameCodexEntries)
      .where(
        and(
          eq(gameCodexEntries.gameId, game.id),
          eq(gameCodexEntries.isActive, true),
          isNull(gameCodexEntries.archivedAt)
        )
      )
      .orderBy(asc(gameCodexEntries.sortOrder), asc(gameCodexEntries.name)),
  ])

  const filteredCategory = categorySlug
    ? cats.find((c) => c.slug === categorySlug)
    : undefined

  return {
    game: {
      id: game.id,
      slug: game.slug,
      name: game.name,
      shortName: game.shortName,
      accentColor: game.accentColor,
      logoUrl: game.logoUrl,
    },
    categories: cats.map((c) => ({
      ...c,
      entryCount: entries.filter((e) => e.categoryId === c.id).length,
    })),
    entries: filteredCategory
      ? entries.filter((e) => e.categoryId === filteredCategory.id)
      : entries,
  }
}
