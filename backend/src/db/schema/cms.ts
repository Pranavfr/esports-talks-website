import {
  sqliteTable,
  text,
  integer,
} from 'drizzle-orm/sqlite-core'
import { defaultNow, defaultUuid, isoTimestamp } from './helpers'

export interface SocialLinkConfig {
  label: string
  href: string
  platform: 'discord' | 'x' | 'instagram' | 'youtube' | 'twitch' | 'email'
}

export interface FooterColumnConfig {
  title: string
  links: { label: string; href: string }[]
}

/**
 * Global site configuration controlled 100% from CMS.
 */
export const siteSettings = sqliteTable('site_settings', {
  id: text('id').primaryKey().default('default'),
  siteName: text('site_name').notNull().default('EsportsTalks'),
  tagline: text('tagline')
    .notNull()
    .default("INDIA'S ESPORTS FUTURE DESERVES A HOME."),
  announcementText: text('announcement_text').default(
    'BGIS & BMPS Live Standings, ET Power Rankings & Rostermania — Updated Minutes After Every Match'
  ),
  announcementUrl: text('announcement_url').default('/bgmi/tournaments'),
  announcementActive: integer('announcement_active', { mode: 'boolean' }).notNull().default(true),
  logoUrl: text('logo_url').default('/esportstalks-mark.jpg'),
  heroHeadline: text('hero_headline')
    .notNull()
    .default('INDIA ESPORTS COMMAND CENTER'),
  heroSubheadline: text('hero_subheadline')
    .notNull()
    .default(
      'Real-time points tables, official circuit & power rankings, rostermania transfers, and breaking coverage.'
    ),
  heroBannerUrl: text('hero_banner_url'),
  defaultRegion: text('default_region').notNull().default('IN'),
  primaryColor: text('primary_color').notNull().default('#7C3AED'),
  socials: text('socials', { mode: 'json' }).$type<SocialLinkConfig[]>().notNull().default([]),
  footerColumns: text('footer_columns', { mode: 'json' })
    .$type<FooterColumnConfig[]>()
    .notNull()
    .default([]),
  updatedAt: isoTimestamp('updated_at')
    .notNull()
    .$defaultFn(defaultNow),
})

/**
 * CMS-managed tournament tiers (S-Tier, A-Tier, Tier-1, Tier-2, Tier-3, etc.)
 * so tier taxonomy is never hardcoded.
 */
export const tournamentTiers = sqliteTable('tournament_tiers', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortLabel: text('short_label').notNull(),
  description: text('description'),
  badgeColor: text('badge_color').notNull().default('#A855F7'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
})

export const navigationItems = sqliteTable('navigation_items', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  label: text('label').notNull(),
  href: text('href').notNull(),
  location: text('location').notNull().default('header'),
  badgeText: text('badge_text'),
  sortOrder: integer('sort_order').notNull().default(0),
  isVisible: integer('is_visible', { mode: 'boolean' }).notNull().default(true),
  openInNewTab: integer('open_in_new_tab', { mode: 'boolean' }).notNull().default(false),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})

export const homeSections = sqliteTable('home_sections', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  sectionKey: text('section_key').notNull().unique(),
  title: text('title').notNull(),
  subtitle: text('subtitle'),
  sortOrder: integer('sort_order').notNull().default(0),
  isEnabled: integer('is_enabled', { mode: 'boolean' }).notNull().default(true),
  config: text('config', { mode: 'json' }).$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: isoTimestamp('updated_at')
    .notNull()
    .$defaultFn(defaultNow),
})

export const pages = sqliteTable('pages', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  metaDescription: text('meta_description'),
  coverImageUrl: text('cover_image_url'),
  bodyMarkdown: text('body_markdown').notNull().default(''),
  isPublished: integer('is_published', { mode: 'boolean' }).notNull().default(true),
  updatedAt: isoTimestamp('updated_at')
    .notNull()
    .$defaultFn(defaultNow),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})

export const mediaAssets = sqliteTable('media_assets', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  filename: text('filename').notNull(),
  url: text('url').notNull(),
  key: text('key').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull().default(0),
  folder: text('folder').notNull().default('general'),
  altText: text('alt_text'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
})

/**
 * Per-user revocable API keys for Bring-Your-Own-AI integrations (MCP / OpenAPI).
 * Raw secrets are NEVER stored — only the SHA-256 hash and a short display prefix.
 */
export const cmsAiKeys = sqliteTable('cms_ai_keys', {
  id: text('id').primaryKey().$defaultFn(defaultUuid),
  ownerEmail: text('owner_email').notNull(),
  label: text('label').notNull(),
  keyPrefix: text('key_prefix').notNull(),
  keyHash: text('key_hash').notNull().unique(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  rateLimitPerMin: integer('rate_limit_per_min'),
  lastUsedAt: isoTimestamp('last_used_at'),
  usageCount: integer('usage_count').notNull().default(0),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
  revokedAt: isoTimestamp('revoked_at'),
})

/**
 * Persistent progress tracker for multi-step AI / MCP batch jobs across turns.
 */
export const aiBatchProgress = sqliteTable('ai_batch_progress', {
  jobKey: text('job_key').primaryKey(),
  entityType: text('entity_type').notNull().default('player'),
  status: text('status').notNull().default('in_progress'),
  cursorOffset: integer('cursor_offset').notNull().default(0),
  processedCount: integer('processed_count').notNull().default(0),
  totalCount: integer('total_count'),
  lastEntityId: text('last_entity_id'),
  notes: text('notes'),
  metadata: text('metadata', { mode: 'json' })
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),
  updatedByEmail: text('updated_by_email'),
  createdAt: isoTimestamp('created_at')
    .notNull()
    .$defaultFn(defaultNow),
  updatedAt: isoTimestamp('updated_at')
    .notNull()
    .$defaultFn(defaultNow),
})
