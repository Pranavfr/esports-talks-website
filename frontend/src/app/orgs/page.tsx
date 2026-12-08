import Link from 'next/link'
import { Building2, Sparkles, Users } from 'lucide-react'
import { getPublicOrgsList } from '@esportstalks/backend'

export const revalidate = 60

export default async function OrgsDirectoryPage() {
  const orgs = await getPublicOrgsList()

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6">
        <span className="text-xs font-bold uppercase tracking-widest text-purple-400">
          Organizations Registry
        </span>
        <h1 className="mt-1 font-display text-3xl font-black text-white">
          Esports Organizations
        </h1>
        <p className="mt-1 text-sm text-purple-200/75">
          Explore India &amp; global esports organizations, active rosters
          across titles, rebrand aliases, and signed content creators.
        </p>
      </div>

      {orgs.length === 0 ? (
        <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-8 text-center text-sm text-purple-200/70">
          No organizations published yet. Add organizations inside the CMS.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {orgs.map((o) => (
            <Link
              key={o.id}
              href={`/orgs/${o.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:border-purple-400/60"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {o.logoUrl ? (
                      <img
                        src={o.logoUrl}
                        alt={o.name}
                        className="h-12 w-12 rounded-xl border border-purple-500/25 bg-black/40 object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-purple-500/25 bg-purple-950/50 text-purple-300">
                        <Building2 className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <span className="font-mono text-[11px] font-bold text-purple-400">
                        [{o.shortCode}] · {o.region}
                      </span>
                      <h2 className="font-display text-lg font-bold text-white group-hover:text-purple-300">
                        {o.name}
                      </h2>
                    </div>
                  </div>
                  <span className="rounded bg-purple-600/25 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                    {o.status}
                  </span>
                </div>

                {o.bio && (
                  <p className="mt-3 line-clamp-2 text-xs text-purple-200/70">
                    {o.bio}
                  </p>
                )}

                {o.aliases.length > 0 && (
                  <p className="mt-2 text-[11px] text-purple-300/60">
                    Also known as: {o.aliases.join(', ')}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center gap-4 border-t border-purple-500/15 pt-3 text-xs text-purple-200/80">
                <span>{o.teamsCount} Teams</span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-purple-400" />
                  {o.playersCount} Players
                </span>
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                  {o.creatorsCount} Creators
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
