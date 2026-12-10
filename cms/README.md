# EsportsTalks CMS Studio (`@esportstalks/cms`)

Dedicated Admin & Content Management Portal for EsportsTalks v2.0 built on **Next.js 16.5.1** + **React 19** + **Tailwind CSS v4** (`output: "standalone"`). Every game title, game codex item, organization, multi-region division, player career ledger, creator, transfer, tournament, match scorecard, power ranking, pitch application, site banner, and team member is managed here without touching code.

---

## Live Deployments & Related Docs

- **Live CMS Login:** https://esports-talks-website-cms.vercel.app/login
- **Live CMS Dashboard:** https://esports-talks-website-cms.vercel.app/
- **Backend API Root:** https://esports-talks-website-backend.vercel.app/
- **Backend Health Check:** https://esports-talks-website-backend.vercel.app/health
- **Public Main Website:** https://www.esportstalks.in/
- **Public Contributor Pitch Form:** https://www.esportstalks.in/contribute
- **GitHub (`dev` branch):** https://github.com/Pranavfr/esports-talks-website/tree/dev
- **Monorepo Root Docs:** [`../README.md`](../README.md)
- **Backend Docs & API Reference:** [`../backend/README.md`](../backend/README.md)

---

## Complete CMS Sections & Routes

Every page includes a collapsible top **`How to use`** guide (`PageGuideBanner` in [`src/components/page-guide-banner.tsx`](./src/components/page-guide-banner.tsx)) explaining step-by-step usage, rules, and pro tips for editors.

