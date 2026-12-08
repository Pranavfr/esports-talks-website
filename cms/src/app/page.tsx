import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  isDatabaseConfigured,
  isR2Configured,
  isSupabaseStorageConfigured,
  getPublishedArticles,
  listGamesAll,
  listOrgsWithDetails,
  listPlayersFull,
  listTournamentsFull,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'

export const dynamic = 'force-dynamic'

export default async function CmsDashboardPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const [articles, tournaments, games, orgs, players] = await Promise.all([
    getPublishedArticles(),
    listTournamentsFull(),
    listGamesAll(),
    listOrgsWithDetails(),
    listPlayersFull(),
  ])

  const dbConnected = isDatabaseConfigured()
  const r2Connected = isR2Configured()
  const supabaseStorageConnected = isSupabaseStorageConfigured()

  return (
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-white">
            CMS Command Dashboard
          </h1>
          <p className="mt-1 text-xs text-purple-200/70">
            Signed in as <span className="font-bold text-white">{actor.displayName}</span>{' '}
            ({actor.role.replace('_', ' ')}). Manage every game, org, player,
            tournament, and page with proof &amp; validation.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-purple-500/20 bg-[#100822] p-4">
            <p className="text-xs font-bold uppercase text-purple-300/70">
              PostgreSQL Database
            </p>
            <p
              className={`mt-1 text-sm font-bold ${
                dbConnected ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {dbConnected
                ? 'Connected (Live Supabase Postgres)'
                : 'Demo Mode (Add DATABASE_URL in .env to persist writes)'}
            </p>
          </div>
          <div className="rounded-2xl border border-purple-500/20 bg-[#100822] p-4">
            <p className="text-xs font-bold uppercase text-purple-300/70">
              Media Storage CDN
            </p>
            <p
              className={`mt-1 text-sm font-bold ${
                r2Connected || supabaseStorageConnected
                  ? 'text-emerald-400'
                  : 'text-amber-300'
              }`}
            >
              {r2Connected
                ? 'Connected (Cloudflare R2 Zero-Egress)'
                : supabaseStorageConnected
                  ? 'Connected (Supabase Storage — Bucket: media)'
                  : 'Local Inline Fallback'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[
            { label: 'Games', count: games.length, href: '/games' },
            { label: 'Organizations', count: orgs.length, href: '/orgs' },
            { label: 'Players', count: players.length, href: '/players' },
            { label: 'Tournaments', count: tournaments.length, href: '/tournaments' },
            { label: 'Articles', count: articles.length, href: '/news' },
          ].map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              className="rounded-2xl border border-purple-500/20 bg-[#100822] p-5 transition hover:border-purple-400/50"
            >
              <p className="text-xs font-semibold text-purple-300/70">
                {stat.label}
              </p>
              <p className="mt-2 font-mono text-3xl font-black text-white">
                {stat.count}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </CmsShell>
  )
}
