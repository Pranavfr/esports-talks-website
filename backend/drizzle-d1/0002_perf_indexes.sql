-- Composite indexes to prevent full-table scans on D1 (`rows_read` optimization)
CREATE INDEX IF NOT EXISTS "idx_players_active_elims" ON "players" (archived_at, total_elims DESC);
CREATE INDEX IF NOT EXISTS "idx_players_game_active_elims" ON "players" (game_id, archived_at, total_elims DESC);
CREATE INDEX IF NOT EXISTS "idx_players_org_active" ON "players" (current_org_id, archived_at);
CREATE INDEX IF NOT EXISTS "idx_orgs_active_name" ON "orgs" (archived_at, name);
CREATE INDEX IF NOT EXISTS "idx_teams_active_rating" ON "teams" (archived_at, power_rating DESC);
CREATE INDEX IF NOT EXISTS "idx_teams_org_active" ON "teams" (org_id, archived_at);
CREATE INDEX IF NOT EXISTS "idx_tournaments_active_starts" ON "tournaments" (archived_at, status, starts_at DESC);
CREATE INDEX IF NOT EXISTS "idx_roster_tenures_current" ON "roster_tenures" (is_current, left_at, player_id);
