CREATE TABLE IF NOT EXISTS "creator_audience_metrics" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "creator_id" TEXT NOT NULL,
  "platform" TEXT NOT NULL,
  "metric_type" TEXT NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  "source" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("creator_id") REFERENCES "org_creators"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "idx_creator_audience_platform"
  ON "creator_audience_metrics" ("creator_id", "platform");

CREATE TABLE IF NOT EXISTS "creator_platform_connections" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "creator_id" TEXT NOT NULL,
  "platform" TEXT NOT NULL,
  "provider_user_id" TEXT NOT NULL,
  "access_token_encrypted" TEXT NOT NULL,
  "refresh_token_encrypted" TEXT,
  "token_expires_at" TEXT,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("creator_id") REFERENCES "org_creators"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "idx_creator_platform_connection"
  ON "creator_platform_connections" ("creator_id", "platform");

CREATE TABLE IF NOT EXISTS "creator_platform_oauth_states" (
  "state_hash" TEXT PRIMARY KEY NOT NULL,
  "creator_id" TEXT NOT NULL,
  "platform" TEXT NOT NULL,
  "code_verifier_encrypted" TEXT,
  "expires_at" TEXT NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("creator_id") REFERENCES "org_creators"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "idx_creator_platform_oauth_expiry"
  ON "creator_platform_oauth_states" ("expires_at");
