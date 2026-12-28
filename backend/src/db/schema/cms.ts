import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  jsonb,
  timestamp,
} from 'drizzle-orm/pg-core'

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
export const siteSettings = pgTable('site_settings', {
  id: text('id').primaryKey().default('default'),
  siteName: text('site_name').notNull().default('EsportsTalks'),
  tagline: text('tagline')
    .notNull()
    .default("INDIA'S ESPORTS FUTURE DESERVES A HOME."),
  announcementText: text('announcement_text').default(
    'BGIS & BMPS Live Standings, ET Power Rankings & Rostermania — Updated Minutes After Every Match'
  ),
  announcementUrl: text('announcement_url').default('/bgmi/tournaments'),
  announcementActive: boolean('announcement_active').notNull().default(true),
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
  socials: jsonb('socials').$type<SocialLinkConfig[]>().notNull().default([]),
  footerColumns: jsonb('footer_columns')
    .$type<FooterColumnConfig[]>()
    .notNull()
    .default([]),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * CMS-managed tournament tiers (S-Tier, A-Tier, Tier-1, Tier-2, Tier-3, etc.)
 * so tier taxonomy is never hardcoded.
 */
export const tournamentTiers = pgTable('tournament_tiers', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortLabel: text('short_label').notNull(),
  description: text('description'),
  badgeColor: text('badge_color').notNull().default('#A855F7'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
})

export const navigationItems = pgTable('navigation_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  label: text('label').notNull(),
  href: text('href').notNull(),
  location: text('location').notNull().default('header'),
  badgeText: text('badge_text'),
  sortOrder: integer('sort_order').notNull().default(0),
  isVisible: boolean('is_visible').notNull().default(true),
  openInNewTab: boolean('open_in_new_tab').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const homeSections = pgTable('home_sections', {
  id: uuid('id').defaultRandom().primaryKey(),
  sectionKey: text('section_key').notNull().unique(),
  title: text('title').notNull(),
  subtitle: text('subtitle'),
  sortOrder: integer('sort_order').notNull().default(0),
  isEnabled: boolean('is_enabled').notNull().default(true),
  config: jsonb('config').$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const pages = pgTable('pages', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  metaDescription: text('meta_description'),
  coverImageUrl: text('cover_image_url'),
  bodyMarkdown: text('body_markdown').notNull().default(''),
  isPublished: boolean('is_published').notNull().default(true),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const mediaAssets = pgTable('media_assets', {
  id: uuid('id').defaultRandom().primaryKey(),
  filename: text('filename').notNull(),
  url: text('url').notNull(),
  key: text('key').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull().default(0),
  folder: text('folder').notNull().default('general'),
  altText: text('alt_text'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * Per-user revocable API keys for Bring-Your-Own-AI integrations (MCP / OpenAPI).
 * Raw secrets are NEVER stored — only the SHA-256 hash and a short display prefix.
 */
export const cmsAiKeys = pgTable('cms_ai_keys', {
  id: uuid('id').defaultRandom().primaryKey(),
  ownerEmail: text('owner_email').notNull(),
  label: text('label').notNull(),
  keyPrefix: text('key_prefix').notNull(),
  keyHash: text('key_hash').notNull().unique(),
  isActive: boolean('is_active').notNull().default(true),
  rateLimitPerMin: integer('rate_limit_per_min'),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  usageCount: integer('usage_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
})
