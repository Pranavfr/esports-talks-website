import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  Award,
  BadgeCheck,
  Calendar,
  ExternalLink,
  FileCheck2,
  Flame,
  Gamepad2,
  Globe2,
  Layers,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import { cachedContributorByHandle } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { formatDateShort } from '@/lib/format'

export const revalidate = 300

const LEVELS = [
  { level: 1, title: 'Rookie', min: 0, max: 25, color: 'from-slate-400 to-slate-300', ring: 'border-slate-400/60' },
  { level: 2, title: 'Scout', min: 25, max: 100, color: 'from-sky-400 to-cyan-300', ring: 'border-sky-400/65' },
  { level: 3, title: 'Analyst', min: 100, max: 300, color: 'from-emerald-400 to-teal-300', ring: 'border-emerald-400/65' },
  { level: 4, title: 'Veteran', min: 300, max: 800, color: 'from-[#8E5CF6] to-fuchsia-400', ring: 'border-[#8E5CF6]/75' },
  { level: 5, title: 'Legend', min: 800, max: 2000, color: 'from-amber-400 to-orange-400', ring: 'border-amber-400/80' },
  { level: 6, title: 'Mythic', min: 2000, max: 5000, color: 'from-rose-400 via-fuchsia-400 to-amber-300', ring: 'border-fuchsia-400/85' },
] as const

function getContributorLevel(totalEdits: number) {
  let current: (typeof LEVELS)[number] = LEVELS[0]
  for (const lvl of LEVELS) {
    if (totalEdits >= lvl.min) current = lvl
  }
  const span = Math.max(1, current.max - current.min)
  const pct =
    current.level === 6
      ? 100
      : Math.min(100, Math.max(4, Math.round(((totalEdits - current.min) / span) * 100)))
  const nextAt = current.level === 6 ? null : current.max
  return { ...current, pct, nextAt }
}

const SOCIAL_LABELS: Record<string, string> = {
  x: 'X (Twitter)',
  instagram: 'Instagram',
  youtube: 'YouTube',
  twitch: 'Twitch',
  kick: 'Kick',
  discord: 'Discord',
  website: 'Website',
}

const SOCIAL_ICONS: Record<string, string> = {
  x: '/social-icons/x.svg',
  instagram: '/social-icons/instagram.svg',
  youtube: '/social-icons/youtube.svg',
  twitch: '/social-icons/twitch.svg',
  kick: '/social-icons/kick.svg',
}

const BREAKDOWN_META = [
  { key: 'players', label: 'Players', bar: 'bg-[#8E5CF6]' },
  { key: 'orgs', label: 'Orgs & Teams', bar: 'bg-sky-400' },
  { key: 'tournaments', label: 'Tournaments', bar: 'bg-amber-400' },
  { key: 'codex', label: 'Game Codex', bar: 'bg-emerald-400' },
  { key: 'transfers', label: 'Rostermania', bar: 'bg-rose-400' },
  { key: 'articles', label: 'Articles', bar: 'bg-fuchsia-400' },
] as const

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const contributor = await cachedContributorByHandle(slug)
  if (!contributor) return { title: 'Contributor not found' }

  return {
    title: `@${contributor.handle} — Contributor`,
    description: `${contributor.displayName} has ${contributor.totalEdits} credits on EsportsTalks.`,
  }
}

