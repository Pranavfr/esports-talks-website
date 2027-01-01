import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  BadgeCheck,
  ExternalLink,
  FileCheck2,
  Lock,
  Sparkles,
} from 'lucide-react'
import { cachedContributorByHandle } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { formatDateShort } from '@/lib/format'
import { siteBgUrl } from '@/lib/media-url'

export const revalidate = 300

const LEVELS = [
  { level: 1, title: 'Rookie', min: 0, max: 25 },
  { level: 2, title: 'Scout', min: 25, max: 100 },
  { level: 3, title: 'Analyst', min: 100, max: 300 },
  { level: 4, title: 'Veteran', min: 300, max: 800 },
  { level: 5, title: 'Legend', min: 800, max: 2000 },
  { level: 6, title: 'Mythic', min: 2000, max: 5000 },
  { level: 7, title: 'Immortal', min: 5000, max: 10000 },
  { level: 8, title: 'Celestial', min: 10000, max: 25000 },
  { level: 9, title: 'Eternal', min: 25000, max: 50000 },
] as const

interface ProfileBadge {
  id: string
  name: string
  description: string
  rarity: 'Limited' | 'Core' | 'Apex' | 'Rank' | 'Special'
  image: string
  earned: boolean
}

const RARITY_STYLES: Record<ProfileBadge['rarity'], string> = {
  Limited: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
  Core: 'border-amber-400/35 bg-amber-500/15 text-amber-200',
  Apex: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
  Rank: 'border-violet-400/35 bg-violet-500/15 text-violet-200',
  Special: 'border-teal-400/35 bg-teal-500/15 text-teal-200',
}

function getContributorLevel(totalEdits: number) {
  let current: (typeof LEVELS)[number] = LEVELS[0]
  for (const lvl of LEVELS) {
    if (totalEdits >= lvl.min) current = lvl
  }
  const isMax = current.level === LEVELS.length
  const span = Math.max(1, current.max - current.min)
  const pct = isMax
    ? 100
    : Math.min(100, Math.max(4, Math.round(((totalEdits - current.min) / span) * 100)))
  const nextAt = isMax ? null : current.max
  const nextTitle = isMax
    ? null
    : (LEVELS as ReadonlyArray<{ level: number; title: string; min: number; max: number }>)[
        current.level
      ]?.title ?? null
  return { ...current, pct, nextAt, nextTitle }
}

function buildContributorBadges(contributor: {
  totalEdits: number
  roleLabel: string
}): ProfileBadge[] {
  const roleText = contributor.roleLabel.toLowerCase()
  const isFounder = roleText.includes('super admin') || roleText.includes('founder')
  const isLead =
    isFounder ||
    roleText.includes('lead') ||
    roleText.includes('director') ||
    roleText.includes('managing')
  const isEarlySupporter = isFounder || isLead || contributor.totalEdits >= 10

  return [
    {
      id: 'early-supporter',
      name: 'Early Contributor',
      description: 'Limited founding-era badge awarded to early EsportsTalks builders.',
      rarity: 'Limited',
      image: '/badges/early-supporter.webp',
      earned: isEarlySupporter,
    },
    {
      id: 'founder-crest',
      name: 'Founder / Core Team',
      description: 'Core architect keeping EsportsTalks live 24/7.',
      rarity: 'Core',
      image: '/badges/founder-crest.webp',
      earned: isFounder,
    },
    {
      id: 'bug-hunter',
      name: 'Bug Hunter',
      description: 'Verified data & QA guardian keeping records accurate.',
      rarity: 'Special',
      image: '/badges/bug-hunter.webp',
      earned: isLead || contributor.totalEdits >= 500,
    },
    {
      id: 'mythic-tier',
      name: 'Mythic Rank',
      description: 'Reached 2,000+ verified EsportsTalks credits.',
      rarity: 'Rank',
      image: '/badges/mythic-tier.webp',
      earned: contributor.totalEdits >= 2000,
    },
    {
      id: 'immortal-tier',
      name: 'Immortal Rank',
      description: 'Surpassed Mythic — 5,000+ verified credits.',
      rarity: 'Apex',
      image: '/badges/immortal-tier.webp',
      earned: contributor.totalEdits >= 5000,
    },
    {
      id: 'celestial-tier',
      name: 'Celestial Apex',
      description: 'Ultra-rare apex rank unlocked at 10,000+ verified credits.',
      rarity: 'Apex',
      image: '/badges/celestial-tier.webp',
      earned: contributor.totalEdits >= 10000,
    },
  ]
}

