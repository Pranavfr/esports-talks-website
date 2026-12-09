# EsportsTalks CMS Studio

Editorial, Esports Data, Tournament Match Desk, Rostermania, Rankings, and RBAC Admin Portal for **EsportsTalks v2.0** (Next.js 16.5.1 App Router + React 19 + Tailwind CSS v4 + `@esportstalks/backend`).

---

## Links

### Live Deployments
- **CMS Login:** https://esports-talks-website-cms.vercel.app/login
- **CMS Dashboard:** https://esports-talks-website-cms.vercel.app/
- **Backend API Root:** https://esports-talks-website-backend.vercel.app/
- **Backend Health Check:** https://esports-talks-website-backend.vercel.app/health
- **Public Site (Main):** https://www.esportstalks.in/

### GitHub Repository (`dev` branch)
- **Repository:** https://github.com/Pranavfr/esports-talks-website/tree/dev
- **CMS Source:** https://github.com/Pranavfr/esports-talks-website/tree/dev/cms
- **Backend Source:** https://github.com/Pranavfr/esports-talks-website/tree/dev/backend
- **Root README:** [../README.md](../README.md)

### Local Development URLs
- **CMS Portal:** http://localhost:3001/login
- **Frontend Site:** http://localhost:3000/
- **Backend API:** http://localhost:4000/health

---

## Direct CMS Section Links

| Section | Live URL | Local URL | Purpose |
| :--- | :--- | :--- | :--- |
| **Login** | https://esports-talks-website-cms.vercel.app/login | http://localhost:3001/login | Email + per-admin password authentication |
| **Dashboard** | https://esports-talks-website-cms.vercel.app/ | http://localhost:3001/ | Editorial overview & quick stats |
| **Newsroom** | https://esports-talks-website-cms.vercel.app/news | http://localhost:3001/news | Publish articles or submit drafts to Review Queue |
| **Review Queue** | https://esports-talks-website-cms.vercel.app/reviews | http://localhost:3001/reviews | Approve or reject writer/restricted submissions |
| **Media Library** | https://esports-talks-website-cms.vercel.app/media | http://localhost:3001/media | Cloudflare R2 (`pub-41cbe1c8c3ba463a8b59e4b9ff211bdf.r2.dev`) image uploads & assets |
| **Tournaments** | https://esports-talks-website-cms.vercel.app/tournaments | http://localhost:3001/tournaments | Create Past/Live/Upcoming tournaments & open Match Desk (`/tournaments/[id]`) |
| **Players** | https://esports-talks-website-cms.vercel.app/players | http://localhost:3001/players | Create players, career tenures, baseline kills + proof (`/players/[id]`) |
| **Organizations** | https://esports-talks-website-cms.vercel.app/orgs | http://localhost:3001/orgs | Manage orgs, branding, game rosters, players & creators (`/orgs/[id]`) |
| **Content Creators** | https://esports-talks-website-cms.vercel.app/creators | http://localhost:3001/creators | Manage org-signed & independent YouTubers, streamers, coaches, and casters |
| **Rankings & Streams** | https://esports-talks-website-cms.vercel.app/rankings | http://localhost:3001/rankings | Publish official/ET Power Rankings & live broadcast streams |
| **Rostermania** | https://esports-talks-website-cms.vercel.app/transfers | http://localhost:3001/transfers | Execute verified transfers with searchable Org picker, proof post & comments |
| **Quick Roster** | https://esports-talks-website-cms.vercel.app/roster | http://localhost:3001/roster | 1-click roster move with proof URL & summary |
| **Team & Roles** | https://esports-talks-website-cms.vercel.app/team | http://localhost:3001/team | Super Admin console: individual passwords, roles, All-Games toggle & granular permissions |
| **Site & Home** | https://esports-talks-website-cms.vercel.app/site | http://localhost:3001/site | Headlines, hero banner, socials, header/footer nav links & home sections |
| **Dynamic Pages** | https://esports-talks-website-cms.vercel.app/pages | http://localhost:3001/pages | Manage `/p/[slug]` static & info pages |
| **Games & Tiers** | https://esports-talks-website-cms.vercel.app/games | http://localhost:3001/games | Standalone games, role schemas, maps, BR scoring rules & tournament tiers |
| **Audit Logs** | https://esports-talks-website-cms.vercel.app/audit | http://localhost:3001/audit | Complete mutation audit trail across all CMS admins |

