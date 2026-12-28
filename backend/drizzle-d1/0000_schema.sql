-- Auto-generated Cloudflare D1 (SQLite) schema from Supabase Postgres public schema
-- Generated at 2026-12-28T20:37:35.983Z
-- Tables: 46

CREATE TABLE IF NOT EXISTS "admin_users" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "auth_user_id" TEXT,
  "email" TEXT NOT NULL,
  "display_name" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'game_editor',
  "assigned_game_ids" TEXT NOT NULL DEFAULT '[]',
  "can_publish_directly" INTEGER NOT NULL DEFAULT 1,
  "is_active" INTEGER NOT NULL DEFAULT 1,
  "last_login_at" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "password_hash" TEXT,
  "all_games_access" INTEGER NOT NULL DEFAULT 0,
  "custom_permissions" TEXT NOT NULL DEFAULT '[]',
  "revoked_permissions" TEXT NOT NULL DEFAULT '[]',
  "require_approval" INTEGER NOT NULL DEFAULT 0,
  "avatar_url" TEXT,
  "bio" TEXT,
  "socials" TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "actor_email" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "entity_type" TEXT NOT NULL,
  "entity_id" TEXT,
  "details" TEXT NOT NULL DEFAULT '{}',
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "actor_id" TEXT,
  "before_data" TEXT,
  "after_data" TEXT,
  FOREIGN KEY ("actor_id") REFERENCES "admin_users"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "cms_ai_keys" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "owner_email" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "key_prefix" TEXT NOT NULL,
  "key_hash" TEXT NOT NULL,
  "is_active" INTEGER NOT NULL DEFAULT 1,
  "last_used_at" TEXT,
  "usage_count" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "revoked_at" TEXT,
  "rate_limit_per_min" INTEGER
);

