var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/api/vercel.ts
import { handle } from "hono/vercel";

// src/api/server.ts
import fs from "node:fs";
import path from "node:path";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { serve } from "@hono/node-server";

// src/db/client.ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// src/db/schema/index.ts
var schema_exports = {};
__export(schema_exports, {
  adminUsers: () => adminUsers,
  articles: () => articles,
  auditLogs: () => auditLogs,
  games: () => games,
  homeSections: () => homeSections,
  liveStreams: () => liveStreams,
  matchResultsBr: () => matchResultsBr,
  matches: () => matches,
  mediaAssets: () => mediaAssets,
  navigationItems: () => navigationItems,
  orgAliases: () => orgAliases,
  orgCreators: () => orgCreators,
  orgs: () => orgs,
  pages: () => pages,
  pickemContests: () => pickemContests,
  pickemPicks: () => pickemPicks,
  playerMatchStats: () => playerMatchStats,
  playerTournamentStats: () => playerTournamentStats,
  players: () => players,
  rankingEntries: () => rankingEntries,
  rankingsSnapshots: () => rankingsSnapshots,
  reviewQueue: () => reviewQueue,
  rosterTenures: () => rosterTenures,
  siteSettings: () => siteSettings,
  teams: () => teams,
  tournamentParticipants: () => tournamentParticipants,
  tournamentStages: () => tournamentStages,
  tournamentTiers: () => tournamentTiers,
  tournaments: () => tournaments,
  transfers: () => transfers
});

// src/db/schema/cms.ts
import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  jsonb,
  timestamp
} from "drizzle-orm/pg-core";
var siteSettings = pgTable("site_settings", {
  id: text("id").primaryKey().default("default"),
  siteName: text("site_name").notNull().default("EsportsTalks"),
  tagline: text("tagline").notNull().default("INDIA'S ESPORTS FUTURE DESERVES A HOME."),
  announcementText: text("announcement_text").default(
    "BGIS & BMPS Live Standings, ET Power Rankings & Rostermania \u2014 Updated Minutes After Every Match"
  ),
  announcementUrl: text("announcement_url").default("/bgmi/tournaments"),
  announcementActive: boolean("announcement_active").notNull().default(true),
  logoUrl: text("logo_url").default("/esportstalks-mark.jpg"),
  heroHeadline: text("hero_headline").notNull().default("INDIA ESPORTS COMMAND CENTER"),
  heroSubheadline: text("hero_subheadline").notNull().default(
    "Real-time points tables, official circuit & power rankings, rostermania transfers, and breaking coverage."
  ),
  heroBannerUrl: text("hero_banner_url"),
  defaultRegion: text("default_region").notNull().default("IN"),
  primaryColor: text("primary_color").notNull().default("#7C3AED"),
  socials: jsonb("socials").$type().notNull().default([]),
  footerColumns: jsonb("footer_columns").$type().notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});
var tournamentTiers = pgTable("tournament_tiers", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  shortLabel: text("short_label").notNull(),
  description: text("description"),
  badgeColor: text("badge_color").notNull().default("#A855F7"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true)
});
var navigationItems = pgTable("navigation_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  label: text("label").notNull(),
  href: text("href").notNull(),
  location: text("location").notNull().default("header"),
  badgeText: text("badge_text"),
  sortOrder: integer("sort_order").notNull().default(0),
  isVisible: boolean("is_visible").notNull().default(true),
  openInNewTab: boolean("open_in_new_tab").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});
var homeSections = pgTable("home_sections", {
  id: uuid("id").defaultRandom().primaryKey(),
  sectionKey: text("section_key").notNull().unique(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  sortOrder: integer("sort_order").notNull().default(0),
  isEnabled: boolean("is_enabled").notNull().default(true),
  config: jsonb("config").$type().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});
var pages = pgTable("pages", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  metaDescription: text("meta_description"),
  coverImageUrl: text("cover_image_url"),
  bodyMarkdown: text("body_markdown").notNull().default(""),
  isPublished: boolean("is_published").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});
