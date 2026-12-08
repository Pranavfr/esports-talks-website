import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Building2, ExternalLink, Sparkles } from 'lucide-react'
import { getPublicOrgBySlug } from '@esportstalks/backend'
import { SocialPills } from '@/components/social-pills'

export const revalidate = 60

export default async function OrgProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const org = await getPublicOrgBySlug(slug)
  if (!org) notFound()

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            {org.logoUrl ? (
              <img
                src={org.logoUrl}
                alt={org.name}
                className="h-16 w-16 rounded-2xl border border-purple-500/30 bg-black/40 object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-purple-500/30 bg-purple-950/50 text-purple-300">
                <Building2 className="h-7 w-7" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-bold text-purple-300">
                  [{org.shortCode}]
                </span>
                <span className="text-purple-200/70">
                  {org.country} ({org.region})
                </span>
                {org.foundedYear && (
                  <span className="text-purple-200/70">
                    · Est. {org.foundedYear}
                  </span>
                )}
                <span className="rounded bg-purple-600/30 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-100">
                  {org.status}
                </span>
              </div>
              <h1 className="mt-1 font-display text-3xl font-black text-white">
                {org.name}
              </h1>
              {org.aliases.length > 0 && (
                <p className="mt-1 text-xs text-purple-300/70">
                  Former / Alternate Names: {org.aliases.join(', ')}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <SocialPills socials={org.socials} />
            {org.websiteUrl && (
              <a
                href={org.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-purple-300 hover:text-white"
              >
                Official Website <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>

        {org.bio && (
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-purple-100/80">
            {org.bio}
          </p>
        )}
      </div>

      {/* Multi-Game Rosters */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-white">
          Competitive Rosters ({org.teams.length})
        </h2>
        {org.teams.length === 0 ? (
          <p className="text-sm text-purple-200/70">
            No game teams registered under this organization yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {org.teams.map((t) => (
              <Link
                key={t.id}
                href={`/${t.gameSlug}/teams/${t.slug}`}
                className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-4 transition hover:border-purple-400/60"
              >
                <span className="rounded bg-purple-600/30 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                  {t.gameName}
                </span>
                <p className="mt-2 font-display text-lg font-bold text-white">
                  {t.name} [{t.tag}]
                </p>
                <p className="mt-1 text-xs text-purple-300/75">
                  Power Rating: {t.powerRating}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Active Players Across All Games */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-white">
          Players Under {org.name} ({org.players.length})
        </h2>
        {org.players.length === 0 ? (
          <p className="text-sm text-purple-200/70">
            No players signed to this organization yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {org.players.map((p) => (
              <Link
                key={p.id}
                href={`/${p.gameSlug}/players/${p.slug}`}
                className="flex items-center gap-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-4 transition hover:border-purple-400/50"
              >
                {p.photoUrl ? (
                  <img
                    src={p.photoUrl}
                    alt={p.ign}
                    className="h-12 w-12 rounded-xl border border-purple-500/25 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-950/60 font-display text-sm font-black text-purple-300">
                    {p.ign.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase text-purple-400">
                    {p.gameName} · {p.role}
                  </p>
                  <p className="truncate font-display text-base font-bold text-white">
                    {p.ign}
                  </p>
                  <p className="font-mono text-xs text-purple-300">
                    {p.totalElims} elims · {p.matchesPlayed} matches
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Content Creators & Streamers */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
          <Sparkles className="h-5 w-5 text-purple-400" />
          Content Creators, Streamers &amp; Talent ({org.creators.length})
        </h2>
        {org.creators.length === 0 ? (
          <p className="text-sm text-purple-200/70">
            No content creators linked to {org.name} yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {org.creators.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-4"
              >
                <div className="flex items-start gap-3">
                  {c.photoUrl ? (
                    <img
                      src={c.photoUrl}
                      alt={c.name}
                      className="h-12 w-12 rounded-xl border border-purple-500/25 object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-950/60 font-display text-sm font-black text-purple-300">
                      {c.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <span className="rounded bg-purple-600/30 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                      {c.category} · {c.status}
                    </span>
                    <h3 className="mt-1 font-display text-base font-bold text-white">
                      {c.name}
                    </h3>
                    <p className="text-xs text-purple-200/70">
                      {c.gameName} · {c.nationality}
                    </p>
                  </div>
                </div>
                {c.bio && (
                  <p className="line-clamp-2 text-xs text-purple-100/75">
                    {c.bio}
                  </p>
                )}
                <SocialPills socials={c.socials} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
