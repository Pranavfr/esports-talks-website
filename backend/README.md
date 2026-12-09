# EsportsTalks Backend API & Data Layer

Shared PostgreSQL (**Drizzle ORM** + Supabase), **Cloudflare R2** media client, RBAC & scrypt password authentication, Battle Royale / Series scoring engines, and the **Hono** serverless API (`backend/src/api/server.ts`).

---

## Live Links

- **API Root:** https://esports-talks-website-backend.vercel.app/
- **Health Check:** https://esports-talks-website-backend.vercel.app/health
- **Connected CMS:** https://esports-talks-website-cms.vercel.app/login
- **GitHub Source (`dev`):** https://github.com/Pranavfr/esports-talks-website/tree/dev/backend

---

## API Routes

### Public Endpoints (`/api/v1/*`)
- `GET /health` — Service, Postgres DB, and Cloudflare R2 status
- `GET /api/v1/shell` — Site settings, navigation items, and active games
- `GET /api/v1/articles` — Published newsroom articles (`?game=slug`)
- `GET /api/v1/tournaments` — Active & past tournaments (`?game=slug`)
- `GET /api/v1/teams` & `GET /api/v1/players` — Teams & players (`?game=slug`)
- `GET /api/v1/rankings` — Latest team rankings (`?game=slug`)
- `GET /api/v1/transfers` — Verified & rumored Rostermania moves (`?game=slug`)
- `GET /api/v1/live` — Live broadcast streams

### CMS Endpoints (`/api/*`)
Mounted via `cmsRoutes` (`src/api/routes/cms.ts`) and proxied cleanly from CMS `/api/:path*`.

---

## Vercel & Local Scripts

Vercel builds via [`vercel.json`](./vercel.json) (`tsc && node scripts/build-vercel.mjs`), bundling the Node ESM entrypoint into `api/index.mjs` with `public/` static output.

```bash
npm run dev:backend                                 # Start Hono server on http://localhost:4000
npm --workspace=@esportstalks/backend run typecheck # Run TypeScript check
npm --workspace=@esportstalks/backend run build     # Build tsc + Vercel ESM bundle
npm run db:push                                     # Push Drizzle schema to Supabase Postgres
```
