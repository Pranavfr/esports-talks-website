import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ShareButton } from '@/components/ui/ShareButton'
import {
  ArrowRight,
  Building2,
  Crown,
  ExternalLink,
  Gamepad2,
  Sparkles,
  Trophy,
  UserCheck,
} from 'lucide-react'
import { cachedCreatorBySlug, cachedEntityCredits } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { formatDateShort } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'
import { buildPageMetadata } from '@/lib/seo'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const creator = await cachedCreatorBySlug(slug)
  if (!creator) return { title: 'Creator not found' }

  const desc =
    creator.bio ||
    `${creator.name} is a ${creator.category}${creator.org ? ` with ${creator.org.name}` : ''}.`

  return buildPageMetadata({
    title: `${creator.name} — ${creator.category}`,
    description: desc,
    path: `/creators/${creator.slug}`,
    image: creator.photoUrl,
    type: 'profile',
  })
}

export default async function CreatorDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const creator = await cachedCreatorBySlug(slug)
  if (!creator) notFound()

  const credits = await cachedEntityCredits('org_creator', creator.id)

  const socialEntries = creator.socials
    ? Object.entries(creator.socials).filter(([, url]) => Boolean(url))
    : []

  return (
    <div className="min-h-screen w-full bg-[#07060B] pb-16 text-white">
      <div className="mx-auto w-full max-w-[1600px] px-3.5 py-5 sm:px-6 sm:py-6 lg:px-8">
        <div className="mb-4 [&_a]:text-[#C4B5FD] [&_a:hover]:text-white [&_span]:text-[#9CA3AF]">
          <Breadcrumbs
            items={[
              { label: 'Creators', href: '/creators' },
              { label: creator.name },
            ]}
          />
        </div>

        {/* HERO DOSSIER */}
        <section
          aria-label="Creator dossier"
          className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0B10] p-5 text-white sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C4B5FD]/60 to-transparent"
          />
        <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:items-center sm:text-left">
          <div className="relative h-36 w-36 shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#120926] shadow-xl sm:h-44 sm:w-44">
            <Media
              src={creator.photoUrl}
              alt={creator.name}
              fallbackText={creator.name}
              priority
              className="h-full w-full"
              imgClassName="h-full w-full object-cover object-top"
              rounded="none"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span className="rounded-md border border-[#C4B5FD]/30 bg-[#C4B5FD]/10 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#C4B5FD] uppercase">
                {creator.category}
              </span>
              <StatusPill status={creator.status} />
              {creator.game && (
                <Link
                  href={`/${creator.game.slug}`}
                  className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-[#15151A] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-zinc-200 uppercase transition hover:border-white/25 hover:text-white"
                >
                  <Gamepad2 className="h-3 w-3 text-[#C4B5FD]" aria-hidden="true" />
                  {creator.game.shortName}
                </Link>
              )}
            </div>

            <h1 className="mt-3 font-heading text-3xl font-black tracking-tight text-white uppercase sm:text-4xl lg:text-5xl">
              {creator.name}
            </h1>

            <p className="mt-1.5 text-sm text-white/75">
              {[creator.realName, creator.nationality].filter(Boolean).join(' · ')}
            </p>

            {(creator.org || creator.linkedPlayer || (creator.leadershipRoles && creator.leadershipRoles.length > 0)) && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                {creator.org && (
                  <Link
                    href={`/orgs/${creator.org.slug}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#C4B5FD]/30 bg-[#15151A] px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#C4A8FF] hover:bg-[#15151A]"
                  >
                    <Building2 className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
                    <span>{creator.org.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                  </Link>
                )}
                {creator.leadershipRoles?.map((lr) => (
                  <Link
                    key={`${lr.orgId}-${lr.role}`}
                    href={`/orgs/${lr.orgSlug}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/25 hover:text-white"
                  >
                    <Crown className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>
                      {lr.role} · {lr.orgName}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ))}
                {creator.linkedPlayer && (
                  <Link
                    href={playerProfileHref(
                      creator.linkedPlayer.gameSlug,
                      creator.linkedPlayer.slug
                    )}
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 transition hover:border-emerald-300 hover:bg-emerald-500/25 hover:text-white"
                  >
                    <Trophy className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    <span>
                      Pro Player · {creator.linkedPlayer.gameName} ({creator.linkedPlayer.role})
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}
            <div className="mt-4 flex justify-center sm:justify-start">
              <ShareButton title={creator.name} size="sm" />
            </div>
          </div>
        </div>
      </section>

      {/* MAIN GRID */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* About */}
          <section
            id="about"
            className="scroll-mt-24 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white sm:p-6"
          >
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Creator Profile
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold text-white sm:text-2xl">
              About
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
              {creator.bio || `${creator.name} is an esports ${creator.category}.`}
            </p>
          </section>

          {/* Channels */}
          <section
            id="channels"
            className="scroll-mt-24 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white sm:p-6"
          >
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Official Links
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold text-white sm:text-2xl">
              Channels & Socials
            </h2>

            {socialEntries.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2.5">
                {socialEntries.map(([platform, url]) => (
                  <a
                    key={platform}
                    href={url!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.05] px-4 py-2 text-sm font-semibold capitalize text-white transition hover:border-[#8E5CF6] hover:bg-[#15151A]"
                  >
                    <span>{platform}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-white/55">
                No social channels linked yet.
              </p>
            )}
          </section>

          {/* Career */}
          <section
            id="career"
            className="scroll-mt-24 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white sm:p-6"
          >
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Affiliation
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold text-white sm:text-2xl">
              Career & Tenure
            </h2>

            <div className="mt-4 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-4 sm:p-5">
              {creator.org ? (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Link
                      href={`/orgs/${creator.org.slug}`}
                      className="font-heading text-base font-bold text-white hover:text-[#C4A8FF]"
                    >
                      {creator.org.name}
                    </Link>
                    <p className="mt-0.5 text-xs capitalize text-white/65">
                      {creator.category}
                    </p>
                  </div>
                  <span className="inline-flex w-fit items-center rounded-lg border border-white/[0.08] bg-black/30 px-3 py-1 font-mono text-xs text-white/75">
                    {creator.joinedAt ? formatDateShort(creator.joinedAt) : '—'} –{' '}
                    {creator.leftAt ? formatDateShort(creator.leftAt) : 'Present'}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 text-sm text-white/70">
                  <Sparkles className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
                  <span>Independent creator</span>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white sm:p-6">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <UserCheck className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              <h2 className="font-mono text-xs font-bold tracking-[0.18em] text-[#C4A8FF] uppercase">
                Creator Dossier
              </h2>
            </div>

            <dl className="mt-3 divide-y divide-white/10 text-sm">
              {creator.realName && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-white/60">Real Name</dt>
                  <dd className="text-right font-medium text-white">
                    {creator.realName}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-white/60">Category</dt>
                <dd className="text-right font-semibold capitalize text-white">
                  {creator.category}
                </dd>
              </div>
              {creator.nationality && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-white/60">Nationality</dt>
                  <dd className="text-right font-medium text-white">
                    {creator.nationality}
                  </dd>
                </div>
              )}
              {creator.org && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-white/60">Organisation</dt>
                  <dd className="text-right font-semibold">
                    <Link
                      href={`/orgs/${creator.org.slug}`}
                      className="text-[#C4A8FF] hover:text-white hover:underline"
                    >
                      {creator.org.name}
                    </Link>
                  </dd>
                </div>
              )}
              {creator.game && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-white/60">Primary Game</dt>
                  <dd className="text-right font-semibold">
                    <Link
                      href={`/${creator.game.slug}`}
                      className="text-[#C4A8FF] hover:text-white hover:underline"
                    >
                      {creator.game.shortName}
                    </Link>
                  </dd>
                </div>
              )}
              {creator.joinedAt && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-white/60">Joined</dt>
                  <dd className="text-right font-medium text-white">
                    {formatDateShort(creator.joinedAt)}
                  </dd>
                </div>
              )}
              {creator.leftAt && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-white/60">Left</dt>
                  <dd className="text-right font-medium text-white">
                    {formatDateShort(creator.leftAt)}
                  </dd>
                </div>
              )}
              {creator.sourceUrl && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-white/60">Source</dt>
                  <dd className="text-right">
                    <a
                      href={creator.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#C4A8FF] hover:text-white hover:underline"
                    >
                      Reference
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </aside>
      </div>

      {credits.length > 0 && (
        <div className="mt-6">
          <CreditsBar credits={credits} />
        </div>
      )}
      </div>
    </div>
  )
}