var mediaAssets = pgTable("media_assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  filename: text("filename").notNull(),
  url: text("url").notNull(),
  key: text("key").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull().default(0),
  folder: text("folder").notNull().default("general"),
  altText: text("alt_text"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

// src/db/schema/esports.ts
import {
  pgTable as pgTable2,
  uuid as uuid2,
  text as text2,
  boolean as boolean2,
  integer as integer2,
  jsonb as jsonb2,
  timestamp as timestamp2
} from "drizzle-orm/pg-core";
var games = pgTable2("games", {
  id: uuid2("id").defaultRandom().primaryKey(),
  slug: text2("slug").notNull().unique(),
  name: text2("name").notNull(),
  shortName: text2("short_name").notNull(),
  description: text2("description"),
  engineType: text2("engine_type").notNull().default("battle_royale"),
  // battle_royale | series_bracket
  regionFocus: text2("region_focus").notNull().default("IN"),
  // IN | GLOBAL | BOTH
  accentColor: text2("accent_color").notNull().default("#8B5CF6"),
  logoUrl: text2("logo_url"),
  bannerUrl: text2("banner_url"),
  rolesSchema: jsonb2("roles_schema").$type().notNull().default(["IGL", "Assaulter", "Entry Fragger", "Support", "Sniper"]),
  mapPool: jsonb2("map_pool").$type().notNull().default([]),
  defaultScoringRules: jsonb2("default_scoring_rules").$type().notNull().default({
    elimPoints: 1,
    placementPoints: {
      "1": 10,
      "2": 6,
      "3": 5,
      "4": 4,
      "5": 3,
      "6": 2,
      "7": 1,
      "8": 1
    }
  }),
  sortOrder: integer2("sort_order").notNull().default(0),
  isActive: boolean2("is_active").notNull().default(true),
  createdAt: timestamp2("created_at", { withTimezone: true }).notNull().defaultNow()
});
var orgs = pgTable2("orgs", {
  id: uuid2("id").defaultRandom().primaryKey(),
  slug: text2("slug").notNull().unique(),
  name: text2("name").notNull(),
  shortCode: text2("short_code").notNull(),
  region: text2("region").notNull().default("IN"),
  country: text2("country").notNull().default("India"),
  foundedYear: integer2("founded_year"),
  logoUrl: text2("logo_url"),
  bannerUrl: text2("banner_url"),
  bio: text2("bio"),
  websiteUrl: text2("website_url"),
  socials: jsonb2("socials").$type().notNull().default({}),
  status: text2("status").notNull().default("active"),
  // active | inactive | disbanded
  archivedAt: timestamp2("archived_at", { withTimezone: true }),
  createdAt: timestamp2("created_at", { withTimezone: true }).notNull().defaultNow()
});
var orgAliases = pgTable2("org_aliases", {
  id: uuid2("id").defaultRandom().primaryKey(),
  orgId: uuid2("org_id").notNull().references(() => orgs.id, { onDelete: "cascade" }),
  aliasName: text2("alias_name").notNull(),
  usedFrom: text2("used_from"),
  usedTo: text2("used_to"),
  sourceUrl: text2("source_url"),
  createdAt: timestamp2("created_at", { withTimezone: true }).notNull().defaultNow()
});
var teams = pgTable2("teams", {
  id: uuid2("id").defaultRandom().primaryKey(),
  orgId: uuid2("org_id").references(() => orgs.id, { onDelete: "set null" }),
  gameId: uuid2("game_id").notNull().references(() => games.id, { onDelete: "cascade" }),
  slug: text2("slug").notNull(),
  name: text2("name").notNull(),
  tag: text2("tag").notNull(),
  region: text2("region").notNull().default("IN"),
  logoUrl: text2("logo_url"),
  status: text2("status").notNull().default("active"),
  // active | inactive | disbanded
  powerRating: integer2("power_rating").notNull().default(1e3),
  totalEarningsInr: integer2("total_earnings_inr").notNull().default(0),
  totalEarningsUsd: integer2("total_earnings_usd").notNull().default(0),
  bio: text2("bio"),
  socials: jsonb2("socials").$type().notNull().default({}),
  archivedAt: timestamp2("archived_at", { withTimezone: true }),
  createdAt: timestamp2("created_at", { withTimezone: true }).notNull().defaultNow()
});
var players = pgTable2("players", {
  id: uuid2("id").defaultRandom().primaryKey(),
  gameId: uuid2("game_id").notNull().references(() => games.id, { onDelete: "cascade" }),
  currentOrgId: uuid2("current_org_id").references(() => orgs.id, {
    onDelete: "set null"
  }),
  currentTeamId: uuid2("current_team_id").references(() => teams.id, {
    onDelete: "set null"
  }),
  slug: text2("slug").notNull(),
  ign: text2("ign").notNull(),
  realName: text2("real_name"),
  nationality: text2("nationality").notNull().default("India"),
  dateOfBirth: text2("date_of_birth"),
  role: text2("role").notNull().default("Assaulter"),
  status: text2("status").notNull().default("active"),
  // active | benched | loaned | free_agent | retired
  photoUrl: text2("photo_url"),
  bio: text2("bio"),
  gearConfig: jsonb2("gear_config").$type().notNull().default({}),
  socials: jsonb2("socials").$type().notNull().default({}),
  // Hybrid career finishes tracking + mandatory source justification
  statsMode: text2("stats_mode").notNull().default("hybrid"),
  // hybrid | tracked_only | manual_override
  baselineElims: integer2("baseline_elims").notNull().default(0),
  baselineMatches: integer2("baseline_matches").notNull().default(0),
  baselineCutoffDate: text2("baseline_cutoff_date"),
  statsSourceNote: text2("stats_source_note"),
  statsSourceUrls: jsonb2("stats_source_urls").$type().notNull().default([]),
  // Cached computed totals (baseline + tracked tournaments/matches)
  totalElims: integer2("total_elims").notNull().default(0),
  matchesPlayed: integer2("matches_played").notNull().default(0),
  archivedAt: timestamp2("archived_at", { withTimezone: true }),
  createdAt: timestamp2("created_at", { withTimezone: true }).notNull().defaultNow()
});
var rosterTenures = pgTable2("roster_tenures", {
  id: uuid2("id").defaultRandom().primaryKey(),
  playerId: uuid2("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  orgId: uuid2("org_id").references(() => orgs.id, { onDelete: "set null" }),
  teamId: uuid2("team_id").references(() => teams.id, { onDelete: "set null" }),
  orgNameSnapshot: text2("org_name_snapshot").notNull().default(""),
  role: text2("role").notNull().default("Player"),
  tenureType: text2("tenure_type").notNull().default("permanent"),
  // permanent | loan | stand_in | trial
  joinedAt: timestamp2("joined_at", { withTimezone: true }).notNull().defaultNow(),
  leftAt: timestamp2("left_at", { withTimezone: true }),
  isCurrent: boolean2("is_current").notNull().default(true),
  sourceUrl: text2("source_url"),
  notes: text2("notes")
});
var transfers = pgTable2("transfers", {
  id: uuid2("id").defaultRandom().primaryKey(),
  gameId: uuid2("game_id").notNull().references(() => games.id, { onDelete: "cascade" }),
  playerId: uuid2("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  fromOrgId: uuid2("from_org_id").references(() => orgs.id, {
    onDelete: "set null"
  }),
  fromTeamId: uuid2("from_team_id").references(() => teams.id, {
    onDelete: "set null"
  }),
  toOrgId: uuid2("to_org_id").references(() => orgs.id, {
    onDelete: "set null"
  }),
  toTeamId: uuid2("to_team_id").references(() => teams.id, {
    onDelete: "set null"
  }),
  transferType: text2("transfer_type").notNull().default("signed"),
  // signed | released | benched | loan | retired
  credibility: text2("credibility").notNull().default("official"),
  // official | confirmed | rumor
  summary: text2("summary").notNull(),
  sourceUrl: text2("source_url"),
  announcedAt: timestamp2("announced_at", { withTimezone: true }).notNull().defaultNow()
});
var orgCreators = pgTable2("org_creators", {
  id: uuid2("id").defaultRandom().primaryKey(),
  orgId: uuid2("org_id").references(() => orgs.id, { onDelete: "set null" }),
  primaryGameId: uuid2("primary_game_id").references(() => games.id, {
    onDelete: "set null"
  }),
  slug: text2("slug").notNull(),
  name: text2("name").notNull(),
  realName: text2("real_name"),
  category: text2("category").notNull().default("Content Creator"),
  // Content Creator | Streamer | YouTuber | Coach / Analyst | Caster
  nationality: text2("nationality").notNull().default("India"),
  photoUrl: text2("photo_url"),
  bio: text2("bio"),
  socials: jsonb2("socials").$type().notNull().default({}),
  status: text2("status").notNull().default("active"),
  // active | former | hiatus
  joinedAt: timestamp2("joined_at", { withTimezone: true }),
  leftAt: timestamp2("left_at", { withTimezone: true }),
  sourceUrl: text2("source_url"),
  archivedAt: timestamp2("archived_at", { withTimezone: true }),
  createdAt: timestamp2("created_at", { withTimezone: true }).notNull().defaultNow()
});

// src/db/schema/tournaments.ts
import {
  pgTable as pgTable3,
  uuid as uuid3,
  text as text3,
  integer as integer3,
  jsonb as jsonb3,
  timestamp as timestamp3,
  boolean as boolean3
} from "drizzle-orm/pg-core";
var tournaments = pgTable3("tournaments", {
  id: uuid3("id").defaultRandom().primaryKey(),
  gameId: uuid3("game_id").notNull().references(() => games.id, { onDelete: "cascade" }),
  slug: text3("slug").notNull(),
  seriesSlug: text3("series_slug"),
  // e.g. bmps -> links 2024, 2025, 2026 editions
  editionYear: integer3("edition_year"),
  name: text3("name").notNull(),
  shortName: text3("short_name").notNull(),
  tier: text3("tier").notNull().default("A-Tier"),
  status: text3("status").notNull().default("upcoming"),
  // live | upcoming | completed
  region: text3("region").notNull().default("IN"),
  organizer: text3("organizer"),
  venue: text3("venue").default("Online"),
  isLan: boolean3("is_lan").notNull().default(false),
  isOfficialCircuit: boolean3("is_official_circuit").notNull().default(false),
  prizePoolInr: integer3("prize_pool_inr").notNull().default(0),
  prizePoolUsd: integer3("prize_pool_usd").notNull().default(0),
  logoUrl: text3("logo_url"),
  bannerUrl: text3("banner_url"),
  formatSummary: text3("format_summary"),
  sourceUrl: text3("source_url"),
  verifiedLocked: boolean3("verified_locked").notNull().default(false),
  scoringRules: jsonb3("scoring_rules").$type().notNull().default({
    elimPoints: 1,
    placementPoints: {
      "1": 10,
      "2": 6,
      "3": 5,
      "4": 4,
      "5": 3,
      "6": 2,
      "7": 1,
      "8": 1
    }
  }),
  startsAt: timestamp3("starts_at", { withTimezone: true }),
  endsAt: timestamp3("ends_at", { withTimezone: true }),
  isFeatured: boolean3("is_featured").notNull().default(false),
  archivedAt: timestamp3("archived_at", { withTimezone: true }),
  createdAt: timestamp3("created_at", { withTimezone: true }).notNull().defaultNow()
});
var tournamentStages = pgTable3("tournament_stages", {
  id: uuid3("id").defaultRandom().primaryKey(),
  tournamentId: uuid3("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  name: text3("name").notNull(),
  stageType: text3("stage_type").notNull().default("lobby_points"),
  qualifyCount: integer3("qualify_count"),
  sortOrder: integer3("sort_order").notNull().default(0),
  isActive: boolean3("is_active").notNull().default(true)
});
var tournamentParticipants = pgTable3("tournament_participants", {
  id: uuid3("id").defaultRandom().primaryKey(),
  tournamentId: uuid3("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  teamId: uuid3("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
  orgId: uuid3("org_id").references(() => orgs.id, { onDelete: "set null" }),
  seedType: text3("seed_type").notNull().default("qualified"),
  // invited | qualified
  finalPlacement: integer3("final_placement"),
  prizeWonInr: integer3("prize_won_inr").notNull().default(0),
  prizeWonUsd: integer3("prize_won_usd").notNull().default(0),
  circuitPointsEarned: integer3("circuit_points_earned").notNull().default(0),
  sourceUrl: text3("source_url"),
  createdAt: timestamp3("created_at", { withTimezone: true }).notNull().defaultNow()
});
var matches = pgTable3("matches", {
  id: uuid3("id").defaultRandom().primaryKey(),
  tournamentId: uuid3("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  stageId: uuid3("stage_id").references(() => tournamentStages.id, {
    onDelete: "set null"
  }),
  groupName: text3("group_name"),
  matchNumber: integer3("match_number").notNull().default(1),
  title: text3("title").notNull(),
  mapName: text3("map_name"),
  status: text3("status").notNull().default("scheduled"),
  scheduledAt: timestamp3("scheduled_at", { withTimezone: true }),
  streamUrl: text3("stream_url"),
  teamAId: uuid3("team_a_id").references(() => teams.id, { onDelete: "set null" }),
  teamBId: uuid3("team_b_id").references(() => teams.id, { onDelete: "set null" }),
  teamAScore: integer3("team_a_score").notNull().default(0),
  teamBScore: integer3("team_b_score").notNull().default(0),
  seriesDetails: jsonb3("series_details").$type().notNull().default({}),
  createdAt: timestamp3("created_at", { withTimezone: true }).notNull().defaultNow()
});
var matchResultsBr = pgTable3("match_results_br", {
  id: uuid3("id").defaultRandom().primaryKey(),
  matchId: uuid3("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  teamId: uuid3("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
  placement: integer3("placement").notNull(),
  placementPoints: integer3("placement_points").notNull().default(0),
  elims: integer3("elims").notNull().default(0),
  totalPoints: integer3("total_points").notNull().default(0),
  isWwcd: boolean3("is_wwcd").notNull().default(false)
});
var playerMatchStats = pgTable3("player_match_stats", {
  id: uuid3("id").defaultRandom().primaryKey(),
  matchId: uuid3("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  playerId: uuid3("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  teamId: uuid3("team_id").references(() => teams.id, { onDelete: "set null" }),
  elims: integer3("elims").notNull().default(0),
  assists: integer3("assists").notNull().default(0),
  damage: integer3("damage").notNull().default(0),
  isMvp: boolean3("is_mvp").notNull().default(false)
});
var playerTournamentStats = pgTable3("player_tournament_stats", {
  id: uuid3("id").defaultRandom().primaryKey(),
  playerId: uuid3("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  tournamentId: uuid3("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  teamId: uuid3("team_id").references(() => teams.id, { onDelete: "set null" }),
  orgId: uuid3("org_id").references(() => orgs.id, { onDelete: "set null" }),
  matchesPlayed: integer3("matches_played").notNull().default(0),
  elims: integer3("elims").notNull().default(0),
  assists: integer3("assists").notNull().default(0),
  damage: integer3("damage").notNull().default(0),
  mvps: integer3("mvps").notNull().default(0),
  teamPlacement: integer3("team_placement"),
  prizeShareInr: integer3("prize_share_inr").notNull().default(0),
  sourceUrl: text3("source_url"),
  notes: text3("notes"),
  createdAt: timestamp3("created_at", { withTimezone: true }).notNull().defaultNow()
});

// src/db/schema/editorial.ts
import {
  pgTable as pgTable4,
  uuid as uuid4,
  text as text4,
  integer as integer4,
  boolean as boolean4,
  jsonb as jsonb4,
  timestamp as timestamp4
} from "drizzle-orm/pg-core";
var articles = pgTable4("articles", {
  id: uuid4("id").defaultRandom().primaryKey(),
  slug: text4("slug").notNull().unique(),
  title: text4("title").notNull(),
  excerpt: text4("excerpt").notNull(),
  contentMarkdown: text4("content_markdown").notNull(),
  coverImageUrl: text4("cover_image_url"),
  category: text4("category").notNull().default("News"),
  tags: jsonb4("tags").$type().notNull().default([]),
  gameId: uuid4("game_id").references(() => games.id, { onDelete: "set null" }),
  tournamentId: uuid4("tournament_id").references(() => tournaments.id, {
    onDelete: "set null"
  }),
  authorName: text4("author_name").notNull().default("EsportsTalks Desk"),
  isEditorsPick: boolean4("is_editors_pick").notNull().default(false),
  status: text4("status").notNull().default("published"),
  // draft | pending_review | scheduled | published
  publishedAt: timestamp4("published_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp4("updated_at", { withTimezone: true }).notNull().defaultNow()
});
var rankingsSnapshots = pgTable4("rankings_snapshots", {
  id: uuid4("id").defaultRandom().primaryKey(),
  gameId: uuid4("game_id").notNull().references(() => games.id, { onDelete: "cascade" }),
  boardType: text4("board_type").notNull().default("teams"),
  circuitName: text4("circuit_name").notNull().default("ET Power Index"),
  snapshotLabel: text4("snapshot_label").notNull(),
  nextDecayAt: timestamp4("next_decay_at", { withTimezone: true }),
  decayPercent: integer4("decay_percent").default(75),
  isLatest: boolean4("is_latest").notNull().default(true),
  publishedAt: timestamp4("published_at", { withTimezone: true }).notNull().defaultNow()
});
var rankingEntries = pgTable4("ranking_entries", {
  id: uuid4("id").defaultRandom().primaryKey(),
  snapshotId: uuid4("snapshot_id").notNull().references(() => rankingsSnapshots.id, { onDelete: "cascade" }),
  teamId: uuid4("team_id").references(() => teams.id, { onDelete: "cascade" }),
  playerId: uuid4("player_id").references(() => players.id, {
    onDelete: "cascade"
  }),
  rank: integer4("rank").notNull(),
  previousRank: integer4("previous_rank"),
  points: integer4("points").notNull().default(0),
  eventsCount: integer4("events_count").notNull().default(0)
});
var pickemContests = pgTable4("pickem_contests", {
  id: uuid4("id").defaultRandom().primaryKey(),
  tournamentId: uuid4("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  title: text4("title").notNull(),
  description: text4("description"),
  status: text4("status").notNull().default("open"),
  locksAt: timestamp4("locks_at", { withTimezone: true }).notNull(),
  createdAt: timestamp4("created_at", { withTimezone: true }).notNull().defaultNow()
});
var pickemPicks = pgTable4("pickem_picks", {
  id: uuid4("id").defaultRandom().primaryKey(),
  contestId: uuid4("contest_id").notNull().references(() => pickemContests.id, { onDelete: "cascade" }),
  userId: text4("user_id").notNull(),
  userDisplayName: text4("user_display_name").notNull(),
  predictedWinnerTeamId: uuid4("predicted_winner_team_id").references(
    () => teams.id,
    { onDelete: "set null" }
  ),
  predictedMvpPlayerId: uuid4("predicted_mvp_player_id").references(
    () => players.id,
    { onDelete: "set null" }
  ),
  score: integer4("score").notNull().default(0),
  createdAt: timestamp4("created_at", { withTimezone: true }).notNull().defaultNow()
});
var liveStreams = pgTable4("live_streams", {
  id: uuid4("id").defaultRandom().primaryKey(),
  tournamentId: uuid4("tournament_id").references(() => tournaments.id, {
    onDelete: "cascade"
  }),
  title: text4("title").notNull(),
  platform: text4("platform").notNull().default("youtube"),
  channelName: text4("channel_name").notNull(),
  embedUrl: text4("embed_url").notNull(),
  streamUrl: text4("stream_url").notNull(),
  isOfficial: boolean4("is_official").notNull().default(true),
  isLive: boolean4("is_live").notNull().default(true),
  currentViewers: integer4("current_viewers").notNull().default(0),
  peakViewers: integer4("peak_viewers").notNull().default(0),
  updatedAt: timestamp4("updated_at", { withTimezone: true }).notNull().defaultNow()
});
var adminUsers = pgTable4("admin_users", {
  id: uuid4("id").defaultRandom().primaryKey(),
  authUserId: text4("auth_user_id"),
  email: text4("email").notNull().unique(),
  displayName: text4("display_name").notNull(),
  passwordHash: text4("password_hash"),
  role: text4("role").notNull().default("game_editor"),
  // super_admin | managing_editor | stats_lead | game_editor | writer
  assignedGameIds: jsonb4("assigned_game_ids").$type().notNull().default([]),
  allGamesAccess: boolean4("all_games_access").notNull().default(false),
  customPermissions: jsonb4("custom_permissions").$type().notNull().default([]),
  revokedPermissions: jsonb4("revoked_permissions").$type().notNull().default([]),
  canPublishDirectly: boolean4("can_publish_directly").notNull().default(true),
  isActive: boolean4("is_active").notNull().default(true),
  lastLoginAt: timestamp4("last_login_at", { withTimezone: true }),
  createdAt: timestamp4("created_at", { withTimezone: true }).notNull().defaultNow()
});
var reviewQueue = pgTable4("review_queue", {
  id: uuid4("id").defaultRandom().primaryKey(),
  submittedById: uuid4("submitted_by_id").references(() => adminUsers.id, {
    onDelete: "set null"
  }),
  submittedByEmail: text4("submitted_by_email").notNull(),
  entityType: text4("entity_type").notNull(),
  entityId: text4("entity_id"),
  action: text4("action").notNull().default("create"),
  payload: jsonb4("payload").$type().notNull().default({}),
  sourceUrl: text4("source_url"),
  status: text4("status").notNull().default("pending"),
  // pending | approved | rejected
  reviewedByEmail: text4("reviewed_by_email"),
  reviewNote: text4("review_note"),
  createdAt: timestamp4("created_at", { withTimezone: true }).notNull().defaultNow(),
  reviewedAt: timestamp4("reviewed_at", { withTimezone: true })
});
var auditLogs = pgTable4("audit_logs", {
  id: uuid4("id").defaultRandom().primaryKey(),
  actorId: uuid4("actor_id").references(() => adminUsers.id, {
    onDelete: "set null"
  }),
  actorEmail: text4("actor_email").notNull(),
  action: text4("action").notNull(),
  entityType: text4("entity_type").notNull(),
  entityId: text4("entity_id"),
  beforeData: jsonb4("before_data").$type(),
  afterData: jsonb4("after_data").$type(),
  details: jsonb4("details").$type().notNull().default({}),
  createdAt: timestamp4("created_at", { withTimezone: true }).notNull().defaultNow()
});

// src/db/client.ts
var globalForDb = globalThis;
function isDatabaseConfigured() {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(
    url && !url.includes("your-project.supabase.co") && !url.includes("[YOUR-DATABASE-PASSWORD]")
  );
}
function getDb() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!globalForDb.__etPgPool) {
    const cleanUrl = url.replace(/[?&]sslmode=require/, "");
    const isSupabase = cleanUrl.includes("supabase.co") || cleanUrl.includes("supabase.com");
    globalForDb.__etPgPool = new Pool({
      connectionString: cleanUrl,
      max: 5,
      idleTimeoutMillis: 2e4,
      connectionTimeoutMillis: 1e4,
      ssl: isSupabase ? { rejectUnauthorized: false } : void 0
    });
  }
  return drizzle(globalForDb.__etPgPool, { schema: schema_exports });
}

// src/storage/r2.ts
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client
} from "@aws-sdk/client-s3";
function isR2Configured() {
  return Boolean(
    process.env.R2_ACCOUNT_ID?.trim() && process.env.R2_ACCESS_KEY_ID?.trim() && process.env.R2_SECRET_ACCESS_KEY?.trim() && process.env.R2_BUCKET_NAME?.trim() && process.env.R2_PUBLIC_URL?.trim()
  );
}

// src/services/store.ts
import { eq, asc, desc } from "drizzle-orm";

// src/services/demo-data.ts
var DEMO_SITE_SETTINGS = {
  id: "default",
  siteName: "EsportsTalks",
  tagline: "INDIA'S ESPORTS FUTURE DESERVES A HOME.",
  announcementText: "EsportsTalks v2.0 \u2014 Live BGMI Standings, ET Power Rankings & Rostermania Feed",
  announcementUrl: "/bgmi/tournaments",
  announcementActive: true,
  logoUrl: "/esportstalks-mark.jpg",
  heroHeadline: "INDIA'S ESPORTS COMMAND CENTER",
  heroSubheadline: "Live points tables, official circuit & power rankings, rostermania transfers, player gear configs, and breaking news \u2014 managed live from our newsroom.",
  heroBannerUrl: null,
  defaultRegion: "IN",
  primaryColor: "#7C3AED",
  socials: [
    {
      label: "Discord",
      href: "https://discord.gg/Z8Amfxe7f4",
      platform: "discord"
    },
    {
      label: "X Community",
      href: "https://x.com/i/communities/1647207932642353152",
      platform: "x"
    },
    {
      label: "Instagram",
      href: "https://www.instagram.com/wetalkkesports",
      platform: "instagram"
    },
    {
      label: "Partnerships",
      href: "mailto:esportstalk36@gmail.com",
      platform: "email"
    }
  ],
  footerColumns: [
    {
      title: "Games",
      links: [
        { label: "BGMI", href: "/bgmi" },
        { label: "Valorant", href: "/valorant" },
        { label: "COD Mobile", href: "/codm" },
        { label: "Free Fire MAX", href: "/free-fire" }
      ]
    },
    {
      title: "Platform",
      links: [
        { label: "News", href: "/news" },
        { label: "Live Center", href: "/live" },
        { label: "Pick'em", href: "/pickem" },
        { label: "Power Rankings", href: "/bgmi/rankings" }
      ]
    },
    {
      title: "EsportsTalks",
      links: [
        { label: "About Us", href: "/p/about" },
        { label: "Contact", href: "/p/contact" },
        { label: "Privacy Policy", href: "/p/privacy-policy" }
      ]
    }
  ]
};
var DEMO_NAV_ITEMS = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    label: "Tournaments",
    href: "/bgmi/tournaments",
    location: "header",
    badgeText: null,
    sortOrder: 1,
    isVisible: true,
    openInNewTab: false
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    label: "News",
    href: "/news",
    location: "header",
    badgeText: null,
    sortOrder: 2,
    isVisible: true,
    openInNewTab: false
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    label: "Rankings",
    href: "/bgmi/rankings",
    location: "header",
    badgeText: null,
    sortOrder: 3,
    isVisible: true,
    openInNewTab: false
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    label: "Rostermania",
    href: "/bgmi/transfers",
    location: "header",
    badgeText: "HOT",
    sortOrder: 4,
    isVisible: true,
    openInNewTab: false
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    label: "Live",
    href: "/live",
    location: "header",
    badgeText: "LIVE",
    sortOrder: 5,
    isVisible: true,
    openInNewTab: false
  },
  {
    id: "11111111-1111-4111-8111-111111111106",
    label: "Pick'em",
    href: "/pickem",
    location: "header",
    badgeText: null,
    sortOrder: 6,
    isVisible: true,
    openInNewTab: false
  }
];
var DEMO_GAMES = [
  {
    id: "44444444-4444-4444-8444-444444444401",
    slug: "bgmi",
    name: "Battlegrounds Mobile India",
    shortName: "BGMI",
    engineType: "battle_royale",
    regionFocus: "IN",
    accentColor: "#A855F7",
    sortOrder: 1,
    isActive: true
  },
  {
    id: "44444444-4444-4444-8444-444444444402",
    slug: "valorant",
    name: "Valorant",
    shortName: "Valorant",
    engineType: "series_bracket",
    regionFocus: "BOTH",
    accentColor: "#F43F5E",
    sortOrder: 2,
    isActive: true
  },
  {
    id: "44444444-4444-4444-8444-444444444403",
    slug: "codm",
    name: "Call of Duty Mobile",
    shortName: "CODM",
    engineType: "series_bracket",
    regionFocus: "BOTH",
    accentColor: "#F59E0B",
    sortOrder: 3,
    isActive: true
  },
  {
    id: "44444444-4444-4444-8444-444444444404",
    slug: "free-fire",
    name: "Free Fire MAX",
    shortName: "Free Fire",
    engineType: "battle_royale",
    regionFocus: "BOTH",
    accentColor: "#FB923C",
    sortOrder: 4,
    isActive: true
  },
  {
    id: "44444444-4444-4444-8444-444444444405",
    slug: "pubgm",
    name: "PUBG Mobile",
    shortName: "PUBGM",
    engineType: "battle_royale",
    regionFocus: "GLOBAL",
    accentColor: "#38BDF8",
    sortOrder: 5,
    isActive: true
  }
];
var DEMO_TEAMS = [
  {
    id: "55555555-5555-4555-8555-555555555501",
    gameId: "44444444-4444-4444-8444-444444444401",
    gameSlug: "bgmi",
    slug: "team-soul",
    name: "Team SouL",
    tag: "SOUL",
    region: "IN",
    logoUrl: null,
    status: "active",
    powerRating: 2250,
    totalEarningsInr: 185e5,
    bio: "One of India\u2019s most decorated BGMI rosters with multiple LAN and Krafton circuit podium finishes."
  },
  {
    id: "55555555-5555-4555-8555-555555555502",
    gameId: "44444444-4444-4444-8444-444444444401",
    gameSlug: "bgmi",
    slug: "godlike-esports",
    name: "GodLike Esports",
    tag: "GODL",
    region: "IN",
    logoUrl: null,
    status: "active",
    powerRating: 1980,
    totalEarningsInr: 162e5,
    bio: "Flagship Indian mobile esports powerhouse known for aggressive mid-game rotations."
  },
  {
    id: "55555555-5555-4555-8555-555555555503",
    gameId: "44444444-4444-4444-8444-444444444401",
    gameSlug: "bgmi",
    slug: "revenant-xspark",
    name: "Revenant XSpark",
    tag: "RNTX",
    region: "IN",
    logoUrl: null,
    status: "active",
    powerRating: 1890,
    totalEarningsInr: 141e5,
    bio: "Multi-title Indian esports force dominating BGMI and Pok\xE9mon UNITE."
  },
  {
    id: "55555555-5555-4555-8555-555555555504",
    gameId: "44444444-4444-4444-8444-444444444401",
    gameSlug: "bgmi",
    slug: "nebula-esports",
    name: "Nebula Esports",
    tag: "NBL",
    region: "IN",
    logoUrl: null,
    status: "active",
    powerRating: 1740,
    totalEarningsInr: 68e5,
    bio: "Rising BGMI contender consistently topping tier-1 qualifier lobbies."
  },
  {
    id: "55555555-5555-4555-8555-555555555505",
    gameId: "44444444-4444-4444-8444-444444444401",
    gameSlug: "bgmi",
    slug: "k9-esports",
    name: "K9 Esports",
    tag: "K9",
    region: "IN",
    logoUrl: null,
    status: "active",
    powerRating: 1680,
    totalEarningsInr: 52e5,
    bio: "High-fragging Indian squad led by sharp zone-control fundamentals."
  },
  {
    id: "55555555-5555-4555-8555-555555555506",
    gameId: "44444444-4444-4444-8444-444444444402",
    gameSlug: "valorant",
    slug: "global-esports",
    name: "Global Esports",
    tag: "GE",
    region: "IN",
    logoUrl: null,
    status: "active",
    powerRating: 1850,
    totalEarningsInr: 12e6,
    bio: "India\u2019s VCT Pacific franchise representative."
  }
];
var DEMO_PLAYERS = [
  {
    id: "66666666-6666-4666-8666-666666666601",
    gameId: "44444444-4444-4444-8444-444444444401",
    gameSlug: "bgmi",
    currentTeamId: "55555555-5555-4555-8555-555555555502",
    teamName: "GodLike Esports",
    teamTag: "GODL",
    slug: "jonathan",
    ign: "JONATHAN",
    realName: "Jonathan Amaral",
    nationality: "India",
    role: "Assaulter",
    status: "active",
    photoUrl: null,
    totalElims: 1420,
    matchesPlayed: 640,
    gearConfig: {
      device: "iPhone 16 Pro Max",
      controlLayout: "2-Finger + Full Gyro",
      gyroSensitivity: "300% Red Dot / 300% TPP",
      sensitivityCode: "ET-SENS-DEMO-7401"
    }
  },
  {
    id: "66666666-6666-4666-8666-666666666602",
    gameId: "44444444-4444-4444-8444-444444444401",
    gameSlug: "bgmi",
    currentTeamId: "55555555-5555-4555-8555-555555555501",
    teamName: "Team SouL",
    teamTag: "SOUL",
    slug: "spower",
    ign: "Spower",
    realName: "Rudra Bansal",
    nationality: "India",
    role: "Entry Fragger",
    status: "active",
    photoUrl: null,
    totalElims: 1185,
    matchesPlayed: 510,
    gearConfig: {
      device: "iPhone 16 Pro",
      controlLayout: "4-Finger Claw + Always On Gyro",
      gyroSensitivity: "360% ADS Gyro"
    }
  },
  {
    id: "66666666-6666-4666-8666-666666666603",
    gameId: "44444444-4444-4444-8444-444444444401",
    gameSlug: "bgmi",
    currentTeamId: "55555555-5555-4555-8555-555555555504",
    teamName: "Nebula Esports",
    teamTag: "NBL",
    slug: "scarryjod",
    ign: "ScarryJod",
    realName: "Aarav Sharma",
    nationality: "India",
    role: "Assaulter",
    status: "active",
    photoUrl: null,
    totalElims: 690,
    matchesPlayed: 312,
    gearConfig: {
      device: "iPhone 15 Pro Max",
      controlLayout: "4-Finger Claw + Gyro"
    }
  },
  {
    id: "66666666-6666-4666-8666-666666666604",
    gameId: "44444444-4444-4444-8444-444444444402",
    gameSlug: "valorant",
    currentTeamId: "55555555-5555-4555-8555-555555555506",
    teamName: "Global Esports",
    teamTag: "GE",
    slug: "lightningfast",
    ign: "Lightningfast",
    realName: "Abhirup Choudhury",
    nationality: "India",
    role: "Flex / Controller",
    status: "active",
    photoUrl: null,
    totalElims: 1840,
    matchesPlayed: 118,
    gearConfig: {
      mouse: "Logitech G Pro X Superlight 2",
      dpi: "800 DPI \xB7 0.34 Sens",
      crosshairCode: "0;P;c;5;h;0;f;0;0l;4;0o;2;0a;1;0f;0;1b;0",
      resolution: "1920x1080 (240Hz)"
    }
  }
];
var DEMO_TRANSFERS = [
  {
    id: "77777777-7777-4777-8777-777777777701",
    gameSlug: "bgmi",
    playerIgn: "ScarryJod",
    playerSlug: "scarryjod",
    fromTeamName: "Elite Nova Esports",
    toTeamName: "Nebula Esports",
    transferType: "signed",
    credibility: "official",
    summary: "Nebula Esports lock in ScarryJod ahead of the Pro Series Finals.",
    announcedAt: "2026-12-05T14:30:00.000Z"
  },
  {
    id: "77777777-7777-4777-8777-777777777702",
    gameSlug: "bgmi",
    playerIgn: "Spower",
    playerSlug: "spower",
    fromTeamName: "Carnival Gaming",
    toTeamName: "Team SouL",
    transferType: "signed",
    credibility: "confirmed",
    summary: "Team SouL reinforce firepower for the upcoming Krafton LAN cycle.",
    announcedAt: "2026-12-01T11:00:00.000Z"
  }
];
var DEMO_TOURNAMENTS = [
  {
    id: "88888888-8888-4888-8888-888888888801",
    gameId: "44444444-4444-4444-8444-444444444401",
    gameSlug: "bgmi",
    slug: "bmps-2026-india-finals",
    name: "Battlegrounds Mobile India Pro Series 2026",
    shortName: "BMPS 2026",
    tier: "S-Tier",
    status: "live",
    region: "IN",
    organizer: "KRAFTON India Esports",
    venue: "New Delhi LAN Arena",
    prizePoolInr: 2e7,
    prizePoolUsd: 235e3,
    formatSummary: "16 Qualified Squads \xB7 18 Grand Finals Matches (Erangel, Miramar, Sanhok)",
    startsAt: "2026-12-04T10:30:00.000Z",
    endsAt: "2026-12-14T16:30:00.000Z",
    isFeatured: true,
    standings: [
      {
        rank: 1,
        teamId: "55555555-5555-4555-8555-555555555501",
        teamName: "Team SouL",
        teamTag: "SOUL",
        matchesPlayed: 12,
        wwcd: 3,
        placementPoints: 62,
        elimPoints: 96,
        totalPoints: 158
      },
      {
        rank: 2,
        teamId: "55555555-5555-4555-8555-555555555504",
        teamName: "Nebula Esports",
        teamTag: "NBL",
        matchesPlayed: 12,
        wwcd: 2,
        placementPoints: 54,
        elimPoints: 88,
        totalPoints: 142
      },
      {
        rank: 3,
        teamId: "55555555-5555-4555-8555-555555555502",
        teamName: "GodLike Esports",
        teamTag: "GODL",
        matchesPlayed: 12,
        wwcd: 2,
        placementPoints: 49,
        elimPoints: 85,
        totalPoints: 134
      },
      {
        rank: 4,
        teamId: "55555555-5555-4555-8555-555555555503",
        teamName: "Revenant XSpark",
        teamTag: "RNTX",
        matchesPlayed: 12,
        wwcd: 1,
        placementPoints: 46,
        elimPoints: 77,
        totalPoints: 123
      },
      {
        rank: 5,
        teamId: "55555555-5555-4555-8555-555555555505",
        teamName: "K9 Esports",
        teamTag: "K9",
        matchesPlayed: 12,
        wwcd: 1,
        placementPoints: 38,
        elimPoints: 80,
        totalPoints: 118
      }
    ]
  },
  {
    id: "88888888-8888-4888-8888-888888888802",
    gameId: "44444444-4444-4444-8444-444444444402",
    gameSlug: "valorant",
    slug: "vcl-south-asia-2027-kickoff",
    name: "VALORANT Challengers South Asia Kickoff",
    shortName: "VCL SA Kickoff",
    tier: "A-Tier",
    status: "upcoming",
    region: "IN",
    organizer: "NODWIN Gaming & Riot Games",
    venue: "Mumbai LAN Studio",
    prizePoolInr: 45e5,
    prizePoolUsd: 53e3,
    formatSummary: "8 Teams \xB7 Double Elimination Bo3, Grand Final Bo5",
    startsAt: "2027-01-15T11:30:00.000Z",
    endsAt: "2027-01-28T16:30:00.000Z",
    isFeatured: false,
    standings: []
  }
];
var DEMO_ARTICLES = [
  {
    id: "99999999-9999-4999-8999-999999999901",
    slug: "bmps-2026-day-2-recap-soul-nebula-lead",
    title: "BMPS 2026 Finals Day 2: Team SouL Surge Past Nebula After Double WWCD",
    excerpt: "Back-to-back Erangel and Miramar chicken dinners propel Team SouL to 158 total points heading into Championship Sunday.",
    contentMarkdown: "## Championship Momentum\n\nTeam SouL put on a clinical zone-closing clinic on Day 2 of the **BMPS 2026 Grand Finals**, stacking 96 finish points alongside three total WWCDs.\n\n### Top Performers\n- **Team SouL**: 158 pts (3 WWCD)\n- **Nebula Esports**: 142 pts (2 WWCD)\n- **GodLike Esports**: 134 pts (2 WWCD)\n\nStay tuned to our **Live Points Table** for instant match-by-match updates on Championship Sunday.",
    coverImageUrl: null,
    category: "Tournament Recap",
    tags: ["BGMI", "BMPS 2026", "Team SouL"],
    gameSlug: "bgmi",
    authorName: "EsportsTalks Editorial",
    isEditorsPick: true,
    status: "published",
    publishedAt: "2026-12-07T15:30:00.000Z"
  },
  {
    id: "99999999-9999-4999-8999-999999999902",
    slug: "indian-esports-2027-roadmap-bgmi-valorant-codm",
    title: "Indian Esports 2027 Roadmap: Bigger LANs, Open Qualifiers & Global Slots",
    excerpt: "From Krafton India circuit expansions to VCL South Asia and CODM Snapdragon qualifiers, here is every confirmed tier-1 pathway.",
    contentMarkdown: "## 2027 Competitive Calendar\n\nIndian esports is entering its highest-stakes year yet across mobile and PC titles.\n\nWith direct international qualification slots tied to domestic LAN finals, consistency across official circuit events matters more than ever.",
    coverImageUrl: null,
    category: "Analysis",
    tags: ["India", "BGMI", "Valorant", "CODM"],
    gameSlug: "valorant",
    authorName: "Pranav \xB7 EsportsTalks",
    isEditorsPick: true,
    status: "published",
    publishedAt: "2026-12-06T12:00:00.000Z"
  },
  {
    id: "99999999-9999-4999-8999-999999999903",
    slug: "rostermania-guide-how-kie-point-transfers-work",
    title: "Rostermania Explained: How Player Signings Impact Official Circuit Points",
    excerpt: "Breaking down roster lock deadlines, point retention rules, and which Indian BGMI squads stand to gain the most.",
    contentMarkdown: "## Understanding Transfer Locks\n\nBefore major circuit cutoffs, organizations acquiring core players can retain accrued ranking points \u2014 making mid-season Rostermania decisive for direct invites.",
    coverImageUrl: null,
    category: "Rostermania",
    tags: ["Transfers", "KIE Rankings", "BGMI"],
    gameSlug: "bgmi",
    authorName: "EsportsTalks Desk",
    isEditorsPick: false,
    status: "published",
    publishedAt: "2026-12-05T09:00:00.000Z"
  }
];
var DEMO_RANKINGS = [
  {
    rank: 1,
    previousRank: 2,
    teamId: "55555555-5555-4555-8555-555555555501",
    teamSlug: "team-soul",
    teamName: "Team SouL",
    teamTag: "SOUL",
    points: 2250,
    eventsCount: 8
  },
  {
    rank: 2,
    previousRank: 1,
    teamId: "55555555-5555-4555-8555-555555555502",
    teamSlug: "godlike-esports",
    teamName: "GodLike Esports",
    teamTag: "GODL",
    points: 1980,
    eventsCount: 8
  },
  {
    rank: 3,
    previousRank: 4,
    teamId: "55555555-5555-4555-8555-555555555503",
    teamSlug: "revenant-xspark",
    teamName: "Revenant XSpark",
    teamTag: "RNTX",
    points: 1890,
    eventsCount: 7
  },
  {
    rank: 4,
    previousRank: 7,
    teamId: "55555555-5555-4555-8555-555555555504",
    teamSlug: "nebula-esports",
    teamName: "Nebula Esports",
    teamTag: "NBL",
    points: 1740,
    eventsCount: 6
  },
  {
    rank: 5,
    previousRank: 5,
    teamId: "55555555-5555-4555-8555-555555555505",
    teamName: "K9 Esports",
    teamSlug: "k9-esports",
    teamTag: "K9",
    points: 1680,
    eventsCount: 6
  }
];
var DEMO_LIVE_STREAMS = [
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01",
    title: "BMPS 2026 Grand Finals \u2014 Day 3 Official Broadcast",
    tournamentName: "BMPS 2026",
    platform: "youtube",
    channelName: "KRAFTON India Esports",
    streamUrl: "https://www.youtube.com/@kraftonindiaesports",
    isOfficial: true,
    isLive: true,
    currentViewers: 142800,
    peakViewers: 218400
  }
];

// src/services/points.ts
var DEFAULT_BR_SCORING_RULES = {
  elimPoints: 1,
  placementPoints: {
    "1": 10,
    "2": 6,
    "3": 5,
    "4": 4,
    "5": 3,
    "6": 2,
    "7": 1,
    "8": 1
  }
};
function scoreBrEntry(placement, elims, rules = DEFAULT_BR_SCORING_RULES) {
  const placePts = rules.placementPoints[String(placement)] ?? 0;
  const elimPts = Math.max(0, elims) * rules.elimPoints;
  return {
    placementPoints: placePts,
    elimPoints: elimPts,
    totalPoints: placePts + elimPts,
    isWwcd: placement === 1
  };
}
function computeBrStandings(entries, rules = DEFAULT_BR_SCORING_RULES) {
  const map = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    const scored = scoreBrEntry(entry.placement, entry.elims, rules);
    const existing = map.get(entry.teamId);
    if (!existing) {
      map.set(entry.teamId, {
        teamId: entry.teamId,
        teamName: entry.teamName,
        teamTag: entry.teamTag,
        teamLogoUrl: entry.teamLogoUrl ?? null,
        matchesPlayed: 1,
        wwcd: scored.isWwcd ? 1 : 0,
        placementPoints: scored.placementPoints,
        elimPoints: scored.elimPoints,
        totalPoints: scored.totalPoints
      });
    } else {
      existing.matchesPlayed += 1;
      existing.wwcd += scored.isWwcd ? 1 : 0;
      existing.placementPoints += scored.placementPoints;
      existing.elimPoints += scored.elimPoints;
      existing.totalPoints += scored.totalPoints;
    }
  }
  const sorted = Array.from(map.values()).sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.wwcd !== a.wwcd) return b.wwcd - a.wwcd;
    if (b.placementPoints !== a.placementPoints)
      return b.placementPoints - a.placementPoints;
    return b.elimPoints - a.elimPoints;
  });
  return sorted.map((row, index) => ({
    ...row,
    rank: index + 1
  }));
}