CREATE TABLE IF NOT EXISTS "cms_alert_campaigns" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "sender_email" TEXT NOT NULL,
  "audience_type" TEXT NOT NULL DEFAULT 'all',
  "target_emails" TEXT NOT NULL DEFAULT '[]',
  "target_role" TEXT,
  "category" TEXT NOT NULL DEFAULT 'announcement',
  "severity" TEXT NOT NULL DEFAULT 'info',
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "action_url" TEXT,
  "action_label" TEXT,
  "recipient_count" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "cms_alert_rules" (
  "rule_key" TEXT PRIMARY KEY,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'automation',
  "is_enabled" INTEGER NOT NULL DEFAULT 0,
  "config" TEXT NOT NULL DEFAULT '{}',
  "updated_by_email" TEXT,
  "last_triggered_at" TEXT,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "cms_notifications" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "campaign_id" TEXT,
  "recipient_user_id" TEXT,
  "recipient_email" TEXT NOT NULL,
  "sender_email" TEXT,
  "source_type" TEXT NOT NULL DEFAULT 'admin_alert',
  "rule_key" TEXT,
  "category" TEXT NOT NULL DEFAULT 'announcement',
  "severity" TEXT NOT NULL DEFAULT 'info',
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "action_url" TEXT,
  "action_label" TEXT,
  "metadata" TEXT NOT NULL DEFAULT '{}',
  "is_read" INTEGER NOT NULL DEFAULT 0,
  "read_at" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("campaign_id") REFERENCES "cms_alert_campaigns"("id") ON DELETE CASCADE,
  FOREIGN KEY ("recipient_user_id") REFERENCES "admin_users"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "community_submissions" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "tracking_code" TEXT NOT NULL,
  "entity_type" TEXT NOT NULL,
  "entity_id" TEXT,
  "entity_slug" TEXT,
  "entity_name" TEXT NOT NULL,
  "game_slug" TEXT,
  "action" TEXT NOT NULL DEFAULT 'update',
  "group_key" TEXT NOT NULL,
  "base_snapshot" TEXT NOT NULL DEFAULT '{}',
  "proposed_changes" TEXT NOT NULL DEFAULT '{}',
  "proof_url" TEXT NOT NULL,
  "note" TEXT,
  "submitter_handle" TEXT NOT NULL,
  "submitter_contact" TEXT,
  "submitter_ip_hash" TEXT,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "reviewed_by_email" TEXT,
  "review_note" TEXT,
  "reviewed_at" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "contributor_applications" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "full_name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "discord_handle" TEXT,
  "social_or_portfolio_url" TEXT,
  "country" TEXT NOT NULL DEFAULT 'India',
  "requested_role" TEXT NOT NULL DEFAULT 'contributor',
  "contribution_focus" TEXT NOT NULL DEFAULT '[]',
  "target_game_ids" TEXT NOT NULL DEFAULT '[]',
  "all_games_requested" INTEGER NOT NULL DEFAULT 0,
  "target_orgs_note" TEXT,
  "pitch_summary" TEXT NOT NULL,
  "experience_level" TEXT NOT NULL DEFAULT 'community',
  "weekly_hours" TEXT,
  "sample_proof_links" TEXT NOT NULL DEFAULT '[]',
  "status" TEXT NOT NULL DEFAULT 'pending',
  "reviewed_by_email" TEXT,
  "review_note" TEXT,
  "provisioned_admin_id" TEXT,
  "reviewed_at" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("provisioned_admin_id") REFERENCES "admin_users"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "games" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "short_name" TEXT NOT NULL,
  "engine_type" TEXT NOT NULL DEFAULT 'battle_royale',
  "region_focus" TEXT NOT NULL DEFAULT 'IN',
  "accent_color" TEXT NOT NULL DEFAULT '#8B5CF6',
  "logo_url" TEXT,
  "banner_url" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_active" INTEGER NOT NULL DEFAULT 1,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "description" TEXT,
  "roles_schema" TEXT NOT NULL DEFAULT '["IGL", "Assaulter", "Entry Fragger", "Support", "Sniper"]',
  "map_pool" TEXT NOT NULL DEFAULT '[]',
  "default_scoring_rules" TEXT NOT NULL DEFAULT '{"elimPoints": 1, "placementPoints": {"1": 10, "2": 6, "3": 5, "4": 4, "5": 3, "6": 2, "7": 1, "8": 1}}',
  "is_verified" INTEGER NOT NULL DEFAULT 0,
  "created_by_email" TEXT,
  "updated_by_email" TEXT,
  "gallery_urls" TEXT NOT NULL DEFAULT '[]',
  "platform_type" TEXT NOT NULL DEFAULT 'pc',
  "transition_animation" TEXT NOT NULL DEFAULT 'warp',
  "transition_video_url" TEXT,
  "video_urls" TEXT NOT NULL DEFAULT '[]',
  "transition_duration_ms" INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "game_codex_categories" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "game_id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "singular_name" TEXT NOT NULL DEFAULT 'Item',
  "description" TEXT,
  "icon_key" TEXT NOT NULL DEFAULT 'box',
  "accent_color" TEXT NOT NULL DEFAULT '#8B5CF6',
  "sub_categories" TEXT NOT NULL DEFAULT '[]',
  "attribute_schema" TEXT NOT NULL DEFAULT '[]',
  "variant_columns" TEXT NOT NULL DEFAULT '[]',
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_active" INTEGER NOT NULL DEFAULT 1,
  "created_by_email" TEXT,
  "updated_by_email" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "game_codex_entries" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "game_id" TEXT NOT NULL,
  "category_id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "sub_category" TEXT,
  "rarity_or_tier" TEXT,
  "patch_version" TEXT,
  "summary" TEXT,
  "description_markdown" TEXT,
  "image_url" TEXT,
  "tags" TEXT NOT NULL DEFAULT '[]',
  "attributes" TEXT NOT NULL DEFAULT '{}',
  "requirements" TEXT NOT NULL DEFAULT '[]',
  "variants" TEXT NOT NULL DEFAULT '[]',
  "extra_specs" TEXT NOT NULL DEFAULT '[]',
  "source_url" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_active" INTEGER NOT NULL DEFAULT 1,
  "is_verified" INTEGER NOT NULL DEFAULT 0,
  "created_by_email" TEXT,
  "updated_by_email" TEXT,
  "archived_at" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "gallery_urls" TEXT NOT NULL DEFAULT '[]',
  FOREIGN KEY ("category_id") REFERENCES "game_codex_categories"("id") ON DELETE CASCADE,
  FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "home_sections" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "section_key" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "subtitle" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_enabled" INTEGER NOT NULL DEFAULT 1,
  "config" TEXT NOT NULL DEFAULT '{}',
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "media_assets" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "filename" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "size_bytes" INTEGER NOT NULL DEFAULT 0,
  "folder" TEXT NOT NULL DEFAULT 'general',
  "alt_text" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "navigation_items" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "label" TEXT NOT NULL,
  "href" TEXT NOT NULL,
  "location" TEXT NOT NULL DEFAULT 'header',
  "badge_text" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_visible" INTEGER NOT NULL DEFAULT 1,
  "open_in_new_tab" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "orgs" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "short_code" TEXT NOT NULL,
  "region" TEXT NOT NULL DEFAULT 'IN',
  "logo_url" TEXT,
  "website_url" TEXT,
  "socials" TEXT NOT NULL DEFAULT '{}',
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "country" TEXT NOT NULL DEFAULT 'India',
  "founded_year" INTEGER,
  "banner_url" TEXT,
  "bio" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "archived_at" TEXT,
  "is_verified" INTEGER NOT NULL DEFAULT 0,
  "created_by_email" TEXT,
  "updated_by_email" TEXT,
  "disbanded_year" INTEGER,
  "headquarters" TEXT,
  "ceo" TEXT,
  "founders" TEXT NOT NULL DEFAULT '[]',
  "sponsors" TEXT NOT NULL DEFAULT '[]',
  "gallery_urls" TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS "org_aliases" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "org_id" TEXT NOT NULL,
  "alias_name" TEXT NOT NULL,
  "used_from" TEXT,
  "used_to" TEXT,
  "source_url" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("org_id") REFERENCES "orgs"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "pages" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "meta_description" TEXT,
  "cover_image_url" TEXT,
  "body_markdown" TEXT NOT NULL DEFAULT '',
  "is_published" INTEGER NOT NULL DEFAULT 1,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "predictor_users" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "username" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "password_hash" TEXT NOT NULL,
  "et_coins" INTEGER NOT NULL DEFAULT 0,
  "total_earned" INTEGER NOT NULL DEFAULT 0,
  "correct_picks" INTEGER NOT NULL DEFAULT 0,
  "settled_picks" INTEGER NOT NULL DEFAULT 0,
  "current_streak" INTEGER NOT NULL DEFAULT 0,
  "best_streak" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "is_banned" INTEGER NOT NULL DEFAULT 0,
  "ban_reason" TEXT,
  "terms_accepted_at" TEXT
);