---

## Role-Based Access Control (RBAC)

Manage team accounts in [`/team`](https://esports-talks-website-cms.vercel.app/team). Every admin account supports an **individual scrypt-hashed password** (`passwordHash`) and **per-admin granular permission overrides** (`customPermissions` / `revokedPermissions`).

| Role | Scope & Permissions |
| :--- | :--- |
| **`super_admin`** | Full platform access: team passwords & RBAC, game schemas, verified tournament locks, hard delete, archive, and audit logs. |
| **`managing_editor`** | Publishes articles/pages directly, approves Review Queue, manages games, tiers, orgs, teams, players, creators, tournaments, rankings, streams, and site settings. |
| **`stats_lead`** | Manages tiers, orgs, teams, players, creators, tournaments, match/career stats, rankings, streams, review queue, and locks verified tournaments. |
| **`game_editor`** | Manages orgs, teams, players, transfers, tournaments, match/career stats, rankings, streams, and **Org Content Creators**—either restricted to selected games or **All Games (Global Write Access)**. |
| **`writer`** | Drafts & edits Newsroom articles (`in_review` -> approved in `/reviews` unless `publish_articles` or `canPublishDirectly` is granted). |

---

## Unified Tournament Results Desk (`/tournaments/[id]`)

Every tournament automatically adapts to its game's `engineType`:
- **`battle_royale` (e.g. BGMI, Free Fire):** Stage tabs, pre-filled participating teams, game `mapPool` selector, custom per-tournament scoring rules (`elimPoints` + `placementPoints`), **Paste Sheet / CSV** bulk entry, optional per-match player kills, Edit/Delete match, and **1-click Recalculate Standings & Player Finishes**.
- **`series_bracket` (e.g. Valorant, CS2, Dota 2, Pokémon Unite):** Stage/round selector, **Team A vs Team B** series score, per-map scores from `game.mapPool`, optional player match stats, Edit/Delete, and standings recalculation.
- **Mass Placements Desk:** Bulk org -> auto-loaded game roster grid for backfilling past tournaments, plus **Sort by Rank**.
- **Organizations HQ (`/orgs/[id]`):** Multi-select competing games picker, grouped game rosters/players/creators bento cards, and creator search & linking.

---

## Vercel Deployment & Environment Variables

Deployment config lives in [`cms/vercel.json`](./vercel.json) (`framework: "nextjs"`, root workspace install `cd .. && npm install`, build `cd .. && npm --workspace=@esportstalks/cms run build`). Ensure **Include files outside the root directory in the Build Step** is enabled in Vercel Project Settings.

Required environment variables (see [`../.env.example`](../.env.example)):
- `DATABASE_URL` — Supabase PostgreSQL Transaction Pooler (`:6543`) URL
- `BACKEND_URL` — Deployed Hono backend URL (`https://esports-talks-website-backend.vercel.app`) for `/api/*` proxy rewrites in [`next.config.ts`](./next.config.ts)
- `CMS_SUPER_ADMIN_EMAIL` — Bootstrap Super Admin email (e.g. `admin@esportstalks.in`)
- `CMS_ADMIN_PASSWORD` — Fallback master password for accounts without a per-user password
- `CMS_SESSION_SECRET` — Long random HMAC secret (required in production)
- `FRONTEND_URL` & `NEXT_PUBLIC_SITE_URL` — Public site URL for **"View site"** & On-Demand ISR revalidation
- `REVALIDATE_SECRET` — Shared secret matching the frontend `/api/revalidate` endpoint
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` — Cloudflare R2 credentials

---

## Local Scripts

Run from the repository root (`EsportsTalks/`):

```bash
npm run dev:cms                                 # Start CMS on http://localhost:3001
npm --workspace=@esportstalks/cms run typecheck # Run TypeScript check
npm --workspace=@esportstalks/cms run lint      # Run ESLint check
npm --workspace=@esportstalks/cms run build     # Build CMS production bundle
```