export default async function ContributorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const contributor = await cachedContributorByHandle(slug)
  if (!contributor) notFound()

  const pagesCount = new Set(contributor.recentActivity.map((a) => a.label)).size
  const lvl = getContributorLevel(contributor.totalEdits)

  const socialEntries = Object.entries(contributor.socials ?? {}).filter(
    ([, v]) => typeof v === 'string' && v.trim().length > 0
  )
  if (socialEntries.length === 0 && contributor.socialOrPortfolioUrl) {
    socialEntries.push(['website', contributor.socialOrPortfolioUrl])
  }

  const breakdownSum = Math.max(
    1,
    Object.values(contributor.breakdown ?? {}).reduce((a, b) => a + (Number(b) || 0), 0)
  )

  const badges = [
    contributor.totalEdits >= 1 && {
      label: 'First Credit',
      tone: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
      icon: Sparkles,
    },
    contributor.totalEdits >= 50 && {
      label: '50+ Edits',
      tone: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
      icon: Zap,
    },
    contributor.totalEdits >= 250 && {
      label: '250+ Core Editor',
      tone: 'border-[#8E5CF6]/45 bg-[#5B2FA3]/30 text-[#E6D6FF]',
      icon: Flame,
    },
    contributor.totalEdits >= 1000 && {
      label: '1K+ Power Contributor',
      tone: 'border-amber-400/45 bg-amber-500/20 text-amber-200',
      icon: Trophy,
    },
    contributor.allGamesAccess && {
      label: 'All-Games Access',
      tone: 'border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200',
      icon: Globe2,
    },
    socialEntries.length > 0 && {
      label: 'Verified Socials',
      tone: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200',
      icon: Shield,
    },
  ].filter(Boolean) as { label: string; tone: string; icon: typeof Sparkles }[]

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 py-8 sm:px-6">
      <PageBackdrop src="/Moody Purple Esports Arena Background.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: 'Contributors', href: '/contributors' },
            { label: `@${contributor.handle}` },
          ]}
        />
      </div>

      {/* DISCORD-LEVEL PROFILE CARD */}
      <section
        aria-label="Contributor profile"
        className="overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/85 text-white shadow-2xl backdrop-blur-xl"
      >
        {/* Banner */}
        <div className="relative h-28 w-full overflow-hidden bg-gradient-to-r from-[#26114F] via-[#5B2FA3] to-[#190D33] sm:h-36">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_20%_40%,rgba(196,168,255,0.35),transparent_55%),radial-gradient(circle_at_85%_30%,rgba(236,72,153,0.22),transparent_50%)]"
          />
          <div className="absolute top-3.5 right-4 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-white uppercase backdrop-blur-md">
              <BadgeCheck className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              Verified Contributor
            </span>
          </div>
        </div>

        {/* Profile Body */}
        <div className="px-5 pb-6 sm:px-8 sm:pb-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            {/* Avatar overlapping banner + Identity */}
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end">
              <div className="relative -mt-14 shrink-0 sm:-mt-16">
                <div
                  className={`h-24 w-24 overflow-hidden rounded-full border-4 bg-[#120926] shadow-2xl ring-4 ring-[#0B0814] sm:h-28 sm:w-28 ${lvl.ring}`}
                >
                  <Media
                    src={contributor.avatarUrl}
                    alt={contributor.displayName}
                    fallbackText={contributor.displayName}
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover"
                    rounded="none"
                  />
                </div>
                <span
                  title="Verified Active Contributor"
                  className="absolute right-1 bottom-1 flex h-6 w-6 items-center justify-center rounded-full border-4 border-[#0B0814] bg-emerald-400"
                />
              </div>

              <div className="min-w-0 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
                    <Award className="h-3 w-3" aria-hidden="true" />
                    {contributor.roleLabel}
                  </span>
                  <span className="rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 uppercase">
                    LV.{lvl.level} · {lvl.title}
                  </span>
                </div>

                <h1 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  @{contributor.handle}
                </h1>
                <p className="mt-0.5 text-sm text-white/65">
                  {contributor.displayName} · {contributor.country}
                </p>
              </div>
            </div>

            {/* KPI Cluster */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:w-[390px] lg:shrink-0">
              <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3 text-center">
                <Award className="mx-auto h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
                <p className="mt-1 font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
                  Credits
                </p>
                <p className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-white sm:text-2xl">
                  {contributor.totalEdits.toLocaleString()}
                </p>
              </div>
              <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3 text-center">
                <Layers className="mx-auto h-4 w-4 text-emerald-300" aria-hidden="true" />
                <p className="mt-1 font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
                  Pages
                </p>
                <p className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-white sm:text-2xl">
                  {pagesCount}
                </p>
              </div>
              <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3 text-center">
                <Calendar className="mx-auto h-4 w-4 text-amber-300" aria-hidden="true" />
                <p className="mt-1 font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
                  Last Active
                </p>
                <p className="mt-1 font-heading text-xs font-bold text-white sm:text-sm">
                  {formatDateShort(contributor.lastActiveAt) ?? '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Bio */}
          {contributor.bio && (
            <p className="mt-5 max-w-3xl rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm leading-relaxed text-white/85">
              {contributor.bio}
            </p>
          )}

          {/* XP / Level Progress Bar */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span className="font-bold text-white">
                Contributor Rank: <span className="text-[#C4A8FF]">{lvl.title}</span> (Level {lvl.level})
              </span>
              <span className="text-white/60 tabular-nums">
                {lvl.nextAt
                  ? `${contributor.totalEdits.toLocaleString()} / ${lvl.nextAt.toLocaleString()} credits to next rank`
                  : `${contributor.totalEdits.toLocaleString()} credits · MAX RANK`}
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${lvl.color} transition-all`}
                style={{ width: `${lvl.pct}%` }}
              />
            </div>
          </div>

          {/* Badges + Games Row */}
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Milestone Badges */}
            {badges.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="mb-2.5 font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
                  Badges &amp; Milestones
                </p>
                <div className="flex flex-wrap gap-2">
                  {badges.map((b) => {
                    const Icon = b.icon
                    return (
                      <span
                        key={b.label}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${b.tone}`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {b.label}
                      </span>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Game Specializations */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="mb-2.5 flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
                <Gamepad2 className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                Games Covered
              </p>
              <div className="flex flex-wrap gap-2">
                {contributor.allGamesAccess ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8E5CF6]/45 bg-[#5B2FA3]/30 px-3 py-1 text-xs font-bold text-[#E6D6FF]">
                    <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                    All Esports Titles
                  </span>
                ) : contributor.games.length > 0 ? (
                  contributor.games.map((g) => (
                    <Link
                      key={g.id}
                      href={`/${g.slug}`}
                      prefetch={false}
                      className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-xs font-bold text-white transition hover:border-[#8E5CF6] hover:bg-[#5B2FA3]/40"
                    >
                      {g.shortName || g.name}
                    </Link>
                  ))
                ) : (
                  <span className="text-xs text-white/55">Community Contributor</span>
                )}
              </div>
            </div>
          </div>

          {/* Connected Socials (Discord-style cards) */}
          {socialEntries.length > 0 && (
            <div className="mt-5">
              <p className="mb-2.5 font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
                Connections
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {socialEntries.map(([key, value]) => {
                  const isUrl = /^https?:\/\//i.test(value)
                  const label = SOCIAL_LABELS[key] ?? key
                  const iconPath = SOCIAL_ICONS[key]
                  const inner = (
                    <>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06]">
                          {iconPath ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={iconPath} alt="" className="h-4 w-4 object-contain" />
                          ) : (
                            <ExternalLink className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white">{label}</p>
                          <p className="truncate font-mono text-[11px] text-white/55">
                            {value.replace(/^https?:\/\/(www\.)?/i, '')}
                          </p>
                        </div>
                      </div>
                      {isUrl && <ExternalLink className="h-3.5 w-3.5 shrink-0 text-white/45" aria-hidden="true" />}
                    </>
                  )
                  return isUrl ? (
                    <a
                      key={key}
                      href={value}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 transition hover:border-[#8E5CF6] hover:bg-[#5B2FA3]/25"
                    >
                      {inner}
                    </a>
                  ) : (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5"
                    >
                      {inner}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Contribution Breakdown Bars */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
            <p className="mb-3 font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
              Contribution Breakdown
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {BREAKDOWN_META.map((item) => {
                const count = Number(contributor.breakdown?.[item.key] ?? 0)
                const pct = Math.round((count / breakdownSum) * 100)
                return (
                  <div key={item.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white/80">{item.label}</span>
                      <span className="font-mono font-bold tabular-nums text-white">
                        {count} <span className="text-white/45">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full ${item.bar}`}
                        style={{ width: `${Math.max(count > 0 ? 4 : 0, pct)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* PORTFOLIO */}
      <section
        id="portfolio"
        className="scroll-mt-24 rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white backdrop-blur-xl sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Edit History
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold text-white sm:text-2xl">
              Contribution Portfolio
            </h2>
          </div>
          <Link
            href="/contribute"
            prefetch={false}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#8E5CF6]/50 bg-[#5B2FA3]/25 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#5B2FA3]/50"
          >
            Become a Contributor
          </Link>
        </div>

        {contributor.recentActivity.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center">
            <FileCheck2 className="mx-auto h-8 w-8 text-white/35" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-white">
              No recent edits recorded
            </p>
            <p className="mt-1 text-xs text-white/60">
              Contributions will appear here as pages are updated.
            </p>
            <Link
              href="/contributors"
              prefetch={false}
              className="mt-4 inline-flex items-center rounded-xl bg-[#5B2FA3] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
            >
              All contributors
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-2.5 sm:hidden">
              {contributor.recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="rounded-2xl border border-white/12 bg-white/[0.04] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    {act.href ? (
                      <Link
                        href={act.href}
                        prefetch={false}
                        className="font-heading text-sm font-bold text-[#C4A8FF] hover:text-white"
                      >
                        {act.label}
                      </Link>
                    ) : (
                      <span className="font-heading text-sm font-bold text-white">
                        {act.label}
                      </span>
                    )}
                    <span className="shrink-0 font-mono text-[11px] text-white/55">
                      {formatDateShort(act.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] capitalize text-white/65">
                    {act.entityType.replace(/_/g, ' ')}
                  </p>
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto rounded-2xl border border-white/12 bg-white/[0.03] sm:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Page</th>
                    <th className="px-5 py-3.5">Entity type</th>
                    <th className="px-5 py-3.5 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {contributor.recentActivity.map((act) => (
                    <tr key={act.id} className="transition hover:bg-white/[0.04]">
                      <td className="px-5 py-3.5 font-semibold text-white">
                        {act.href ? (
                          <Link
                            href={act.href}
                            prefetch={false}
                            className="text-[#C4A8FF] hover:text-white hover:underline"
                          >
                            {act.label}
                          </Link>
                        ) : (
                          act.label
                        )}
                      </td>
                      <td className="px-5 py-3.5 capitalize text-white/70">
                        {act.entityType.replace(/_/g, ' ')}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs text-white/60">
                        {formatDateShort(act.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