CREATE TABLE IF NOT EXISTS "et_coin_transactions" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "user_id" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "description" TEXT NOT NULL,
  "reference_id" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("user_id") REFERENCES "predictor_users"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "rankings_snapshots" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "game_id" TEXT NOT NULL,
  "board_type" TEXT NOT NULL DEFAULT 'teams',
  "circuit_name" TEXT NOT NULL DEFAULT 'ET Power Index',
  "snapshot_label" TEXT NOT NULL,
  "next_decay_at" TEXT,
  "decay_percent" INTEGER DEFAULT 75,
  "is_latest" INTEGER NOT NULL DEFAULT 1,
  "published_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "review_queue" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "submitted_by_id" TEXT,
  "submitted_by_email" TEXT NOT NULL,
  "entity_type" TEXT NOT NULL,
  "entity_id" TEXT,
  "action" TEXT NOT NULL DEFAULT 'create',
  "payload" TEXT NOT NULL DEFAULT '{}',
  "source_url" TEXT,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "reviewed_by_email" TEXT,
  "review_note" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "reviewed_at" TEXT,
  FOREIGN KEY ("submitted_by_id") REFERENCES "admin_users"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "reward_items" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "title" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'voucher',
  "coin_cost" INTEGER NOT NULL,
  "description" TEXT,
  "is_active" INTEGER NOT NULL DEFAULT 1,
  "stock" INTEGER,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "redeem_requests" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "user_id" TEXT NOT NULL,
  "reward_id" TEXT NOT NULL,
  "coin_cost" INTEGER NOT NULL,
  "delivery_detail" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "admin_note" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "resolved_at" TEXT,
  FOREIGN KEY ("reward_id") REFERENCES "reward_items"("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "predictor_users"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "site_settings" (
  "id" TEXT PRIMARY KEY DEFAULT 'default',
  "site_name" TEXT NOT NULL DEFAULT 'EsportsTalks',
  "tagline" TEXT NOT NULL DEFAULT 'INDIA''S ESPORTS FUTURE DESERVES A HOME.',
  "announcement_text" TEXT DEFAULT 'BGIS & BMPS Live Standings, ET Power Rankings & Rostermania — Updated Minutes After Every Match',
  "announcement_url" TEXT DEFAULT '/bgmi/tournaments',
  "announcement_active" INTEGER NOT NULL DEFAULT 1,
  "logo_url" TEXT DEFAULT '/esportstalks-mark.jpg',
  "hero_headline" TEXT NOT NULL DEFAULT 'INDIA ESPORTS COMMAND CENTER',
  "hero_subheadline" TEXT NOT NULL DEFAULT 'Real-time points tables, official circuit & power rankings, rostermania transfers, and breaking coverage.',
  "hero_banner_url" TEXT,
  "default_region" TEXT NOT NULL DEFAULT 'IN',
  "primary_color" TEXT NOT NULL DEFAULT '#7C3AED',
  "socials" TEXT NOT NULL DEFAULT '[]',
  "footer_columns" TEXT NOT NULL DEFAULT '[]',
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "teams" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "org_id" TEXT,
  "game_id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "tag" TEXT NOT NULL,
  "region" TEXT NOT NULL DEFAULT 'IN',
  "logo_url" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "power_rating" INTEGER NOT NULL DEFAULT 1000,
  "total_earnings_inr" INTEGER NOT NULL DEFAULT 0,
  "bio" TEXT,
  "socials" TEXT NOT NULL DEFAULT '{}',
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "total_earnings_usd" INTEGER NOT NULL DEFAULT 0,
  "archived_at" TEXT,
  "gallery_urls" TEXT NOT NULL DEFAULT '[]',
  FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE,
  FOREIGN KEY ("org_id") REFERENCES "orgs"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "players" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "game_id" TEXT NOT NULL,
  "current_team_id" TEXT,
  "slug" TEXT NOT NULL,
  "ign" TEXT NOT NULL,
  "real_name" TEXT,
  "nationality" TEXT NOT NULL DEFAULT 'India',
  "role" TEXT NOT NULL DEFAULT 'Assaulter',
  "status" TEXT NOT NULL DEFAULT 'active',
  "photo_url" TEXT,
  "bio" TEXT,
  "gear_config" TEXT NOT NULL DEFAULT '{}',
  "socials" TEXT NOT NULL DEFAULT '{}',
  "total_elims" INTEGER NOT NULL DEFAULT 0,
  "matches_played" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "current_org_id" TEXT,
  "date_of_birth" TEXT,
  "stats_mode" TEXT NOT NULL DEFAULT 'hybrid',
  "baseline_elims" INTEGER NOT NULL DEFAULT 0,
  "baseline_matches" INTEGER NOT NULL DEFAULT 0,
  "baseline_cutoff_date" TEXT,
  "stats_source_note" TEXT,
  "stats_source_urls" TEXT NOT NULL DEFAULT '[]',
  "archived_at" TEXT,
  "is_verified" INTEGER NOT NULL DEFAULT 0,
  "created_by_email" TEXT,
  "updated_by_email" TEXT,
  "gallery_urls" TEXT NOT NULL DEFAULT '[]',
  "video_urls" TEXT NOT NULL DEFAULT '[]',
  "achievements" TEXT NOT NULL DEFAULT '[]',
  FOREIGN KEY ("current_org_id") REFERENCES "orgs"("id") ON DELETE SET NULL,
  FOREIGN KEY ("current_team_id") REFERENCES "teams"("id") ON DELETE SET NULL,
  FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "org_creators" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "org_id" TEXT,
  "primary_game_id" TEXT,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "real_name" TEXT,
  "category" TEXT NOT NULL DEFAULT 'Content Creator',
  "nationality" TEXT NOT NULL DEFAULT 'India',
  "photo_url" TEXT,
  "bio" TEXT,
  "socials" TEXT NOT NULL DEFAULT '{}',
  "status" TEXT NOT NULL DEFAULT 'active',
  "joined_at" TEXT,
  "left_at" TEXT,
  "source_url" TEXT,
  "archived_at" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "gallery_urls" TEXT NOT NULL DEFAULT '[]',
  "linked_player_id" TEXT,
  FOREIGN KEY ("linked_player_id") REFERENCES "players"("id") ON DELETE SET NULL,
  FOREIGN KEY ("org_id") REFERENCES "orgs"("id") ON DELETE SET NULL,
  FOREIGN KEY ("primary_game_id") REFERENCES "games"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "ranking_entries" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "snapshot_id" TEXT NOT NULL,
  "team_id" TEXT,
  "player_id" TEXT,
  "rank" INTEGER NOT NULL,
  "previous_rank" INTEGER,
  "points" INTEGER NOT NULL DEFAULT 0,
  "events_count" INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE,
  FOREIGN KEY ("snapshot_id") REFERENCES "rankings_snapshots"("id") ON DELETE CASCADE,
  FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "roster_tenures" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "player_id" TEXT NOT NULL,
  "team_id" TEXT,
  "role" TEXT NOT NULL DEFAULT 'Player',
  "joined_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "left_at" TEXT,
  "is_current" INTEGER NOT NULL DEFAULT 1,
  "org_id" TEXT,
  "org_name_snapshot" TEXT NOT NULL DEFAULT '',
  "tenure_type" TEXT NOT NULL DEFAULT 'permanent',
  "source_url" TEXT,
  "notes" TEXT,
  "roster_status" TEXT NOT NULL DEFAULT 'active',
  FOREIGN KEY ("org_id") REFERENCES "orgs"("id") ON DELETE SET NULL,
  FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE,
  FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "tournament_tiers" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "short_label" TEXT NOT NULL,
  "description" TEXT,
  "badge_color" TEXT NOT NULL DEFAULT '#A855F7',
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_active" INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "tournaments" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "game_id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "short_name" TEXT NOT NULL,
  "tier" TEXT NOT NULL DEFAULT 'A-Tier',
  "status" TEXT NOT NULL DEFAULT 'upcoming',
  "region" TEXT NOT NULL DEFAULT 'IN',
  "organizer" TEXT,
  "venue" TEXT DEFAULT 'Online',
  "prize_pool_inr" INTEGER NOT NULL DEFAULT 0,
  "prize_pool_usd" INTEGER NOT NULL DEFAULT 0,
  "logo_url" TEXT,
  "banner_url" TEXT,
  "format_summary" TEXT,
  "scoring_rules" TEXT NOT NULL DEFAULT '{"elimPoints": 1, "placementPoints": {"1": 10, "2": 6, "3": 5, "4": 4, "5": 3, "6": 2, "7": 1, "8": 1}}',
  "starts_at" TEXT,
  "ends_at" TEXT,
  "is_featured" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "series_slug" TEXT,
  "edition_year" INTEGER,
  "is_lan" INTEGER NOT NULL DEFAULT 0,
  "is_official_circuit" INTEGER NOT NULL DEFAULT 0,
  "source_url" TEXT,
  "verified_locked" INTEGER NOT NULL DEFAULT 0,
  "archived_at" TEXT,
  "gallery_urls" TEXT NOT NULL DEFAULT '[]',
  "standings_mode" TEXT NOT NULL DEFAULT 'auto',
  "points_table_layout" TEXT NOT NULL DEFAULT 'broadcast',
  "points_table_stage_label" TEXT,
  "points_table_last_match_label" TEXT,
  FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "articles" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "excerpt" TEXT NOT NULL,
  "content_markdown" TEXT NOT NULL,
  "cover_image_url" TEXT,
  "category" TEXT NOT NULL DEFAULT 'News',
  "tags" TEXT NOT NULL DEFAULT '[]',
  "game_id" TEXT,
  "tournament_id" TEXT,
  "author_name" TEXT NOT NULL DEFAULT 'EsportsTalks Desk',
  "is_editors_pick" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'published',
  "published_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE SET NULL,
  FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "live_streams" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "tournament_id" TEXT,
  "title" TEXT NOT NULL,
  "platform" TEXT NOT NULL DEFAULT 'youtube',
  "channel_name" TEXT NOT NULL,
  "embed_url" TEXT NOT NULL,
  "stream_url" TEXT NOT NULL,
  "is_official" INTEGER NOT NULL DEFAULT 1,
  "is_live" INTEGER NOT NULL DEFAULT 1,
  "current_viewers" INTEGER NOT NULL DEFAULT 0,
  "peak_viewers" INTEGER NOT NULL DEFAULT 0,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "pickem_contests" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "tournament_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "status" TEXT NOT NULL DEFAULT 'open',
  "locks_at" TEXT NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "pickem_picks" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "contest_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "user_display_name" TEXT NOT NULL,
  "predicted_winner_team_id" TEXT,
  "predicted_mvp_player_id" TEXT,
  "score" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("contest_id") REFERENCES "pickem_contests"("id") ON DELETE CASCADE,
  FOREIGN KEY ("predicted_mvp_player_id") REFERENCES "players"("id") ON DELETE SET NULL,
  FOREIGN KEY ("predicted_winner_team_id") REFERENCES "teams"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "player_tournament_stats" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "player_id" TEXT NOT NULL,
  "tournament_id" TEXT NOT NULL,
  "team_id" TEXT,
  "org_id" TEXT,
  "matches_played" INTEGER NOT NULL DEFAULT 0,
  "elims" INTEGER NOT NULL DEFAULT 0,
  "assists" INTEGER NOT NULL DEFAULT 0,
  "damage" INTEGER NOT NULL DEFAULT 0,
  "mvps" INTEGER NOT NULL DEFAULT 0,
  "team_placement" INTEGER,
  "prize_share_inr" INTEGER NOT NULL DEFAULT 0,
  "source_url" TEXT,
  "notes" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "deaths" INTEGER,
  FOREIGN KEY ("org_id") REFERENCES "orgs"("id") ON DELETE SET NULL,
  FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE,
  FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE SET NULL,
  FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "prediction_contests" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "tournament_id" TEXT,
  "game_id" TEXT,
  "title" TEXT NOT NULL,
  "question_type" TEXT NOT NULL DEFAULT 'custom',
  "mode" TEXT NOT NULL DEFAULT 'standard',
  "match_label" TEXT,
  "reward_coins" INTEGER NOT NULL DEFAULT 100,
  "min_stake" INTEGER NOT NULL DEFAULT 50,
  "max_stake" INTEGER NOT NULL DEFAULT 500,
  "multiplier" INTEGER NOT NULL DEFAULT 2,
  "status" TEXT NOT NULL DEFAULT 'open',
  "locks_at" TEXT NOT NULL,
  "winning_option_id" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "settled_at" TEXT,
  FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE SET NULL,
  FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "prediction_options" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "contest_id" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "sublabel" TEXT,
  "logo_url" TEXT,
  "team_id" TEXT,
  "player_id" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY ("contest_id") REFERENCES "prediction_contests"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "prediction_votes" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "contest_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "option_id" TEXT NOT NULL,
  "stake_coins" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "payout_coins" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("contest_id") REFERENCES "prediction_contests"("id") ON DELETE CASCADE,
  FOREIGN KEY ("option_id") REFERENCES "prediction_options"("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "predictor_users"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "tournament_stages" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "tournament_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "stage_type" TEXT NOT NULL DEFAULT 'lobby_points',
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_active" INTEGER NOT NULL DEFAULT 1,
  "qualify_count" INTEGER,
  FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "matches" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "tournament_id" TEXT NOT NULL,
  "stage_id" TEXT,
  "match_number" INTEGER NOT NULL DEFAULT 1,
  "title" TEXT NOT NULL,
  "map_name" TEXT,
  "status" TEXT NOT NULL DEFAULT 'scheduled',
  "scheduled_at" TEXT,
  "stream_url" TEXT,
  "team_a_id" TEXT,
  "team_b_id" TEXT,
  "team_a_score" INTEGER NOT NULL DEFAULT 0,
  "team_b_score" INTEGER NOT NULL DEFAULT 0,
  "series_details" TEXT NOT NULL DEFAULT '{}',
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "group_name" TEXT,
  FOREIGN KEY ("stage_id") REFERENCES "tournament_stages"("id") ON DELETE SET NULL,
  FOREIGN KEY ("team_a_id") REFERENCES "teams"("id") ON DELETE SET NULL,
  FOREIGN KEY ("team_b_id") REFERENCES "teams"("id") ON DELETE SET NULL,
  FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "match_results_br" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "match_id" TEXT NOT NULL,
  "team_id" TEXT NOT NULL,
  "placement" INTEGER NOT NULL,
  "placement_points" INTEGER NOT NULL DEFAULT 0,
  "elims" INTEGER NOT NULL DEFAULT 0,
  "total_points" INTEGER NOT NULL DEFAULT 0,
  "is_wwcd" INTEGER NOT NULL DEFAULT 0,
  "bonus_points" INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE CASCADE,
  FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "player_match_stats" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "match_id" TEXT NOT NULL,
  "player_id" TEXT NOT NULL,
  "team_id" TEXT,
  "elims" INTEGER NOT NULL DEFAULT 0,
  "assists" INTEGER NOT NULL DEFAULT 0,
  "damage" INTEGER NOT NULL DEFAULT 0,
  "is_mvp" INTEGER NOT NULL DEFAULT 0,
  "deaths" INTEGER,
  FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE CASCADE,
  FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE,
  FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "tournament_participants" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "tournament_id" TEXT NOT NULL,
  "team_id" TEXT NOT NULL,
  "org_id" TEXT,
  "seed_type" TEXT NOT NULL DEFAULT 'qualified',
  "final_placement" INTEGER,
  "prize_won_inr" INTEGER NOT NULL DEFAULT 0,
  "prize_won_usd" INTEGER NOT NULL DEFAULT 0,
  "circuit_points_earned" INTEGER NOT NULL DEFAULT 0,
  "source_url" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "stage_id" TEXT,
  FOREIGN KEY ("org_id") REFERENCES "orgs"("id") ON DELETE SET NULL,
  FOREIGN KEY ("stage_id") REFERENCES "tournament_stages"("id") ON DELETE SET NULL,
  FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE CASCADE,
  FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "tournament_standings_overrides" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "tournament_id" TEXT NOT NULL,
  "stage_id" TEXT,
  "team_id" TEXT NOT NULL,
  "rank" INTEGER NOT NULL DEFAULT 1,
  "matches_played" INTEGER NOT NULL DEFAULT 0,
  "wwcd" INTEGER NOT NULL DEFAULT 0,
  "elims" INTEGER NOT NULL DEFAULT 0,
  "placement_points" INTEGER NOT NULL DEFAULT 0,
  "bonus_points" INTEGER NOT NULL DEFAULT 0,
  "total_points" INTEGER NOT NULL DEFAULT 0,
  "last_match_points" INTEGER,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("stage_id") REFERENCES "tournament_stages"("id") ON DELETE CASCADE,
  FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE CASCADE,
  FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "transfers" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))),
  "game_id" TEXT NOT NULL,
  "player_id" TEXT NOT NULL,
  "from_team_id" TEXT,
  "to_team_id" TEXT,
  "transfer_type" TEXT NOT NULL DEFAULT 'signed',
  "credibility" TEXT NOT NULL DEFAULT 'official',
  "summary" TEXT NOT NULL,
  "source_url" TEXT,
  "announced_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "from_org_id" TEXT,
  "to_org_id" TEXT,
  FOREIGN KEY ("from_org_id") REFERENCES "orgs"("id") ON DELETE SET NULL,
  FOREIGN KEY ("from_team_id") REFERENCES "teams"("id") ON DELETE SET NULL,
  FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE,
  FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE,
  FOREIGN KEY ("to_org_id") REFERENCES "orgs"("id") ON DELETE SET NULL,
  FOREIGN KEY ("to_team_id") REFERENCES "teams"("id") ON DELETE SET NULL
);