// src/services/store.ts
async function getPublicShellData() {
  if (!isDatabaseConfigured()) {
    return {
      settings: DEMO_SITE_SETTINGS,
      navItems: DEMO_NAV_ITEMS,
      games: DEMO_GAMES,
      storageMode: "demo"
    };
  }
  const db = getDb();
  const [settingsRows, navRows, gameRows] = await Promise.all([
    db.select().from(siteSettings).where(eq(siteSettings.id, "default")).limit(1),
    db.select().from(navigationItems).where(eq(navigationItems.isVisible, true)).orderBy(asc(navigationItems.sortOrder)),
    db.select().from(games).where(eq(games.isActive, true)).orderBy(asc(games.sortOrder))
  ]);
  const s = settingsRows[0];
  return {
    settings: s ? {
      id: s.id,
      siteName: s.siteName,
      tagline: s.tagline,
      announcementText: s.announcementText,
      announcementUrl: s.announcementUrl,
      announcementActive: s.announcementActive,
      logoUrl: s.logoUrl,
      heroHeadline: s.heroHeadline,
      heroSubheadline: s.heroSubheadline,
      heroBannerUrl: s.heroBannerUrl,
      defaultRegion: s.defaultRegion,
      primaryColor: s.primaryColor,
      socials: s.socials,
      footerColumns: s.footerColumns
    } : DEMO_SITE_SETTINGS,
    navItems: navRows.length > 0 ? navRows.map((n) => ({
      id: n.id,
      label: n.label,
      href: n.href,
      location: n.location === "footer" ? "footer" : "header",
      badgeText: n.badgeText,
      sortOrder: n.sortOrder,
      isVisible: n.isVisible,
      openInNewTab: n.openInNewTab
    })) : DEMO_NAV_ITEMS,
    games: gameRows.length > 0 ? gameRows.map((g) => ({
      id: g.id,
      slug: g.slug,
      name: g.name,
      shortName: g.shortName,
      engineType: g.engineType === "series_bracket" ? "series_bracket" : "battle_royale",
      regionFocus: g.regionFocus === "GLOBAL" || g.regionFocus === "BOTH" ? g.regionFocus : "IN",
      accentColor: g.accentColor,
      sortOrder: g.sortOrder,
      isActive: g.isActive
    })) : DEMO_GAMES,
    storageMode: "postgres"
  };
}
async function getPublishedArticles(gameSlug) {
  if (!isDatabaseConfigured()) {
    return gameSlug ? DEMO_ARTICLES.filter((a) => a.gameSlug === gameSlug) : DEMO_ARTICLES;
  }
  const db = getDb();
  const [articleRows, gameRows] = await Promise.all([
    db.select().from(articles).where(eq(articles.status, "published")).orderBy(desc(articles.publishedAt)),
    db.select().from(games)
  ]);
  if (articleRows.length === 0) {
    return gameSlug ? DEMO_ARTICLES.filter((a) => a.gameSlug === gameSlug) : DEMO_ARTICLES;
  }
  const gameMap = new Map(gameRows.map((g) => [g.id, g.slug]));
  const mapped = articleRows.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    contentMarkdown: a.contentMarkdown,
    coverImageUrl: a.coverImageUrl,
    category: a.category,
    tags: a.tags,
    gameSlug: a.gameId ? gameMap.get(a.gameId) ?? null : null,
    authorName: a.authorName,
    isEditorsPick: a.isEditorsPick,
    status: a.status,
    publishedAt: a.publishedAt.toISOString()
  }));
  return gameSlug ? mapped.filter((a) => a.gameSlug === gameSlug) : mapped;
}
async function getTournamentsList(gameSlug) {
  if (!isDatabaseConfigured()) {
    return gameSlug ? DEMO_TOURNAMENTS.filter((t) => t.gameSlug === gameSlug) : DEMO_TOURNAMENTS;
  }
  const db = getDb();
  const [tRows, gRows, teamRows, matchRows, brRows] = await Promise.all([
    db.select().from(tournaments).orderBy(desc(tournaments.startsAt)),
    db.select().from(games),
    db.select().from(teams),
    db.select().from(matches),
    db.select().from(matchResultsBr)
  ]);
  if (tRows.length === 0) {
    return gameSlug ? DEMO_TOURNAMENTS.filter((t) => t.gameSlug === gameSlug) : DEMO_TOURNAMENTS;
  }
  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]));
  const teamMap = new Map(teamRows.map((t) => [t.id, t]));
  const matchToTournament = new Map(
    matchRows.map((m) => [m.id, m.tournamentId])
  );
  const mapped = tRows.map((t) => {
    const entries = brRows.filter((r) => matchToTournament.get(r.matchId) === t.id).map((r) => {
      const team = teamMap.get(r.teamId);
      return {
        teamId: r.teamId,
        teamName: team?.name ?? "Unknown Team",
        teamTag: team?.tag ?? "TBD",
        teamLogoUrl: team?.logoUrl ?? null,
        placement: r.placement,
        elims: r.elims
      };
    });
    return {
      id: t.id,
      gameId: t.gameId,
      gameSlug: gameMap.get(t.gameId) ?? "bgmi",
      slug: t.slug,
      name: t.name,
      shortName: t.shortName,
      tier: t.tier,
      status: t.status === "live" || t.status === "completed" ? t.status : "upcoming",
      region: t.region,
      organizer: t.organizer ?? "EsportsTalks",
      venue: t.venue ?? "Online",
      prizePoolInr: t.prizePoolInr,
      prizePoolUsd: t.prizePoolUsd,
      formatSummary: t.formatSummary ?? "",
      startsAt: t.startsAt?.toISOString() ?? (/* @__PURE__ */ new Date()).toISOString(),
      endsAt: t.endsAt?.toISOString() ?? (/* @__PURE__ */ new Date()).toISOString(),
      isFeatured: t.isFeatured,
      standings: computeBrStandings(entries, t.scoringRules)
    };
  });
  return gameSlug ? mapped.filter((t) => t.gameSlug === gameSlug) : mapped;
}
async function getTeamsList(gameSlug) {
  if (!isDatabaseConfigured()) {
    return gameSlug ? DEMO_TEAMS.filter((t) => t.gameSlug === gameSlug) : DEMO_TEAMS;
  }
  const db = getDb();
  const [tRows, gRows] = await Promise.all([
    db.select().from(teams).orderBy(desc(teams.powerRating)),
    db.select().from(games)
  ]);
  if (tRows.length === 0) {
    return gameSlug ? DEMO_TEAMS.filter((t) => t.gameSlug === gameSlug) : DEMO_TEAMS;
  }
  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]));
  const mapped = tRows.map((t) => ({
    id: t.id,
    gameId: t.gameId,
    gameSlug: gameMap.get(t.gameId) ?? "bgmi",
    slug: t.slug,
    name: t.name,
    tag: t.tag,
    region: t.region,
    logoUrl: t.logoUrl,
    status: t.status,
    powerRating: t.powerRating,
    totalEarningsInr: t.totalEarningsInr,
    bio: t.bio
  }));
  return gameSlug ? mapped.filter((t) => t.gameSlug === gameSlug) : mapped;
}
async function getPlayersList(gameSlug) {
  if (!isDatabaseConfigured()) {
    return gameSlug ? DEMO_PLAYERS.filter((p) => p.gameSlug === gameSlug) : DEMO_PLAYERS;
  }
  const db = getDb();
  const [pRows, gRows, tRows] = await Promise.all([
    db.select().from(players).orderBy(desc(players.totalElims)),
    db.select().from(games),
    db.select().from(teams)
  ]);
  if (pRows.length === 0) {
    return gameSlug ? DEMO_PLAYERS.filter((p) => p.gameSlug === gameSlug) : DEMO_PLAYERS;
  }
  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]));
  const teamMap = new Map(tRows.map((t) => [t.id, t]));
  const mapped = pRows.map((p) => {
    const team = p.currentTeamId ? teamMap.get(p.currentTeamId) : void 0;
    return {
      id: p.id,
      gameId: p.gameId,
      gameSlug: gameMap.get(p.gameId) ?? "bgmi",
      currentTeamId: p.currentTeamId,
      teamName: team?.name ?? null,
      teamTag: team?.tag ?? null,
      slug: p.slug,
      ign: p.ign,
      realName: p.realName,
      nationality: p.nationality,
      role: p.role,
      status: p.status,
      photoUrl: p.photoUrl,
      totalElims: p.totalElims,
      matchesPlayed: p.matchesPlayed,
      gearConfig: p.gearConfig
    };
  });
  return gameSlug ? mapped.filter((p) => p.gameSlug === gameSlug) : mapped;
}
async function getTransfersList(gameSlug) {
  if (!isDatabaseConfigured()) {
    return gameSlug ? DEMO_TRANSFERS.filter((t) => t.gameSlug === gameSlug) : DEMO_TRANSFERS;
  }
  const db = getDb();
  const [trRows, gRows, pRows, tRows] = await Promise.all([
    db.select().from(transfers).orderBy(desc(transfers.announcedAt)),
    db.select().from(games),
    db.select().from(players),
    db.select().from(teams)
  ]);
  if (trRows.length === 0) {
    return gameSlug ? DEMO_TRANSFERS.filter((t) => t.gameSlug === gameSlug) : DEMO_TRANSFERS;
  }
  const gameMap = new Map(gRows.map((g) => [g.id, g.slug]));
  const playerMap = new Map(pRows.map((p) => [p.id, p]));
  const teamMap = new Map(tRows.map((t) => [t.id, t.name]));
  const mapped = trRows.map((tr) => {
    const pl = playerMap.get(tr.playerId);
    return {
      id: tr.id,
      gameSlug: gameMap.get(tr.gameId) ?? "bgmi",
      playerIgn: pl?.ign ?? "Player",
      playerSlug: pl?.slug ?? "player",
      fromTeamName: tr.fromTeamId ? teamMap.get(tr.fromTeamId) ?? null : null,
      toTeamName: tr.toTeamId ? teamMap.get(tr.toTeamId) ?? null : null,
      transferType: tr.transferType,
      credibility: tr.credibility,
      summary: tr.summary,
      announcedAt: tr.announcedAt.toISOString()
    };
  });
  return gameSlug ? mapped.filter((t) => t.gameSlug === gameSlug) : mapped;
}
async function getTeamRankings(gameSlug = "bgmi") {
  if (!isDatabaseConfigured()) {
    const filteredTeams = await getTeamsList(gameSlug);
    if (gameSlug === "bgmi") return DEMO_RANKINGS;
    return filteredTeams.map((t, idx) => ({
      rank: idx + 1,
      previousRank: idx + 1,
      teamId: t.id,
      teamSlug: t.slug,
      teamName: t.name,
      teamTag: t.tag,
      points: t.powerRating,
      eventsCount: 3
    }));
  }
  const db = getDb();
  const [gameRows, snapRows, entryRows, teamRows] = await Promise.all([
    db.select().from(games).where(eq(games.slug, gameSlug)).limit(1),
    db.select().from(rankingsSnapshots).where(eq(rankingsSnapshots.isLatest, true)),
    db.select().from(rankingEntries).orderBy(asc(rankingEntries.rank)),
    db.select().from(teams)
  ]);
  const game = gameRows[0];
  if (!game) return DEMO_RANKINGS;
  const snap = snapRows.find((s) => s.gameId === game.id && s.boardType === "teams");
  if (!snap) {
    const gTeams = await getTeamsList(gameSlug);
    return gTeams.map((t, idx) => ({
      rank: idx + 1,
      previousRank: idx + 1,
      teamId: t.id,
      teamSlug: t.slug,
      teamName: t.name,
      teamTag: t.tag,
      points: t.powerRating,
      eventsCount: 4
    }));
  }
  const teamMap = new Map(teamRows.map((t) => [t.id, t]));
  return entryRows.filter((e) => e.snapshotId === snap.id && e.teamId).map((e) => {
    const t = teamMap.get(e.teamId);
    return {
      rank: e.rank,
      previousRank: e.previousRank,
      teamId: e.teamId,
      teamSlug: t?.slug ?? "",
      teamName: t?.name ?? "Team",
      teamTag: t?.tag ?? "TBD",
      points: e.points,
      eventsCount: e.eventsCount
    };
  });
}
async function getLiveStreamsList() {
  if (!isDatabaseConfigured()) return DEMO_LIVE_STREAMS;
  const db = getDb();
  const [rows, tRows] = await Promise.all([
    db.select().from(liveStreams).orderBy(desc(liveStreams.currentViewers)),
    db.select().from(tournaments)
  ]);
  if (rows.length === 0) return DEMO_LIVE_STREAMS;
  const tMap = new Map(tRows.map((t) => [t.id, t.shortName]));
  return rows.map((s) => ({
    id: s.id,
    title: s.title,
    tournamentName: s.tournamentId ? tMap.get(s.tournamentId) ?? "Event" : "Event",
    platform: s.platform,
    channelName: s.channelName,
    streamUrl: s.streamUrl,
    isOfficial: s.isOfficial,
    isLive: s.isLive,
    currentViewers: s.currentViewers,
    peakViewers: s.peakViewers
  }));
}

