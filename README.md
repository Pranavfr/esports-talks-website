# EsportsTalks v2.0

India-first, global-ready esports news, live points tables, power rankings, rostermania transfers, and wiki platform.

## Architecture

- [`frontend/`](./frontend) — Public platform (`www.esportstalks.in`) on **Next.js 16.5.1** + React 19 + Tailwind CSS v4 (ISR + On-Demand Revalidation, `output: "standalone"`).
- [`cms/`](./cms) — Dedicated Admin & Content Management Portal (`admin.esportstalks.in`) on **Next.js 16.5.1** for managing every page, section, image, match, tournament, roster, transfer, ranking, and article without touching code.
- [`backend/`](./backend) — Shared PostgreSQL (**Drizzle ORM** + Supabase), **Cloudflare R2** zero-egress media storage client, BR/Bracket scoring & ranking engines, and **Hono** worker API.

## Deployments & Links

- **CMS Portal (Login):** https://esports-talks-website-cms.vercel.app/login
- **CMS Dashboard:** https://esports-talks-website-cms.vercel.app/
- **CMS Documentation & Route Directory:** [`cms/README.md`](./cms/README.md)
- **Backend API Root:** https://esports-talks-website-backend.vercel.app/
- **Backend Health Check:** https://esports-talks-website-backend.vercel.app/health
- **Backend Documentation:** [`backend/README.md`](./backend/README.md)
- **Public Site (Main):** https://www.esportstalks.in/
- **Public Directories (`frontend`):** `/orgs`, `/orgs/[slug]`, `/creators`, `/players`, `/[game]`
- **GitHub (`dev` branch):** https://github.com/Pranavfr/esports-talks-website/tree/dev

## Quick Start

```bash
# 1. Install all workspace dependencies
npm install

# 2. Copy env template (optional: works in built-in demo mode without DB)
cp .env.example .env

# 3. Push schema & seed PostgreSQL (when DATABASE_URL is configured)
npm run db:push
npm run db:seed

# 4. Run apps in separate terminals
npm run dev:frontend   # http://localhost:3000
npm run dev:cms        # http://localhost:3001
npm run dev:backend    # http://localhost:4000
```