-- Indexes
CREATE UNIQUE INDEX IF NOT EXISTS "admin_users_email_unique" ON "admin_users" (email);
CREATE INDEX IF NOT EXISTS "articles_game_status_idx" ON "articles" (game_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS "articles_slug_unique" ON "articles" (slug);
CREATE INDEX IF NOT EXISTS "articles_status_published_idx" ON "articles" (status, published_at DESC);
CREATE INDEX IF NOT EXISTS "articles_tournament_idx" ON "articles" (tournament_id);
CREATE INDEX IF NOT EXISTS "audit_logs_actor_created_idx" ON "audit_logs" (actor_email, created_at DESC);
CREATE INDEX IF NOT EXISTS "audit_logs_created_idx" ON "audit_logs" (created_at DESC);
CREATE INDEX IF NOT EXISTS "audit_logs_entity_idx" ON "audit_logs" (entity_type, entity_id);
CREATE UNIQUE INDEX IF NOT EXISTS "cms_ai_keys_key_hash_key" ON "cms_ai_keys" (key_hash);
CREATE INDEX IF NOT EXISTS "cms_ai_keys_owner_active_idx" ON "cms_ai_keys" (owner_email, is_active);
CREATE INDEX IF NOT EXISTS "idx_cms_ai_keys_owner" ON "cms_ai_keys" (owner_email);
CREATE INDEX IF NOT EXISTS "cms_notifications_campaign_idx" ON "cms_notifications" (campaign_id);
CREATE INDEX IF NOT EXISTS "cms_notifications_recipient_read_idx" ON "cms_notifications" (recipient_email, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS "community_submissions_entity_idx" ON "community_submissions" (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS "community_submissions_status_created_idx" ON "community_submissions" (status, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS "community_submissions_tracking_code_unique" ON "community_submissions" (tracking_code);
CREATE INDEX IF NOT EXISTS "contributor_apps_status_created_idx" ON "contributor_applications" (status, created_at DESC);
CREATE INDEX IF NOT EXISTS "et_coin_tx_user_created_idx" ON "et_coin_transactions" (user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS "codex_cat_game_slug_idx" ON "game_codex_categories" (game_id, slug);
CREATE INDEX IF NOT EXISTS "codex_entries_cat_sort_idx" ON "game_codex_entries" (category_id, sort_order);
CREATE INDEX IF NOT EXISTS "codex_entries_game_sort_idx" ON "game_codex_entries" (game_id, sort_order, name) WHERE (archived_at IS NULL);
CREATE UNIQUE INDEX IF NOT EXISTS "codex_entry_game_cat_slug_idx" ON "game_codex_entries" (game_id, category_id, slug);
CREATE UNIQUE INDEX IF NOT EXISTS "games_slug_unique" ON "games" (slug);
CREATE UNIQUE INDEX IF NOT EXISTS "home_sections_section_key_unique" ON "home_sections" (section_key);
CREATE INDEX IF NOT EXISTS "live_streams_live_updated_idx" ON "live_streams" (is_live, updated_at DESC);
CREATE INDEX IF NOT EXISTS "live_streams_tournament_idx" ON "live_streams" (tournament_id);
CREATE INDEX IF NOT EXISTS "idx_match_results_br_match_id" ON "match_results_br" (match_id);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_match_results_br_match_team" ON "match_results_br" (match_id, team_id);
CREATE INDEX IF NOT EXISTS "idx_matches_tournament_id" ON "matches" (tournament_id);
CREATE INDEX IF NOT EXISTS "media_assets_folder_created_idx" ON "media_assets" (folder, created_at DESC);
CREATE INDEX IF NOT EXISTS "nav_items_location_sort_idx" ON "navigation_items" (location, is_visible, sort_order);
CREATE INDEX IF NOT EXISTS "idx_org_aliases_org_id" ON "org_aliases" (org_id);
CREATE INDEX IF NOT EXISTS "idx_org_creators_org_id" ON "org_creators" (org_id);
CREATE INDEX IF NOT EXISTS "idx_org_creators_slug" ON "org_creators" (slug);
CREATE UNIQUE INDEX IF NOT EXISTS "orgs_slug_unique" ON "orgs" (slug);
CREATE UNIQUE INDEX IF NOT EXISTS "pages_slug_unique" ON "pages" (slug);
CREATE INDEX IF NOT EXISTS "idx_player_match_stats_match_id" ON "player_match_stats" (match_id);
CREATE INDEX IF NOT EXISTS "idx_player_match_stats_player_id" ON "player_match_stats" (player_id);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_player_match_stats_match_player" ON "player_match_stats" (match_id, player_id);
CREATE INDEX IF NOT EXISTS "idx_player_tournament_stats_org_id" ON "player_tournament_stats" (org_id);
CREATE INDEX IF NOT EXISTS "idx_player_tournament_stats_player_id" ON "player_tournament_stats" (player_id);
CREATE INDEX IF NOT EXISTS "idx_player_tournament_stats_tournament_id" ON "player_tournament_stats" (tournament_id);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_player_tournament_stats_player_tourney" ON "player_tournament_stats" (player_id, tournament_id);
CREATE INDEX IF NOT EXISTS "idx_players_current_team_id" ON "players" (current_team_id);
CREATE INDEX IF NOT EXISTS "idx_players_game_id" ON "players" (game_id);
CREATE INDEX IF NOT EXISTS "idx_players_slug" ON "players" (slug);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_players_game_slug" ON "players" (game_id, slug);
CREATE INDEX IF NOT EXISTS "prediction_contests_game_idx" ON "prediction_contests" (game_id);
CREATE INDEX IF NOT EXISTS "prediction_contests_status_locks_idx" ON "prediction_contests" (status, locks_at);
CREATE INDEX IF NOT EXISTS "prediction_contests_tournament_idx" ON "prediction_contests" (tournament_id);
CREATE INDEX IF NOT EXISTS "prediction_options_contest_sort_idx" ON "prediction_options" (contest_id, sort_order);
CREATE INDEX IF NOT EXISTS "prediction_votes_contest_status_idx" ON "prediction_votes" (contest_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS "prediction_votes_contest_user_uidx" ON "prediction_votes" (contest_id, user_id);
CREATE INDEX IF NOT EXISTS "prediction_votes_user_status_idx" ON "prediction_votes" (user_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS "predictor_users_email_unique" ON "predictor_users" (email);
CREATE UNIQUE INDEX IF NOT EXISTS "predictor_users_username_unique" ON "predictor_users" (username);
CREATE INDEX IF NOT EXISTS "ranking_entries_player_idx" ON "ranking_entries" (player_id);
CREATE INDEX IF NOT EXISTS "ranking_entries_snapshot_rank_idx" ON "ranking_entries" (snapshot_id, rank);
CREATE INDEX IF NOT EXISTS "ranking_entries_team_idx" ON "ranking_entries" (team_id);
CREATE INDEX IF NOT EXISTS "rankings_snapshots_game_board_latest_idx" ON "rankings_snapshots" (game_id, board_type, is_latest, published_at DESC);
CREATE INDEX IF NOT EXISTS "redeem_requests_status_created_idx" ON "redeem_requests" (status, created_at DESC);
CREATE INDEX IF NOT EXISTS "redeem_requests_user_idx" ON "redeem_requests" (user_id);
CREATE INDEX IF NOT EXISTS "review_queue_status_created_idx" ON "review_queue" (status, created_at DESC);
CREATE INDEX IF NOT EXISTS "review_queue_submitter_idx" ON "review_queue" (submitted_by_email, status);
CREATE INDEX IF NOT EXISTS "reward_items_active_sort_idx" ON "reward_items" (is_active, sort_order);
CREATE INDEX IF NOT EXISTS "idx_roster_tenures_org_id" ON "roster_tenures" (org_id);
CREATE INDEX IF NOT EXISTS "idx_roster_tenures_player_id" ON "roster_tenures" (player_id);
CREATE INDEX IF NOT EXISTS "idx_teams_game_id" ON "teams" (game_id);
CREATE INDEX IF NOT EXISTS "idx_teams_org_id" ON "teams" (org_id);
CREATE INDEX IF NOT EXISTS "idx_teams_slug" ON "teams" (slug);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_teams_game_slug" ON "teams" (game_id, slug);
CREATE INDEX IF NOT EXISTS "idx_tournament_participants_org_id" ON "tournament_participants" (org_id);
CREATE INDEX IF NOT EXISTS "idx_tournament_participants_tournament_id" ON "tournament_participants" (tournament_id);
CREATE INDEX IF NOT EXISTS "idx_tournament_stages_tournament_id" ON "tournament_stages" (tournament_id);
CREATE INDEX IF NOT EXISTS "idx_standings_overrides_tournament_id" ON "tournament_standings_overrides" (tournament_id);
CREATE UNIQUE INDEX IF NOT EXISTS "tournament_tiers_slug_unique" ON "tournament_tiers" (slug);
CREATE INDEX IF NOT EXISTS "idx_tournaments_game_id" ON "tournaments" (game_id);
CREATE INDEX IF NOT EXISTS "idx_tournaments_slug" ON "tournaments" (slug);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_tournaments_game_slug" ON "tournaments" (game_id, slug);
CREATE INDEX IF NOT EXISTS "idx_transfers_game_id" ON "transfers" (game_id);
CREATE INDEX IF NOT EXISTS "idx_transfers_player_id" ON "transfers" (player_id);
CREATE INDEX IF NOT EXISTS "idx_players_active_elims" ON "players" (archived_at, total_elims DESC);
CREATE INDEX IF NOT EXISTS "idx_players_game_active_elims" ON "players" (game_id, archived_at, total_elims DESC);
CREATE INDEX IF NOT EXISTS "idx_players_org_active" ON "players" (current_org_id, archived_at);
CREATE INDEX IF NOT EXISTS "idx_orgs_active_name" ON "orgs" (archived_at, name);
CREATE INDEX IF NOT EXISTS "idx_teams_active_rating" ON "teams" (archived_at, power_rating DESC);
CREATE INDEX IF NOT EXISTS "idx_teams_org_active" ON "teams" (org_id, archived_at);
CREATE INDEX IF NOT EXISTS "idx_tournaments_active_starts" ON "tournaments" (archived_at, status, starts_at DESC);
CREATE INDEX IF NOT EXISTS "idx_roster_tenures_current" ON "roster_tenures" (is_current, left_at, player_id);
