# EsportsTalks Backend (`@esportstalks/backend`)

Shared PostgreSQL schema (**Drizzle ORM**), **Cloudflare R2** media client, 6 game-specific scoring & ranking engines, 11-role RBAC permission engine, and **Hono** REST API powering `frontend`, `cms`, and Vercel Serverless Functions.

---

## Live Deployments & Related Docs

- **Backend API Root:** https://esports-talks-website-backend.vercel.app/
- **Health Check:** https://esports-talks-website-backend.vercel.app/health
- **CMS Portal:** https://esports-talks-website-cms.vercel.app/login ([`../cms/README.md`](../cms/README.md))
- **Public Site:** https://www.esportstalks.in/
- **Monorepo Root Docs:** [`../README.md`](../README.md)

---

## Package Exports & Folder Structure

[`package.json`](./package.json) exposes shared modules imported directly by `@esportstalks/frontend` and `@esportstalks/cms`:

| Import Path | Target | Purpose |
| :--- | :--- | :--- |
| `@esportstalks/backend` | `src/index.ts` | Combined exports (`db`, `schema`, `services`, `api`) |
| `@esportstalks/backend/db` | `src/db/client.ts` | Drizzle + `pg` connection pool (`DATABASE_URL`) |
| `@esportstalks/backend/schema` | `src/db/schema/index.ts` | Re-exports all 5 schema modules |
| `@esportstalks/backend/services` | `src/services/index.ts` | Public read queries, CMS ops, Codex ops, revalidation |
| `@esportstalks/backend/points` | `src/services/points.ts` | Battle Royale & Bracket point calculators |
| `@esportstalks/backend/engines` | `src/services/game-engines.ts` | 6 game scoring engines (`battle_royale`, `series_bracket`, `moba_5v5`, `team_match`, `solo_1v1`, `league_points`) |
| `@esportstalks/backend/codex-presets` | `src/services/codex-presets.ts` | Starter Codex category schemas & templates per game |
| `@esportstalks/backend/rbac` | `src/services/rbac.ts` | 11-role RBAC permissions, game scope checks, coordinator boundaries |
| `@esportstalks/backend/storage` | `src/storage/r2.ts` | S3-compatible Cloudflare R2 upload & public URL builder |

---

## Drizzle PostgreSQL Schema (`src/db/schema/`)

1. **`cms.ts`** — `siteSettings`, `navigationItems`, `homeSections`, `customPages`, `mediaAssets`
2. **`esports.ts`** — `games` (with `engineType`, `platformType`, `regionFocus`, `galleryUrls`), `orgs`, `teams` (multi-region divisions supported per game/org), `players`, `playerTeamTenures`, `playerTournamentStats`, `orgCreators`, creator audience metrics and encrypted platform connections, `rosterTransfers` (with `galleryUrls` photo galleries across entities)
3. **`tournaments.ts`** — `tournamentTiers`, `tournaments` (with `galleryUrls`), `tournamentStages`, `tournamentParticipants`, `matches`, `matchParticipantResults`
4. **`editorial.ts`** — `articles`, `rankingsSnapshots`, `rankingEntries`, `pickemContests`, `pickemPicks`, `liveStreams`, `adminUsers`, `reviewQueue`, `auditLogs`, `contributorApplications`
5. **`codex.ts`** — `gameCodexCategories` (custom attribute schemas & variant columns) and `gameCodexEntries` (weapons, agents, heroes, vehicles, items, maps, with `galleryUrls`)

---

## API Endpoints (`src/api/server.ts`)

### System & Health
- `GET /` — Service status & runtime metadata
- `GET /health` — Health & PostgreSQL connectivity probe

