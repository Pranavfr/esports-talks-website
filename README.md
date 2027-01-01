# EsportsTalks v2.0

India-first, global-ready esports news, live points tables, power rankings, rostermania transfers, tournament brackets, game codex, and wiki platform.

---

## Architecture

This is a Three-Workspace npm monorepo (`frontend`, `cms`, `backend`):

- [`frontend/`](./frontend) — Public platform (`https://www.esportstalks.in`) built with **Next.js 16.5.1** + **React 19** + **Tailwind CSS v4** (ISR + On-Demand Revalidation, `output: "standalone"`).
- [`cms/`](./cms) — Dedicated **CMS Studio** (`https://esports-talks-website-cms.vercel.app`) built with **Next.js 16.5.1** for managing every game, codex, organization, player, creator, tournament, transfer, ranking, review queue, contributor application, team role, and site block without touching code.
- [`backend/`](./backend) — Shared PostgreSQL schema (**Drizzle ORM** + **Supabase**), **Cloudflare R2** zero-egress media storage client, 6 game-specific scoring & ranking engines, 11-tier RBAC permission engine, and **Hono** API (`https://esports-talks-website-backend.vercel.app`).

---

## Live Deployments & Links

- **Public Website (`frontend`):** https://www.esportstalks.in/
- **Public Contributor Pitch Page:** https://www.esportstalks.in/contribute
- **CMS Studio Login:** https://esports-talks-website-cms.vercel.app/login
- **CMS Studio Dashboard:** https://esports-talks-website-cms.vercel.app/
- **Backend API Root:** https://esports-talks-website-backend.vercel.app/
- **Backend Health Check:** https://esports-talks-website-backend.vercel.app/health
- **GitHub (`dev` branch):** https://github.com/Pranavfr/esports-talks-website/tree/dev
- **Detailed Workspace Docs:**
  - [`cms/README.md`](./cms/README.md) — Full CMS routes, 11 RBAC roles, Game Engines, Org Regions & Multi-Region Divisions, Mass Tournament Desk, Game Codex, and Pitch Inbox guide.
  - [`backend/README.md`](./backend/README.md) — Drizzle schema modules, Public/CMS API endpoints, scoring engines, and serverless Vercel build setup.

---

## Key Platform Capabilities

### 1. Public Frontend Routes & Revamp Mode
[`frontend/src/middleware.ts`](./frontend/src/middleware.ts) supports a `REVAMP_ONLY_MODE` toggle:
- When `REVAMP_ONLY_MODE=true`, public visitors are served the revamped splash screen (`/` → `/revamp`) while keeping **`/contribute`** and **`POST /api/contribute`** live so community editors can pitch for CMS access.
- Full public directory routes ready under [`frontend/src/app`](./frontend/src/app):
  - Global Directories: `/orgs`, `/orgs/[slug]`, `/players`, `/creators`, `/creators/[slug]`, `/news`, `/news/[slug]`, `/live`, `/pickem`, `/p/[slug]`
  - Per-Game Wikis: `/[game]`, `/[game]/codex`, `/[game]/players`, `/[game]/players/[slug]`, `/[game]/teams`, `/[game]/teams/[slug]`, `/[game]/tournaments`, `/[game]/tournaments/[slug]`, `/[game]/rankings`, `/[game]/transfers`, `/[game]/compare`

### 2. Multi-Game & Codex Support (6 Format Engines)
Every game in PostgreSQL binds to one of 6 scoring engines ([`backend/src/services/game-engines.ts`](./backend/src/services/game-engines.ts)):
1. **`battle_royale`** — Battle Royale (Lobby placement + finish points, WWCD tiebreakers)
2. **`series_bracket`** — 5v5 Tactical Shooter (BO1 / BO3 / BO5 / BO7 maps & round differential)
3. **`moba_5v5`** — 5v5 MOBA Arena (Draft & lanes)
4. **`team_match`** — Team Arena / Multiplayer (3v3–6v6)
5. **`solo_1v1`** — 1v1 Duel / Fighting / Sports
6. **`league_points`** — Point Circuit / Race / Autobattler

Games also support a schema-driven **Game Codex** (`game_codex_categories` & `game_codex_entries` in [`backend/src/db/schema/codex.ts`](./backend/src/db/schema/codex.ts)) managed at `/codex` in CMS and served publicly at `/[game]/codex` and `GET /api/v1/codex`.

