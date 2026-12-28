import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { games, type GalleryImageItem } from './esports'
import { defaultNow, defaultUuid, isoTimestamp } from './helpers'

export type CodexFieldType =
  | 'text'
  | 'number'
  | 'select'
  | 'boolean'
  | 'tags'
  | 'textarea'

export interface CodexFieldDef {
  key: string
  label: string
  type: CodexFieldType
  unit?: string
  options?: string[]
  placeholder?: string
  required?: boolean
  showInTable?: boolean
  group?: string
}

export interface CodexRequirementItem {
  relation: string
  item: string
  detail?: string
}

export interface CodexVariantRow {
  label: string
  values: Record<string, string>
}

export interface CodexExtraSpec {
  label: string
  value: string
}

/**
 * Schema-driven Game Codex Categories (e.g., BGMI Weapons, Vehicles, Throwables;
 * Valorant Agents, Weapons; MLBB Heroes, Items; etc.).
 */
export const gameCodexCategories = sqliteTable(
  'game_codex_categories',
  {
    id: text('id').primaryKey().$defaultFn(defaultUuid),
    gameId: text('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    singularName: text('singular_name').notNull().default('Item'),
    description: text('description'),
    iconKey: text('icon_key').notNull().default('box'),
    accentColor: text('accent_color').notNull().default('#8B5CF6'),
    subCategories: text('sub_categories', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default([]),
    attributeSchema: text('attribute_schema', { mode: 'json' })
      .$type<CodexFieldDef[]>()
      .notNull()
      .default([]),
    variantColumns: text('variant_columns', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default([]),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdByEmail: text('created_by_email'),
    updatedByEmail: text('updated_by_email'),
    createdAt: isoTimestamp('created_at')
      .notNull()
      .$defaultFn(defaultNow),
    updatedAt: isoTimestamp('updated_at')
      .notNull()
      .$defaultFn(defaultNow),
  },
  (table) => [
    uniqueIndex('codex_cat_game_slug_idx').on(table.gameId, table.slug),
  ]
)

/**
 * Individual Codex Entries (guns, vehicles, grenades, attachments, agents, heroes, items, maps).
 */
export const gameCodexEntries = sqliteTable(
  'game_codex_entries',
  {
    id: text('id').primaryKey().$defaultFn(defaultUuid),
    gameId: text('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    categoryId: text('category_id')
      .notNull()
      .references(() => gameCodexCategories.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    subCategory: text('sub_category'),
    rarityOrTier: text('rarity_or_tier'),
    patchVersion: text('patch_version'),
    summary: text('summary'),
    descriptionMarkdown: text('description_markdown'),
    imageUrl: text('image_url'),
    galleryUrls: text('gallery_urls', { mode: 'json' }).$type<GalleryImageItem[]>().notNull().default([]),
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    attributes: text('attributes', { mode: 'json' })
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    requirements: text('requirements', { mode: 'json' })
      .$type<CodexRequirementItem[]>()
      .notNull()
      .default([]),
    variants: text('variants', { mode: 'json' })
      .$type<CodexVariantRow[]>()
      .notNull()
      .default([]),
    extraSpecs: text('extra_specs', { mode: 'json' })
      .$type<CodexExtraSpec[]>()
      .notNull()
      .default([]),
    sourceUrl: text('source_url'),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    isVerified: integer('is_verified', { mode: 'boolean' }).notNull().default(false),
    createdByEmail: text('created_by_email'),
    updatedByEmail: text('updated_by_email'),
    archivedAt: isoTimestamp('archived_at'),
    createdAt: isoTimestamp('created_at')
      .notNull()
      .$defaultFn(defaultNow),
    updatedAt: isoTimestamp('updated_at')
      .notNull()
      .$defaultFn(defaultNow),
  },
  (table) => [
    uniqueIndex('codex_entry_game_cat_slug_idx').on(
      table.gameId,
      table.categoryId,
      table.slug
    ),
  ]
)
