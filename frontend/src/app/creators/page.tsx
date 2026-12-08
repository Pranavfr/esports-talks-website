import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import { getPublicCreatorsList } from '@esportstalks/backend'
import { SocialPills } from '@/components/social-pills'

export const revalidate = 60

export default async function CreatorsDirectoryPage() {
  const creators = await getPublicCreatorsList()

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-purple-400">
          <Sparkles className="h-3.5 w-3.5" />
          Creators &amp; Broadcast Talent
        </span>
        <h1 className="mt-1 font-display text-3xl font-black text-white">
          Content Creators, Streamers &amp; Casters
        </h1>
        <p className="mt-1 text-sm text-purple-200/75">
          Org-signed and independent YouTubers, streamers, coaches, analysts,
          and casters across the esports ecosystem.
        </p>
      </div>

      {creators.length === 0 ? (
        <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-8 text-center text-sm text-purple-200/70">
          No creators added yet. Add creators in the CMS under Creators or any
          Organization.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {creators.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  {c.photoUrl ? (
                    <img
                      src={c.photoUrl}
                      alt={c.name}
                      className="h-14 w-14 rounded-xl border border-purple-500/25 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-purple-950/60 font-display text-base font-black text-purple-300">
                      {c.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-purple-600/30 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                        {c.category}
                      </span>
                      <span className="rounded bg-purple-950/60 px-2 py-0.5 text-[10px] font-semibold uppercase text-purple-300">
                        {c.status}
                      </span>
                    </div>
                    <h2 className="mt-1 truncate font-display text-lg font-bold text-white">
                      {c.name}
                    </h2>
                    <p className="text-xs text-purple-200/75">
                      {c.orgSlug ? (
                        <Link
                          href={`/orgs/${c.orgSlug}`}
                          className="font-semibold text-purple-300 hover:underline"
                        >
                          {c.orgName} [{c.orgShortCode}]
                        </Link>
                      ) : (
                        'Independent'
                      )}{' '}
                      · {c.gameName} · {c.nationality}
                    </p>
                  </div>
                </div>

                {c.bio && (
                  <p className="line-clamp-3 text-xs leading-relaxed text-purple-100/75">
                    {c.bio}
                  </p>
                )}
              </div>

              <SocialPills socials={c.socials} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