const SOCIAL_LABELS: Record<string, string> = {
  x: 'X',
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
  { key: 'players', label: 'Players' },
  { key: 'orgs', label: 'Orgs & Teams' },
  { key: 'tournaments', label: 'Tournaments' },
  { key: 'codex', label: 'Game Codex' },
  { key: 'transfers', label: 'Rostermania' },
  { key: 'articles', label: 'Articles' },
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
  const badges = buildContributorBadges(contributor)
  const earnedBadges = badges.filter((b) => b.earned)
  const bannerSrc =
    contributor.bannerUrl || siteBgUrl('/Futuristic Purple Esports Arena.webp')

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

  return (
    <div className="relative z-0 mx-auto max-w-[1600px] space-y-6 px-4 py-8 sm:px-6">
      <PageBackdrop src="/Moody Purple Esports Arena Background.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: 'Contributors', href: '/contributors' },
            { label: `@${contributor.handle}` },
          ]}
        />
      </div>

      {/* PROFILE CARD — Real Artwork Banner + Clean Editorial Layout */}
      <section
        aria-label="Contributor profile"
        className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white shadow-2xl"
      >
        {/* Full-bleed high-tier banner (custom uploaded image/GIF or real arena artwork) */}
        <div className="relative h-44 w-full overflow-hidden bg-[#08070C] sm:h-56 md:h-64">
          {contributor.bannerUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bannerSrc}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover object-center opacity-40 blur-2xl"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bannerSrc}
                alt={`${contributor.displayName} profile banner`}
                className="relative z-10 h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-14 bg-gradient-to-t from-[#111115] to-transparent"
              />
            </>
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bannerSrc}
                alt=""
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B0814] via-[#0B0814]/35 to-transparent"
              />
            </>
          )}
        </div>

        {/* Profile Body */}
        <div className="relative z-20 px-5 pb-7 sm:px-8 sm:pb-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            {/* Avatar overlapping banner + clean identity */}
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end">
              <div className="relative -mt-14 shrink-0 sm:-mt-16">
                <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-[#0B0814] bg-[#120926] shadow-2xl ring-2 ring-[#8E5CF6]/70 sm:h-28 sm:w-28">
                  <Media
                    src={contributor.avatarUrl}
                    alt={contributor.displayName}
                    fallbackText={contributor.displayName}
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover"
                    rounded="none"
                  />
                </div>
              </div>

              <div className="min-w-0 pb-0.5">
                <div className="flex items-center gap-2">
                  <h1 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    @{contributor.handle}
                  </h1>
                  <BadgeCheck
                    className="h-6 w-6 shrink-0 text-[#C4A8FF]"
                    aria-label="Verified contributor"
                  />
                  {earnedBadges.length > 0 && (
                    <div
                      aria-label="Earned contributor badges"
                      className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#0A0A0E] px-2 py-1"
                    >
                      {earnedBadges.map((badge) => (
                        <div key={badge.id} className="group relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={badge.image}
                            alt={badge.name}
                            width={24}
                            height={24}
                            className="h-6 w-6 rounded-md object-cover transition-transform duration-150 group-hover:scale-125"
                          />
                          <div className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-44 -translate-x-1/2 rounded-lg border border-white/15 bg-[#0A0A0E] px-2.5 py-1.5 text-center shadow-xl group-hover:block">
                            <p className="text-[11px] font-bold text-white">{badge.name}</p>
                            <p className="mt-0.5 text-[10px] leading-snug text-white/60">
                              {badge.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <p className="mt-1 text-sm text-white/70">
                  {contributor.displayName}
                  <span className="mx-2 text-white/30">·</span>
                  {contributor.roleLabel}
                  <span className="mx-2 text-white/30">·</span>
                  {contributor.country}
                </p>
              </div>
            </div>

            {/* Clean inline metrics (no boxy clutter) */}
            <div className="flex flex-wrap items-center gap-6 border-t border-white/10 pt-4 lg:border-t-0 lg:pt-0">
              <div>
                <p className="font-mono text-[10px] tracking-wider text-white/50 uppercase">
                  Credits
                </p>
                <p className="font-heading text-2xl font-extrabold tabular-nums text-white">
                  {contributor.totalEdits.toLocaleString()}
                </p>
              </div>
              <div className="h-8 w-px bg-white/10" aria-hidden="true" />
              <div>
                <p className="font-mono text-[10px] tracking-wider text-white/50 uppercase">
                  Pages
                </p>
                <p className="font-heading text-2xl font-extrabold tabular-nums text-white">
                  {pagesCount}
                </p>
              </div>
              <div className="h-8 w-px bg-white/10" aria-hidden="true" />
              <div>
                <p className="font-mono text-[10px] tracking-wider text-white/50 uppercase">
                  Last Active
                </p>
                <p className="font-heading text-base font-bold text-white sm:text-lg">
                  {formatDateShort(contributor.lastActiveAt) ?? '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Bio */}
          {contributor.bio && (
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/80">
              {contributor.bio}
            </p>
          )}

          {/* Hairline Level / Rank Progress */}
          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-white">
                {lvl.title}
                <span className="ml-2 font-mono text-[11px] font-normal text-white/50">
                  Level {lvl.level}
                </span>
              </span>
              <span className="font-mono text-[11px] tabular-nums text-white/55">
                {lvl.nextAt
                  ? `${contributor.totalEdits.toLocaleString()} / ${lvl.nextAt.toLocaleString()} → ${lvl.nextTitle}`
                  : 'Max rank'}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#8E5CF6]"
                style={{ width: `${lvl.pct}%` }}
              />
            </div>
          </div>

          {/* Games & Socials Row */}
          <div className="mt-6 grid grid-cols-1 gap-6 border-t border-white/10 pt-5 lg:grid-cols-2">
            <div>
              <p className="mb-2.5 font-mono text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                Coverage
              </p>
              <div className="flex flex-wrap gap-2">
                {contributor.allGamesAccess ? (
                  <span className="text-sm font-semibold text-white/90">
                    All Esports Titles
                  </span>
                ) : contributor.games.length > 0 ? (
                  contributor.games.map((g) => (
                    <Link
                      key={g.id}
                      href={`/${g.slug}`}
                      prefetch={false}
                      className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-xs font-semibold text-white/90 transition hover:border-[#8E5CF6]"
                    >
                      {g.shortName || g.name}
                    </Link>
                  ))
                ) : (
                  <span className="text-sm text-white/60">Community Contributor</span>
                )}
              </div>
            </div>

            {socialEntries.length > 0 && (
              <div>
                <p className="mb-2.5 font-mono text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                  Socials
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {socialEntries.map(([key, value]) => {
                    const isUrl = /^https?:\/\//i.test(value)
                    const label = SOCIAL_LABELS[key] ?? key
                    const iconPath = SOCIAL_ICONS[key]
                    const inner = (
                      <>
                        {iconPath ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={iconPath} alt="" className="h-3.5 w-3.5 object-contain" />
                        ) : (
                          <ExternalLink className="h-3.5 w-3.5 text-white/60" aria-hidden="true" />
                        )}
                        <span>{label}</span>
                      </>
                    )
                    return isUrl ? (
                      <a
                        key={key}
                        href={value}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#8E5CF6] hover:bg-white/[0.08]"
                      >
                        {inner}
                      </a>
                    ) : (
                      <span
                        key={key}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/85"
                      >
                        {inner}
                        <span className="font-mono text-[11px] text-white/55">{value}</span>
                      </span>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Contribution Breakdown (minimalist single-color violet bars) */}
          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="mb-3 font-mono text-[10px] font-semibold tracking-wider text-white/45 uppercase">
              Breakdown
            </p>
            <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {BREAKDOWN_META.map((item) => {
                const count = Number(contributor.breakdown?.[item.key] ?? 0)
                const pct = Math.round((count / breakdownSum) * 100)
                return (
                  <div key={item.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white/75">{item.label}</span>
                      <span className="font-mono font-semibold tabular-nums text-white">
                        {count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#8E5CF6]"
                        style={{ width: `${Math.max(count > 0 ? 3 : 0, pct)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 3D BADGES SHOWCASE */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-xl font-bold text-white">
              Badges &amp; Honors
            </h2>
            <p className="mt-0.5 text-xs text-white/55">
              {earnedBadges.length} of {badges.length} unlocked · Limited edition 3D EsportsTalks badges
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`flex flex-col items-center rounded-xl border p-3.5 text-center transition ${
                badge.earned
                  ? 'border-white/10 bg-[#0B0B10] hover:border-white/25'
                  : 'border-white/[0.05] bg-[#0B0B10]/50 opacity-45 grayscale'
              }`}
            >
              <div className="relative h-16 w-16 overflow-hidden rounded-xl bg-[#111115]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={badge.image}
                  alt={badge.name}
                  width={64}
                  height={64}
                  className="h-full w-full object-cover"
                />
                {!badge.earned && (
                  <span className="absolute right-1 bottom-1 rounded-full bg-[#0A0A0E] p-1 text-white/70">
                    <Lock className="h-3 w-3" />
                  </span>
                )}
              </div>
              <span
                className={`mt-2.5 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${RARITY_STYLES[badge.rarity]}`}
              >
                {badge.rarity}
              </span>
              <p className="mt-1.5 text-xs font-bold text-white">{badge.name}</p>
              <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-white/55">
                {badge.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* PORTFOLIO */}
      <section
        id="portfolio"
        className="scroll-mt-24 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-xl font-bold text-white">
            Contribution History
          </h2>
          <Link
            href="/contribute"
            prefetch={false}
            className="text-xs font-semibold text-[#C4A8FF] transition hover:text-white"
          >
            Become a Contributor →
          </Link>
        </div>

        {contributor.recentActivity.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.02] p-8 text-center">
            <FileCheck2 className="mx-auto h-8 w-8 text-white/35" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-white">
              No recent edits recorded
            </p>
            <p className="mt-1 text-xs text-white/60">
              Contributions will appear here as pages are updated.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2 sm:hidden">
              {contributor.recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    {act.href ? (
                      <Link
                        href={act.href}
                        prefetch={false}
                        className="block truncate text-sm font-semibold text-[#C4A8FF] hover:text-white"
                      >
                        {act.label}
                      </Link>
                    ) : (
                      <span className="block truncate text-sm font-semibold text-white">
                        {act.label}
                      </span>
                    )}
                    <p className="font-mono text-[10px] capitalize text-white/50">
                      {act.entityType.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-white/50">
                    {formatDateShort(act.createdAt)}
                  </span>
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto rounded-2xl border border-white/10 sm:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.03] font-mono text-[10px] font-semibold tracking-wider text-white/50 uppercase">
                  <tr>
                    <th className="px-5 py-3">Page</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {contributor.recentActivity.map((act) => (
                    <tr key={act.id} className="transition hover:bg-white/[0.03]">
                      <td className="px-5 py-3 font-semibold text-white">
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
                      <td className="px-5 py-3 capitalize text-white/65">
                        {act.entityType.replace(/_/g, ' ')}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-white/50">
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