// src/api/server.ts
var rootEnv = path.resolve(process.cwd(), "../.env");
if (fs.existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv);
}
var app = new Hono();
app.use("*", cors());
app.get("/", (c) => {
  return c.json({
    ok: true,
    service: "esportstalks-backend",
    endpoints: [
      "/health",
      "/api/v1/shell",
      "/api/v1/articles",
      "/api/v1/tournaments",
      "/api/v1/teams",
      "/api/v1/players",
      "/api/v1/rankings",
      "/api/v1/transfers",
      "/api/v1/live"
    ]
  });
});
app.get("/health", (c) => {
  return c.json({
    ok: true,
    service: "esportstalks-backend",
    database: isDatabaseConfigured() ? "postgres" : "demo",
    mediaStorage: isR2Configured() ? "cloudflare-r2" : "unconfigured",
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
app.get("/api/v1/shell", async (c) => c.json(await getPublicShellData()));
app.get("/api/v1/articles", async (c) => {
  const game = c.req.query("game");
  return c.json(await getPublishedArticles(game));
});
app.get("/api/v1/tournaments", async (c) => {
  const game = c.req.query("game");
  return c.json(await getTournamentsList(game));
});
app.get("/api/v1/teams", async (c) => {
  const game = c.req.query("game");
  return c.json(await getTeamsList(game));
});
app.get("/api/v1/players", async (c) => {
  const game = c.req.query("game");
  return c.json(await getPlayersList(game));
});
app.get("/api/v1/rankings", async (c) => {
  const game = c.req.query("game") ?? "bgmi";
  return c.json(await getTeamRankings(game));
});
app.get("/api/v1/transfers", async (c) => {
  const game = c.req.query("game");
  return c.json(await getTransfersList(game));
});
app.get("/api/v1/live", async (c) => c.json(await getLiveStreamsList()));
var port = Number(process.env.BACKEND_PORT ?? 4e3);
if (!process.env.VERCEL && (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("server.ts"))) {
  console.log(`EsportsTalks Backend API listening on http://localhost:${port}`);
  serve({ fetch: app.fetch, port });
}
var server_default = app;

// src/api/vercel.ts
var GET = handle(server_default);
var POST = handle(server_default);
var PUT = handle(server_default);
var PATCH = handle(server_default);
var DELETE = handle(server_default);
var OPTIONS = handle(server_default);
export {
  DELETE,
  GET,
  OPTIONS,
  PATCH,
  POST,
  PUT
};
