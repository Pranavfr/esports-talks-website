CREATE TABLE IF NOT EXISTS "social_identity_claims" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "entity_type" TEXT NOT NULL CHECK ("entity_type" IN ('org', 'player', 'creator')),
  "entity_id" TEXT NOT NULL,
  "platform" TEXT NOT NULL,
  "normalized_account" TEXT NOT NULL,
  "is_active" INTEGER NOT NULL DEFAULT 1,
  "created_at" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "uq_social_identity_claim_active"
  ON "social_identity_claims" ("entity_type", "platform", "normalized_account")
  WHERE "is_active" = 1;

CREATE INDEX IF NOT EXISTS "idx_social_identity_claim_entity"
  ON "social_identity_claims" ("entity_type", "entity_id");

CREATE INDEX IF NOT EXISTS "idx_social_identity_claim_lookup"
  ON "social_identity_claims" ("platform", "normalized_account", "is_active");