### 3. Liquipedia-Grade CMS & 11-Role RBAC
The CMS enforces 11 fine-grained roles ([`backend/src/services/rbac.ts`](./backend/src/services/rbac.ts)) across global and game-scoped team members:
- **Leads & Reviewers:** `super_admin`, `team_coordinator`, `managing_editor`, `stats_lead`, `game_reviewer`
- **Scoped Data Editors & Desk Leads:** `game_editor`, `tournament_scorer`, `rostermania_editor`, `media_curator`, `writer`, `contributor`
- Includes optional **Approval Mode** (`require_approval`), sending submissions to `/reviews` (Review Queue) with proof URLs before publishing to PostgreSQL, plus immutable audit logging (`/audit`).

### 4. Contributor Onboarding Pipeline (`/contribute` → `/applications`)
1. Prospective editors and analysts submit a scope-specific pitch on `/contribute` (WhatsApp contact, target games, organizations, preferred areas, sample proof links).
2. Submissions are stored in `contributor_applications` via `POST /api/v1/contribute` (proxied by `POST /api/contribute`).
3. Admins triage pitches in CMS **Editorial Pitch Inbox (`/applications`)**, assign exact RBAC role + game scope + password in one click, and copy the WhatsApp credential card.

### 5. Creator Audience Counts
- The homepage can show public YouTube subscriber totals, Twitch follower totals, and Kick active paid-subscriber totals in **Trending Across Platforms**.
- Configure `YOUTUBE_API_KEY`, Twitch/Kick app credentials, the exact OAuth callback URLs, and `CREATOR_AUDIENCE_ENCRYPTION_KEY` on the backend. Keep these values in local environment configuration or Cloudflare Worker secrets; never expose them in frontend variables.
- In the CMS **Creators** page, use **Connect Twitch** or **Connect Kick** for each creator, then choose **Sync Audience Counts**. Twitch authorization must be from the broadcaster or a channel moderator; Kick authorization must be from the channel owner. Counts update when sync is run.
- Apply additive D1 migrations before deploying the code, in order: `cd backend && npx wrangler d1 execute esportstalks --remote --file=drizzle-d1/0003_creator_audience.sql`, then `npx wrangler d1 execute esportstalks --remote --file=drizzle-d1/0004_social_identity_claims.sql`.
- Register these exact callback URLs in the provider apps:
  - `https://api.esportstalks.com/api/creator-audience/oauth/twitch/callback`
  - `https://api.esportstalks.com/api/creator-audience/oauth/kick/callback`

---

## Quick Start (Local Development)

> **Security Note:** Never commit `.env` or secret credentials to git. Copy `.env.example` locally and keep all `.env*` files gitignored. If sharing the codebase with external contributors without production DB credentials, let them connect to their own free Supabase/PostgreSQL sandbox via `npm run db:push && npm run db:seed`.

```bash
# 1. Install all workspace dependencies
npm install

# 2. Copy env template and configure local/sandbox variables
cp .env.example .env

# 3. Push Drizzle schema & seed initial PostgreSQL data
npm run db:push
npm run db:seed

# 4. Run apps in separate terminals
npm run dev:frontend   # http://localhost:3000
npm run dev:cms        # http://localhost:3001
npm run dev:backend    # http://localhost:4000
```

### Root Workspace Scripts
| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev:frontend` | `npm --workspace=frontend run dev` | Start public site on `:3000` |
| `npm run dev:cms` | `npm --workspace=cms run dev` | Start CMS Studio on `:3001` |
| `npm run dev:backend` | `npm --workspace=backend run dev` | Start Hono API on `:4000` |
| `npm run build` | Build `backend`, `frontend`, and `cms` | Production workspace build |
| `npm run lint` | Lint `frontend` and `cms` | ESLint checks |
| `npm run typecheck` | TypeScript `--noEmit` on all 3 packages | Type safety validation |
| `npm run db:push` | Drizzle push from `backend` | Apply schema changes to PostgreSQL |
| `npm run db:seed` | Run `tsx src/db/seed.ts` | Seed starter data |

---

## Automated Vercel Deployments (GitHub Actions)

[`.github/workflows/deploy-vercel.yml`](./.github/workflows/deploy-vercel.yml) runs on every push to `dev` (or manual `workflow_dispatch`):
- Detects changed workspaces (`frontend/`, `cms/`, `backend/`, `package.json`, `package-lock.json`) and triggers targeted production deployments via Vercel CLI using repository secrets (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_FRONTEND_PROJECT_ID`, `VERCEL_CMS_PROJECT_ID`, `VERCEL_BACKEND_PROJECT_ID`).
- Required baseline env keys are documented in [`.env.example`](./.env.example). vvvv