### Public API (`/api/v1/*` in `src/api/routes/public.ts`)
- `GET /api/v1/shell` — Navigation, branding, and active games shell payload
- `GET /api/v1/articles` — Published news articles (`?game=`, `?limit=`)
- `GET /api/v1/tournaments` — Tournaments list (`?game=`)
- `GET /api/v1/teams` — Active teams & rosters (`?game=`)
- `GET /api/v1/players` — Players directory (`?game=`)
- `GET /api/v1/rankings` — Rankings leaderboard (`?game=`, `?board=teams|players`)
- `GET /api/v1/transfers` — Proof-verified Rostermania feed (`?game=`)
- `GET /api/v1/live` — Active live streams & live match data
- `GET /api/v1/codex` — Schema-driven game codex categories & entries (`?game=`, `?category=`)
- `POST /api/v1/contribute` — Public editorial pitch application intake (validated with `zod`, stored in `contributor_applications`)

### CMS API (`/api/*` in `src/api/routes/cms.ts`)
Cookie-authenticated (`cms_session`) and RBAC/Game-Scope enforced endpoints:
- **Auth:** `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/change-password`
- **Search, Duplicates, Verification & Archive:** `GET /api/search`, `GET /api/duplicates`, `POST /api/verify-entity`, `GET/POST /api/archive`, `POST /api/revalidate`
- **Core Entities:** `/api/games`, `/api/tiers`, `/api/orgs`, `POST /api/orgs/sync-divisions`, `/api/teams`, `/api/creators`, `/api/players`, `/api/players/stats`, `/api/players/switch-org`, `/api/players/tenure`, `/api/roster/transfer`
- **Bulk Import:** `POST /api/bulk-import/orgs`, `POST /api/bulk-import/players`, `POST /api/codex/bulk-import`
- **Tournaments & Scoring:** `/api/tournaments`, `/api/tournaments/stages`, `/api/tournaments/bulk-teams`, `/api/tournaments/remove-team`, `/api/tournaments/match`, `/api/tournaments/placement`, `/api/tournaments/mass-save`, `/api/tournaments/recalculate`, `/api/tournaments/lock`
- **Codex:** `GET /api/codex`, `POST/DELETE /api/codex/categories`, `POST /api/codex/apply-preset`, `POST/DELETE /api/codex/entries`
- **Editorial, Media & Site:** `/api/articles`, `/api/pages`, `/api/media` (`GET`/`POST` with `customName`/`PATCH` rename/`DELETE`), `/api/rankings`, `/api/streams`, `/api/site`, `/api/site/nav`
- **Workflow, Pitches & Team RBAC:** `/api/reviews`, `/api/applications`, `POST /api/applications/decision`, `/api/team`
- **Creator Audience:** `GET /api/creators/:creatorId/connect/:platform`, OAuth callbacks at `/api/creator-audience/oauth/:platform/callback`, and authorized `POST /api/sync-creator-audience`

---

## Local Development & Vercel Build

```bash
# Run Hono dev server on http://localhost:4000 (from repo root)
npm run dev:backend

# Push schema changes & seed PostgreSQL
npm run db:push
npm run db:seed

# For Cloudflare D1, apply additive migrations before deploying (from repo root, in order)
(cd backend && npx wrangler d1 execute esportstalks --remote --file=drizzle-d1/0003_creator_audience.sql)
(cd backend && npx wrangler d1 execute esportstalks --remote --file=drizzle-d1/0004_social_identity_claims.sql)

# Typecheck
npm run typecheck --workspace=@esportstalks/backend

# Build for Vercel serverless deployment (compiles TS + emits .vercel/output via scripts/build-vercel.mjs)
npm --workspace=backend run build
```

### Vercel Monorepo Setup (`backend/`)
- **Root Directory:** `backend`
- **Framework Preset:** Other
- **Build Command:** `cd .. && npm --workspace=@esportstalks/backend run build`
- **Output Directory:** `dist` (and `scripts/build-vercel.mjs` prepares `.vercel/output` Build Output API routing)
- **Recommended `DATABASE_URL`:** Use Supabase Transaction Pooler (`:6543`) for serverless connections.
