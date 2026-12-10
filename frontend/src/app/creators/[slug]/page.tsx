import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeft,
  Building2,
  Calendar,
  ChevronRight,
  ExternalLink,
  Gamepad2,
  MapPin,
  Sparkles,
  User,
} from 'lucide-react'
import { getPublicCreatorBySlug, type SocialProfiles } from '@esportstalks/backend'
import { PhotoGallerySection } from '@/components/photo-gallery-section'
import { SocialPlatformIcon } from '@/components/social-pills'

export const revalidate = 60

const SOCIAL_PLATFORMS: Array<{ key: keyof SocialProfiles; label: string }> = [
  { key: 'youtube', label: 'YouTube' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'x', label: 'X (Twitter)' },
  { key: 'twitch', label: 'Twitch' },
  { key: 'kick', label: 'Kick' },
  { key: 'liquipedia', label: 'Liquipedia' },
]

function formatDate(d: Date | string | null | undefined) {
  if (!d) return null
  const date = typeof d === 'string' ? new Date(d) : d
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function statusDotClass(status: string) {
  const s = status.toLowerCase()
  if (s === 'active') return 'bg-emerald-400 text-emerald-400'
  if (s === 'hiatus') return 'bg-amber-400 text-amber-400'
  return 'bg-purple-400/60 text-purple-300/80'
}

export default async function CreatorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const creator = await getPublicCreatorBySlug(slug)
  if (!creator) notFound()

  const activeSocials = SOCIAL_PLATFORMS.filter(({ key }) =>
    Boolean(creator.socials?.[key])
  )
  const joinedLabel = formatDate(creator.joinedAt)
  const leftLabel = formatDate(creator.leftAt)
  const tenureLabel = joinedLabel
    ? `${joinedLabel} → ${leftLabel ?? (creator.status === 'former' ? 'Former' : 'Present')}`
    : null

  const dotStyle = statusDotClass(creator.status)
  const [dotBg, textColor] = dotStyle.split(' ')

  return (
    <div className="space-y-6">
      {/* Top Back Link */}
      <div className="flex items-center justify-between">
        <Link
          href="/creators"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-300/80 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All creators</span>
        </Link>
      </div>

      {/* Hero Bento Card */}
      <section
        className="relative overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6 sm:p-8"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(168,85,247,0.035) 0px, rgba(168,85,247,0.035) 1px, transparent 1px, transparent 10px)',
        }}
      >
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          {creator.photoUrl ? (
            <img
              src={creator.photoUrl}
              alt={creator.name}
              className="h-24 w-24 shrink-0 rounded-2xl border border-purple-500/30 bg-[#090414] object-cover shadow-lg shadow-purple-950/50 sm:h-28 sm:w-28"
            />
          ) : (
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-purple-500/30 bg-purple-900/60 font-display text-2xl font-black text-purple-200 shadow-lg shadow-purple-950/50 sm:h-28 sm:w-28">
              {creator.name.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
              <span className={`inline-flex items-center gap-1.5 ${textColor}`}>
                <span className={`h-2 w-2 rounded-full ${dotBg}`} />
                {creator.status}
              </span>
              <span className="rounded bg-purple-600/30 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                {creator.category}
              </span>
              <span className="inline-flex items-center gap-1 text-purple-300/75">
                <MapPin className="h-3 w-3 text-purple-400" />
                {creator.nationality}
              </span>
            </div>

            <div>
              <h1 className="font-display text-3xl font-black uppercase tracking-tight text-white sm:text-5xl">
                {creator.name}
              </h1>
              {creator.realName && (
                <p className="mt-1 text-sm text-purple-200/75">
                  {creator.realName}
                </p>
              )}
            </div>

            {/* Org & Game Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {creator.org ? (
                <Link
                  href={`/orgs/${creator.org.slug}`}
                  className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-[#150B2B] px-3.5 py-1.5 text-xs font-semibold text-purple-100 transition hover:border-purple-400/70 hover:text-white"
                >
                  {creator.org.logoUrl ? (
                    <img
                      src={creator.org.logoUrl}
                      alt={creator.org.name}
                      className="h-4 w-4 rounded object-cover"
                    />
                  ) : (
                    <Building2 className="h-3.5 w-3.5 text-purple-300" />
                  )}
                  <span>
                    {creator.org.name} [{creator.org.shortCode}]
                  </span>
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-[#150B2B] px-3.5 py-1.5 text-xs font-semibold text-purple-200/80">
                  <User className="h-3.5 w-3.5 text-purple-400" />
                  Independent Creator
                </span>
              )}

              {creator.game ? (
                <Link
                  href={`/${creator.game.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-[#150B2B] px-3.5 py-1.5 text-xs font-semibold text-purple-100 transition hover:border-purple-400/70 hover:text-white"
                >
                  {creator.game.logoUrl ? (
                    <img
                      src={creator.game.logoUrl}
                      alt={creator.game.shortName}
                      className="h-4 w-4 rounded object-cover"
                    />
                  ) : (
                    <Gamepad2 className="h-3.5 w-3.5 text-purple-300" />
                  )}
                  <span>{creator.game.name}</span>
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-[#150B2B] px-3.5 py-1.5 text-xs font-semibold text-purple-200/80">
                  <Gamepad2 className="h-3.5 w-3.5 text-purple-400" />
                  All / Variety
                </span>
              )}

              {creator.sourceUrl && (
                <a
                  href={creator.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-[#150B2B] px-3.5 py-1.5 text-xs font-semibold text-purple-200 transition hover:border-purple-400/70 hover:text-white"
                >
                  <span>Source / Wiki</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Creator Dossier Grid */}
      <section className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 sm:p-6">
        <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
          Creator Dossier
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-purple-500/20 bg-[#080312] p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-purple-300/65">
              Category
            </p>
            <p className="mt-1.5 truncate font-display text-sm font-bold text-white">
              {creator.category}
            </p>
          </div>

          <div className="rounded-xl border border-purple-500/20 bg-[#080312] p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-purple-300/65">
              Nationality
            </p>
            <p className="mt-1.5 truncate font-display text-sm font-bold text-white">
              {creator.nationality}
            </p>
          </div>

          <div className="rounded-xl border border-purple-500/20 bg-[#080312] p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-purple-300/65">
              Status
            </p>
            <p className="mt-1.5 truncate font-display text-sm font-bold capitalize text-white">
              {creator.status}
            </p>
          </div>

          <div className="rounded-xl border border-purple-500/20 bg-[#080312] p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-purple-300/65">
              Primary Game
            </p>
            <p className="mt-1.5 truncate font-display text-sm font-bold text-white">
              {creator.game?.shortName ?? 'All / Variety'}
            </p>
          </div>

          <div className="rounded-xl border border-purple-500/20 bg-[#080312] p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-purple-300/65">
              Organization
            </p>
            <p className="mt-1.5 truncate font-display text-sm font-bold text-white">
              {creator.org ? creator.org.shortCode : 'Independent'}
            </p>
          </div>

          <div className="rounded-xl border border-purple-500/20 bg-[#080312] p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-purple-300/65">
              Social Channels
            </p>
            <p className="mt-1.5 font-display text-sm font-bold text-white">
              {activeSocials.length}
            </p>
          </div>
        </div>

        {tenureLabel && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-purple-500/15 bg-[#080312] px-4 py-2.5 text-xs text-purple-200/80">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-purple-400" />
            <span className="font-semibold text-purple-300/80">Tenure:</span>
            <span>{tenureLabel}</span>
          </div>
        )}
      </section>

      {/* Bio + Social Channels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6 lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-white">
            About {creator.name}
          </h2>
          {creator.bio ? (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-purple-100/85">
              {creator.bio}
            </p>
          ) : (
            <p className="mt-3 text-xs text-purple-200/60">
              No biography has been added for {creator.name} yet.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-white">
              Socials &amp; Channels
            </h2>
            <span className="text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
              {activeSocials.length} LINKED
            </span>
          </div>

          {activeSocials.length === 0 ? (
            <p className="mt-3 text-xs text-purple-200/60">
              No social profiles linked yet.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {activeSocials.map(({ key, label }) => {
                const url = creator.socials[key]!
                return (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-purple-500/20 bg-[#080312] px-4 py-3 text-xs transition hover:border-purple-400/60 hover:bg-[#140A29]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-purple-500/25 bg-[#120826]">
                        <SocialPlatformIcon platform={key} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-white">{label}</p>
                        <p className="truncate text-[11px] text-purple-300/65">
                          {url}
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-purple-300/70" />
                  </a>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* Affiliated Organization + Other Talent */}
      {creator.org && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Building2 className="h-4 w-4 text-purple-400" />
              Organization
            </h2>
            <Link
              href={`/orgs/${creator.org.slug}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-purple-300 hover:text-white"
            >
              <span>View org page</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <Link
            href={`/orgs/${creator.org.slug}`}
            className="flex items-center justify-between gap-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:border-purple-400/60 hover:bg-[#120826]"
          >
            <div className="flex min-w-0 items-center gap-4">
              {creator.org.logoUrl ? (
                <img
                  src={creator.org.logoUrl}
                  alt={creator.org.name}
                  className="h-14 w-14 shrink-0 rounded-xl border border-purple-500/30 bg-[#090414] object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-purple-900/70 font-display text-sm font-black text-purple-200">
                  {creator.org.shortCode}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-purple-600/30 px-2 py-0.5 font-mono text-[10px] font-bold text-purple-200">
                    {creator.org.shortCode}
                  </span>
                  <span className="text-[11px] uppercase tracking-wider text-purple-300/70">
                    {creator.org.country} · {creator.org.region}
                  </span>
                </div>
                <p className="mt-1 truncate font-display text-lg font-bold text-white">
                  {creator.org.name}
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-purple-300/60" />
          </Link>

          {creator.otherOrgCreators.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <Sparkles className="h-4 w-4 text-purple-400" />
                More Creators &amp; Talent at {creator.org.name}
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {creator.otherOrgCreators.map((other) => (
                  <Link
                    key={other.id}
                    href={`/creators/${other.slug}`}
                    className="flex items-center gap-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-4 transition hover:border-purple-400/60 hover:bg-[#120826]"
                  >
                    {other.photoUrl ? (
                      <img
                        src={other.photoUrl}
                        alt={other.name}
                        className="h-11 w-11 shrink-0 rounded-xl border border-purple-500/30 object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-900/70 font-display text-xs font-black text-purple-200">
                        {other.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold text-white">
                        {other.name}
                      </p>
                      <p className="truncate text-[11px] text-purple-200/70">
                        {other.category} · {other.nationality}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-purple-300/60" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <PhotoGallerySection
        title={`${creator.name} Photo Gallery`}
        images={creator.galleryUrls}
      />
    </div>
  )
}