| Route | Section | Purpose |
| :--- | :--- | :--- |
| `/login` | Sign In Gate | Email + password login (`CMS_SUPER_ADMIN_EMAIL` / `CMS_ADMIN_PASSWORD` or `admin_users` scrypt password hashes). |
| `/` | Dashboard | Live entity counters across Games, Orgs, Players, Tournaments, News, Pending Reviews, and quick jump actions. |
| `/news` | Newsroom | Create/edit esports articles, transfer reports, cover images, tags, Editor's Pick flags, status (`draft`/`pending_review`/`scheduled`/`published`). |
| `/media` | Media Library | Upload images directly to **Cloudflare R2** (`cdn.esportstalks.in`) with custom filename support on upload/browse (`MediaLibraryModal`), rename (`PATCH /api/media`), or delete stored assets. Entity forms also support multi-photo **Galleries** (`GalleryUploadField`). |
| `/tournaments` | Tournaments & Match Desk | Create Past, Live, or Upcoming tournaments with custom tiers, prize pools, dates, venues, and **Tournament Logo URLs**. Filter by Game, Tier, Status, and view/restore Archived items. |
| `/tournaments/[id]` | Mass Tournament Desk | Full Edit Details bar (Logo URL, Tier, Status, Dates), add/remove competing Organizations (auto-loads players in that game), live BR Lobby / Series Match Scorer, auto-standings recalculation, and 1-click Mass Placement + Player Kills ledger. Lock/unlock verified tournaments. |
| `/players` | Players & Career Lab Directory | Search by IGN, real name, or org; filter by Game; view Org Logo badges on player cards; edit roles scoped dynamically to the selected game's `rolesSchema`; create single players with verified baseline finishes + proof URL, or bulk-import via CSV/Sheets; manage Archived bin. |
| `/players/[id]` | Player Profile & Career Lab | Full player bio, socials, verification lock, **Execute Roster Move** modal with org search & proof URL, manual historical Team/Org Tenures, and per-tournament kill/placement career records + verified baseline lifetime finishes. |
| `/orgs` | Organizations Directory | Manage esports organizations with duplicate warnings, **Region filter pills** & **Divide by Region** view, verification locks, CSV/Sheets **Bulk Import** (including pipe-separated founders/sponsors/aliases), and multi-game division creation on org setup. |
| `/orgs/[id]` | Organization Detail & Roster Manager | Canonical `/orgs/<slug>` routing (redirects UUID/shortCode links), Edit Org Info (Name, URL Slug, Short Tag, Region, Founders, CEO, HQ, Sponsors, Disbanded Year, Logo, Banner, Socials), add multi-region same-game divisions, quick-add competing games & auto-sync divisions from assigned players, **Add / Create & Sign Player directly inside the Org** (with `"Save & Add Another"`), and link Content Creators. |
| `/creators` | Creators & Streamers | Manage content creators and streamers with category/social handles, optional org attachment (supports independent creators outside orgs), and R2 avatar uploads. |
| `/codex` | Game Codex Manager | Build schema-driven game knowledge bases per game (e.g., Weapons, Vehicles, Throwables, Agents, Heroes, Items, Maps): apply category presets, customize attribute schemas & variant columns, duplicate items, CSV/JSON bulk import, and Spec Table auditing. |
| `/rankings` | Rankings & Streams | Publish ET Power Index snapshots (Teams & Players boards, rank deltas, points decay settings) and configure live YouTube/Twitch streams & viewer tracking. |
| `/transfers` | Rostermania Tracker | Execute Transfers, Loans, Benched moves, Retirements, and Free Agent signings via the interactive dialog (with Org Search, Proof URL, and Transfer Notes). |
| `/roster` | Roster Lookup | Cross-game roster overview displaying active lineups per game and organization. |
| `/reviews` | Review & Approval Queue | Inspect pending submissions created in Approval Mode (`require_approval = true`), verify attached proof/source URLs, and **Approve** (applies DB write immediately) or **Reject** with notes. |
| `/applications` | Contributor Inbox | Triage public applications submitted from `/contribute`, inspect requested access/games/orgs/proof links, **Shortlist / Decline**, or **Approve & Create Login** (1-click provisions the CMS user with chosen role, game scope, password, and copyable WhatsApp invite card). |
| `/team` | Team & Roles (RBAC) | Create and manage staff & contributor accounts: set login passwords, assign 1 of 11 roles, grant All Games or per-game scope, toggle Approval Mode, and apply per-user custom grants/revocations. |
| `/site` | Site & Home | Customize global branding, SEO metadata, announcement bar, navbar/footer links, and homepage section ordering. |
| `/pages` | Dynamic Pages Builder | Author Markdown pages (`/p/[slug]`) for rules, FAQs, privacy policies, and guides (`manage_pages` or `manage_site`). |
| `/games` | Games, Engines & Tiers | Register supported esports titles (`platformType`: `mobile`, `pc`, `console`, `cross_platform`) with **6 Game Format Engines**, custom role schemas, colors/logos, and manage Tournament Tiers (`S-Tier`, `A-Tier`, etc.) with point multipliers. |
| `/audit` | Audit Logs | Immutable audit trail recording actor email, action, entity type, and JSON before/after snapshots for every CMS change. |

---

## Role-Based Access Control (11 Roles)

Defined in [`../backend/src/services/rbac.ts`](../backend/src/services/rbac.ts):

