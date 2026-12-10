import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  jsonb,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { games, type GalleryImageItem } from './esports'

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
export const gameCodexCategories = pgTable(
  'game_codex_categories',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    gameId: uuid('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    singularName: text('singular_name').notNull().default('Item'),
    description: text('description'),
    iconKey: text('icon_key').notNull().default('box'),
    accentColor: text('accent_color').notNull().default('#8B5CF6'),
    subCategories: jsonb('sub_categories')
      .$type<string[]>()
      .notNull()
      .default([]),
    attributeSchema: jsonb('attribute_schema')
      .$type<CodexFieldDef[]>()
      .notNull()
      .default([]),
    variantColumns: jsonb('variant_columns')
      .$type<string[]>()
      .notNull()
      .default([]),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdByEmail: text('created_by_email'),
    updatedByEmail: text('updated_by_email'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('codex_cat_game_slug_idx').on(table.gameId, table.slug),
  ]
)

/**
 * Individual Codex Entries (guns, vehicles, grenades, attachments, agents, heroes, items, maps).
 */
export const gameCodexEntries = pgTable(
  'game_codex_entries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    gameId: uuid('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id')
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
    galleryUrls: jsonb('gallery_urls').$type<GalleryImageItem[]>().notNull().default([]),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    attributes: jsonb('attributes')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    requirements: jsonb('requirements')
      .$type<CodexRequirementItem[]>()
      .notNull()
      .default([]),
    variants: jsonb('variants')
      .$type<CodexVariantRow[]>()
      .notNull()
      .default([]),
    extraSpecs: jsonb('extra_specs')
      .$type<CodexExtraSpec[]>()
      .notNull()
      .default([]),
    sourceUrl: text('source_url'),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    isVerified: boolean('is_verified').notNull().default(false),
    createdByEmail: text('created_by_email'),
    updatedByEmail: text('updated_by_email'),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('codex_entry_game_cat_slug_idx').on(
      table.gameId,
      table.categoryId,
      table.slug
    ),
  ]
)
