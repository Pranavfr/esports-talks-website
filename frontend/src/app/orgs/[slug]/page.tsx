import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import type { Metadata } from 'next'
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  ExternalLink,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react'
import { getPublicEntityCredits, getPublicOrgBySlug } from '@esportstalks/backend'
import { PhotoGallerySection } from '@/components/photo-gallery-section'
import { SocialPills } from '@/components/social-pills'
import { WikiCreditsBar } from '@/components/wiki-credits-bar'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const org = await getPublicOrgBySlug(slug)
  if (!org) return { title: 'Organization Not Found · EsportsTalks' }
  return {
    title: `${org.name} [${org.shortCode}] · Organizations · EsportsTalks`,
    description:
      org.bio ||
      `${org.name} (${org.shortCode}) rosters, players, creators, founders, and stats on EsportsTalks.`,
    alternates: { canonical: `/orgs/${org.slug}` },
  }
}

export default async function OrgProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const org = await getPublicOrgBySlug(slug)
  if (!org) notFound()
  if (slug !== org.slug) {
    permanentRedirect(`/orgs/${org.slug}`)
  }
  const credits = await getPublicEntityCredits('org', org.id)

  const teamGameIds = new Set(org.teams.map((t) => t.gameId))
  const teamIds = new Set(org.teams.map((t) => t.id))
  const unassignedPlayers = org.players.filter(
    (p) => !teamIds.has(p.currentTeamId ?? '') && !teamGameIds.has(p.gameId)
  )

  return (
    <div className="space-y-6">
      {/* Top Back Link */}
      <div className="flex items-center justify-between">
        <Link
          href="/orgs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-300/80 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All organizations</span>
        </Link>
      </div>

      {/* Hero Bento Card */}
      <section
        className="relative overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0E071D]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(168,85,247,0.035) 0px, rgba(168,85,247,0.035) 1px, transparent 1px, transparent 10px)',
        }}
      >
        {org.bannerUrl && (
          <div className="relative h-36 w-full overflow-hidden border-b border-purple-500/20 sm:h-48">
            <img
              src={org.bannerUrl}
              alt={`${org.name} banner`}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E071D] via-[#0E071D]/30 to-transparent" />
          </div>
        )}
        <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
          {org.logoUrl ? (
            <img
              src={org.logoUrl}
              alt={org.name}
              className="h-24 w-24 shrink-0 rounded-2xl border border-purple-500/30 bg-[#090414] object-cover shadow-lg shadow-purple-950/50"
            />
          ) : (
            <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-2xl border border-dashed border-purple-500/35 bg-[#090414] text-purple-300/60">
              <Building2 className="h-6 w-6" />
              <span className="mt-1 text-[10px] font-semibold">Team logo</span>
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {org.status}
              </span>
              <span className="rounded bg-purple-600/30 px-2 py-0.5 font-mono text-[10px] font-bold text-purple-200">
                {org.shortCode}
              </span>
              <span className="inline-flex items-center gap-1 text-purple-300/75">
                <MapPin className="h-3 w-3 text-purple-400" />
                {org.country} · {org.region}
              </span>
              <span className="rounded bg-white/5 px-2 py-0.5 font-mono text-[10px] font-semibold lowercase text-purple-300/75">
                /orgs/{org.slug}
              </span>
            </div>

            <h1 className="font-display text-3xl font-black uppercase tracking-tight text-white sm:text-5xl">
              {org.name}
            </h1>

            {(org.bio || org.aliases.length > 0) && (
              <div className="space-y-1">
                {org.bio && (
                  <p className="max-w-3xl text-xs leading-relaxed text-purple-100/80">
                    {org.bio}
                  </p>
                )}
                {org.aliases.length > 0 && (
                  <p className="text-[11px] text-purple-300/65">
                    Also known as: {org.aliases.join(', ')}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {org.websiteUrl && (
                <a
                  href={org.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-purple-600 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-purple-500"
                >
                  <span>Official website</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <SocialPills socials={org.socials} />
            </div>
          </div>
        </div>
      </section>

      {/* Organization Dossier KPI Strip */}
      <section className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
          Organization Dossier
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-xl border border-purple-500/20 bg-[#130826] px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
              Short Tag
            </p>
            <p className="mt-1 font-mono text-lg font-black text-white">
              {org.shortCode}
            </p>
          </div>
          <div className="rounded-xl border border-purple-500/20 bg-[#130826] px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
              Region
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-white">
              {org.country} ({org.region})
            </p>
          </div>
          <div className="rounded-xl border border-purple-500/20 bg-[#130826] px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
              Divisions
            </p>
            <p className="mt-1 font-mono text-lg font-black text-white">
              {org.teams.length}
            </p>
          </div>
          <div className="rounded-xl border border-purple-500/20 bg-[#130826] px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
              Active Players
            </p>
            <p className="mt-1 font-mono text-lg font-black text-white">
              {org.players.length}
            </p>
          </div>
          <div className="rounded-xl border border-purple-500/20 bg-[#130826] px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
              Creators &amp; Staff
            </p>
            <p className="mt-1 font-mono text-lg font-black text-white">
              {org.creators.length}
            </p>
          </div>
        </div>

        {(Boolean(org.founders?.length) ||
          Boolean(org.ceo) ||
          Boolean(org.headquarters) ||
          Boolean(org.foundedYear) ||
          Boolean(org.disbandedYear) ||
          Boolean(org.sponsors?.length)) && (
          <div className="grid grid-cols-1 gap-3 border-t border-purple-500/15 pt-3 sm:grid-cols-2 lg:grid-cols-3">
            {org.founders && org.founders.length > 0 && (
              <div className="rounded-xl border border-purple-500/20 bg-[#130826] px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                  Founders
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {org.founders.join(', ')}
                </p>
              </div>
            )}
            {org.ceo && (
              <div className="rounded-xl border border-purple-500/20 bg-[#130826] px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                  CEO / Management
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {org.ceo}
                </p>
              </div>
            )}
            {org.headquarters && (
              <div className="rounded-xl border border-purple-500/20 bg-[#130826] px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                  Headquarters
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {org.headquarters}
                </p>
              </div>
            )}
            {(org.foundedYear || org.disbandedYear) && (
              <div className="rounded-xl border border-purple-500/20 bg-[#130826] px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                  Timeline
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-white">
                  {org.foundedYear ? `Founded ${org.foundedYear}` : ''}
                  {org.foundedYear && org.disbandedYear ? ' · ' : ''}
                  {org.disbandedYear ? `Disbanded ${org.disbandedYear}` : ''}
                </p>
              </div>
            )}
            {org.sponsors && org.sponsors.length > 0 && (
              <div className="rounded-xl border border-purple-500/20 bg-[#130826] px-4 py-3 sm:col-span-2 lg:col-span-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                  Sponsors &amp; Partners
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {org.sponsors.map((sponsor) => (
                    <span
                      key={sponsor}
                      className="rounded-full border border-purple-500/30 bg-purple-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-purple-200"
                    >
                      {sponsor}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Active Divisions & Lineups 3-Col Bento Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-white">
            Active divisions &amp; lineups
          </h2>
          <span className="text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
            {org.teams.length} {org.teams.length === 1 ? 'DIVISION' : 'DIVISIONS'} · PR = POWER RATING
          </span>
        </div>

        {org.teams.length === 0 ? (
          <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-8 text-center text-sm text-purple-200/70">
            No active game divisions registered under {org.name} yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {org.teams.map((t) => {
              const hasMultipleSameGame =
                org.teams.filter((other) => other.gameId === t.gameId).length > 1
              const roster = org.players.filter((p) =>
                hasMultipleSameGame
                  ? p.currentTeamId === t.id
                  : p.currentTeamId === t.id ||
                    (!p.currentTeamId && p.gameId === t.gameId)
              )
              const hasRoster = roster.length > 0
              return (
                <div
                  key={t.id}
                  className={`flex h-full flex-col justify-between gap-4 rounded-2xl border p-5 transition ${
                    hasRoster
                      ? 'border-purple-400/60 bg-gradient-to-br from-[#1C0D3A] to-[#0D061B] shadow-md shadow-purple-950/40'
                      : 'border-purple-500/20 bg-[#0D061B] hover:border-purple-400/40'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-purple-600/30 px-2.5 py-0.5 text-[11px] font-bold text-purple-200">
                        {t.gameLogoUrl && (
                          <img
                            src={t.gameLogoUrl}
                            alt={t.gameName}
                            className="h-3.5 w-3.5 rounded object-cover"
                          />
                        )}
                        {t.gameName}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-purple-300/75">
                        {t.region} · PR {t.powerRating}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-bold text-white">
                      {hasMultipleSameGame ? `${t.gameFullName} (${t.region})` : t.gameFullName}
                    </h3>

                    {hasRoster && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {roster.map((p) => (
                          <Link
                            key={p.id}
                            href={`/${p.gameSlug}/players/${p.slug}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/30 bg-[#090414]/80 px-2 py-1 text-[11px] font-semibold text-purple-100 transition hover:border-purple-300 hover:text-white"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            <span>{p.ign}</span>
                            <span className="text-purple-300/70">· {p.role}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-purple-500/15 pt-3 text-xs">
                    <span className="truncate text-[11px] text-purple-200/65">
                      {hasRoster
                        ? `${roster.length} active ${roster.length === 1 ? 'player' : 'players'}`
                        : 'Lineup not announced'}
                    </span>
                    <Link
                      href={`/${t.gameSlug}/teams/${t.slug}`}
                      className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-purple-300 transition hover:text-white"
                    >
                      <span>Division page</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Unassigned Players if any */}
      {unassignedPlayers.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Users className="h-4 w-4 text-purple-400" />
            Additional Roster Players ({unassignedPlayers.length})
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {unassignedPlayers.map((p) => (
              <Link
                key={p.id}
                href={`/${p.gameSlug}/players/${p.slug}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-4 transition hover:border-purple-400/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {p.photoUrl ? (
                    <img
                      src={p.photoUrl}
                      alt={p.ign}
                      className="h-10 w-10 shrink-0 rounded-xl border border-purple-500/30 object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-950/70 font-display text-xs font-black text-purple-200">
                      {p.ign.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-white">
                      {p.ign}
                    </p>
                    <p className="truncate text-[11px] text-purple-200/70">
                      {p.gameName} · {p.role}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-purple-300">
                  {p.totalElims} elims
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Creators, Streamers & Talent */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Sparkles className="h-4 w-4 text-purple-400" />
            Creators, streamers &amp; talent
          </h2>
          <span className="text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
            {org.creators.length} SIGNED
          </span>
        </div>

        {org.creators.length === 0 ? (
          <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6 text-xs text-purple-200/70">
            No creators or streamers signed to {org.name} yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {org.creators.map((c) => (
              <div
                key={c.id}
                className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5"
              >
                <div className="flex items-start gap-3">
                  <Link
                    href={`/creators/${c.slug}`}
                    className="shrink-0 transition hover:opacity-90"
                  >
                    {c.photoUrl ? (
                      <img
                        src={c.photoUrl}
                        alt={c.name}
                        className="h-11 w-11 rounded-xl border border-purple-500/30 object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-950/70 font-display text-xs font-black text-purple-200">
                        {c.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-purple-600/25 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                        {c.category}
                      </span>
                      <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-purple-300/80">
                        {c.gameName}
                      </span>
                    </div>
                    <Link
                      href={`/creators/${c.slug}`}
                      className="mt-1 block truncate font-display text-base font-bold text-white transition hover:text-purple-300"
                    >
                      {c.name}
                    </Link>
                    <p className="truncate text-xs text-purple-200/65">
                      {c.realName ? `${c.realName} · ` : ''}
                      {c.nationality}
                    </p>
                  </div>
                </div>

                {c.bio && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-purple-100/75">
                    {c.bio}
                  </p>
                )}

                <SocialPills socials={c.socials} />
              </div>
            ))}
          </div>
        )}
      </section>

      <PhotoGallerySection
        title={`${org.name} Photo Gallery`}
        images={org.galleryUrls}
      />

      <WikiCreditsBar credits={credits} entityLabel="organization" />
    </div>
  )
}