| Role | Label | Default Scope & Responsibilities |
| :--- | :--- | :--- |
| `super_admin` | Super Admin | Full unrestricted access across all games, RBAC management, team provisioning, audit logs, verification locks, and destructive actions. |
| `team_coordinator` | Team Coordinator | Onboards and manages scoped staff (`contributor`, `tournament_scorer`, `rostermania_editor`, `media_curator`, `writer`), reviews pitches, handles games/orgs/players/tournaments; restricted from super-admin permissions (`manage_team` escalation, `view_audit`, `manage_site`). |
| `managing_editor` | Managing Editor | Oversees newsroom, review queue approvals, pitch applications, articles, pages, orgs, players, creators, tournaments, and codex. |
| `stats_lead` | Stats & Career Lead | Full command over Games, Orgs, Teams, Players, Career Tenures/Stats, Tournaments, Match Scoring, Rankings, Streams, Codex, and Reviews. |
| `game_reviewer` | Game Reviewer (QA) | Game-scoped lead who verifies submissions in the Review Queue, locks verified entities, and oversees accuracy for assigned games. |
| `game_editor` | Game Data Editor (Game-Scoped) | Creates/edits Games (if granted All Games), Codex entries, Organizations, Teams, Players, Creators, Transfers, and Tournaments within assigned game scope. |
| `tournament_scorer` | Tournament Scorer | Game-scoped match operator focused on Tournament brackets, BR Lobby scoring, Mass Placements, rankings, and live stream links. |
| `rostermania_editor` | Rostermania Editor | Game-scoped transfer desk manager maintaining player org switches, tenures, active statuses, and proof-backed Rostermania entries. |
| `media_curator` | Media Curator | Manages Cloudflare R2 uploads, logos, player portraits, tournament graphics, and media metadata. |
| `contributor` | Verified Contributor | Community editor operating in **Review Queue Mode (`require_approval`)** — edits go to `/reviews` with source URLs for Lead/Reviewer sign-off. |
| `writer` | News Writer | Creates and edits editorial news & tournament recaps in `/news` and uploads media assets. |

### Scoping & Protection Rules
- **Game Scope (`GAME_SCOPED_ROLES`):** `game_reviewer`, `game_editor`, `tournament_scorer`, `rostermania_editor`, and `contributor` are restricted to `assigned_game_ids` unless `all_games_access` is enabled.
- **Approval Mode (`require_approval`):** When active, writes are stored safely in `review_queue` until approved by an authorized Reviewer or Lead.
- **Verification Locks (`is_verified` / `is_locked`):** Super Admins and Reviewers can lock verified organizations, players, tournaments, and codex items against unapproved edits.
- **Archive & Restore:** Orgs, Players, Creators, Tournaments, and Codex items can be soft-archived and restored from the `Archived` drawer without data loss.

---

## Supported Game Format Engines

Every game selects 1 of 6 scoring engines ([`../backend/src/services/game-engines.ts`](../backend/src/services/game-engines.ts)):
1. **`battle_royale`** — Battle Royale (Lobby Points): match-by-match placement + finish totals (`BGMI`, `PUBG Mobile`, `Free Fire`, `Apex Legends`, etc.)
2. **`series_bracket`** — 5v5 Tactical Shooter (`BO1`–`BO7`): map scores & round differential (`Valorant`, `CS2`, `R6`, `CODM`, etc.)
3. **`moba_5v5`** — 5v5 MOBA Arena: series maps, draft/lanes (`MLBB`, `HoK`, `Dota 2`, `League of Legends`, `Pokemon Unite`, etc.)
4. **`team_match`** — Team Arena / Multiplayer (3v3–6v6)
5. **`solo_1v1`** — 1v1 Duel / Fighting / Sports (`Chess`, `EAFC`, `SF6`, `Tekken`, etc.)
6. **`league_points`** — Point Circuit / Race / Autobattler (`Trackmania`, `TFT`, etc.)

---

## Development & Environment

```bash
# Install dependencies from repository root
npm install

# Run CMS locally on http://localhost:3001
npm run dev:cms

# Typecheck & lint
npm --workspace=cms run typecheck
npm --workspace=cms run lint

# Production build
npm --workspace=cms run build
```

### Vercel Monorepo Setup (`cms/`)
- **Root Directory:** `cms`
- **Framework Preset:** Next.js (`output: "standalone"`)
- **Required Env Keys:** `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, `FRONTEND_URL`, `REVALIDATE_SECRET`, `CMS_SUPER_ADMIN_EMAIL`, `CMS_ADMIN_PASSWORD`, `CMS_SESSION_SECRET`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` (plus `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` if Supabase auth helpers are enabled). See [`../.env.example`](../.env.example).
