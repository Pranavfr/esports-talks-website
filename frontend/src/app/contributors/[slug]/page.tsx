import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  BadgeCheck,
  ExternalLink,
  FileCheck2,
  Lock,
  Trophy,
} from 'lucide-react'
import { cachedContributorByHandle } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { formatDateShort } from '@/lib/format'
import { siteBgUrl } from '@/lib/media-url'
import { buildPageMetadata } from '@/lib/seo'

export const revalidate = 21600 // 6 hours — protects D1 audit_logs reads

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
  handle: string
  totalEdits: number
  roleLabel: string
}): ProfileBadge[] {
  const handleLower = contributor.handle.toLowerCase()
  const grantAllBadges = handleLower === 'marschel'
  const roleText = contributor.roleLabel.toLowerCase()
  const isFounder = grantAllBadges || roleText.includes('super admin') || roleText.includes('founder')
  const isLead =
    isFounder ||
    roleText.includes('lead') ||
    roleText.includes('director') ||
    roleText.includes('managing')
  const isEarlySupporter = isFounder || isLead || contributor.totalEdits >= 10
  const isDeveloper = handleLower === 'dracula' || handleLower === 'marschel'

  const list: ProfileBadge[] = [
    {
      id: 'developer',
      name: 'Developer',
      description: 'Exclusive platform builder & lead architect of EsportsTalks.',
      rarity: 'Core',
      image: '/badges/developer.webp',
      earned: isDeveloper,
    },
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
      earned: grantAllBadges || contributor.totalEdits >= 2000,
    },
    {
      id: 'immortal-tier',
      name: 'Immortal Rank',
      description: 'Surpassed Mythic — 5,000+ verified credits.',
      rarity: 'Apex',
      image: '/badges/immortal-tier.webp',
      earned: grantAllBadges || contributor.totalEdits >= 5000,
    },
    {
      id: 'celestial-tier',
      name: 'Celestial Apex',
      description: 'Ultra-rare apex rank unlocked at 10,000+ verified credits.',
      rarity: 'Apex',
      image: '/badges/celestial-tier.webp',
      earned: grantAllBadges || contributor.totalEdits >= 10000,
    },
  ]
  return list.filter((b) => b.id !== 'developer' || b.earned)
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

  return buildPageMetadata({
    title: `@${contributor.handle} — Contributor`,
    description: `${contributor.displayName} has ${contributor.totalEdits} credits on EsportsTalks.`,
    path: `/contributors/${contributor.handle}`,
    image: contributor.bannerUrl || contributor.avatarUrl,
    type: 'profile',
  })
}

export default async function ContributorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const contributor = await cachedContributorByHandle(slug)
  if (!contributor) notFound()

  const pagesCount =
    typeof contributor.totalPagesCount === 'number' && contributor.totalPagesCount > 0
      ? contributor.totalPagesCount
      : new Set(contributor.recentActivity.map((a) => a.label)).size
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
    <div className="relative z-0 mx-auto max-w-[1440px] space-y-5 px-2 py-5 sm:px-6 sm:py-7">
      <PageBackdrop src="/Moody Purple Esports Arena Background.webp" />

      <div className="px-2 sm:px-0 [&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: 'Contributors', href: '/contributors' },
            { label: `@${contributor.handle}` },
          ]}
        />
      </div>

      {/* TRUE DISCORD-STYLE TWO-COLUMN LAYOUT */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[460px_minmax(0,1fr)] lg:items-start">
        {/* LEFT COLUMN: Compact Sticky Discord Profile Card */}
        <aside
          aria-label="Contributor profile"
          className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white shadow-2xl lg:sticky lg:top-20"
        >
          {/* Clean flat banner — exact Discord horizontal edge (zero bottom fade gap) */}
          <div className="relative h-28 w-full overflow-hidden bg-[#1B1B22] sm:h-32">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={bannerSrc}
              alt={`${contributor.displayName} banner`}
              className="h-full w-full object-cover object-center"
            />
          </div>

          <div className="px-4 pb-5 sm:px-5">
            {/* Overlapping Avatar + Discord Thought-Bubble Status straddling banner edge */}
            <div className="relative z-10 flex items-center gap-2">
              <div className="relative -mt-[46px] shrink-0">
                <div className="h-[92px] w-[92px] overflow-hidden rounded-full border-[6px] border-[#111115] bg-[#15151A]">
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
                  aria-hidden="true"
                  className="absolute right-0.5 bottom-0.5 h-6 w-6 rounded-full border-[4px] border-[#111115] bg-emerald-500"
                />
              </div>

              {contributor.customStatus && (
                <div className="relative -mt-[14px] min-w-0">
                  {/* Small floating thought dot (exact Discord style) */}
                  <span
                    aria-hidden="true"
                    className="absolute -top-2.5 -left-1.5 h-2.5 w-2.5 rounded-full bg-[#1C1C23] ring-1 ring-white/[0.08]"
                  />
                  {/* Tiny cloud nub connecting dot to pill */}
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 left-2.5 h-3.5 w-3.5 rounded-full bg-[#1C1C23]"
                  />
                  <div className="relative inline-flex max-w-full items-center rounded-2xl bg-[#1C1C23] px-3.5 py-2 text-xs font-medium leading-snug text-white shadow-lg ring-1 ring-white/[0.08]">
                    <span className="line-clamp-2 break-words">{contributor.customStatus}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Unified single-surface details (no nested black box creating a gap) */}
            <div className="mt-3 space-y-4">
              {/* Name & Role */}
              <div>
                <div className="flex min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <div className="flex shrink-0 items-center gap-1">
                    <h1 className="font-heading text-lg font-extrabold tracking-tight text-white sm:text-2xl">
                      @{contributor.handle}
                    </h1>
                    <BadgeCheck
                      className="h-4 w-4 shrink-0 text-[#C4A8FF] sm:h-5 sm:w-5"
                      aria-label="Verified contributor"
                    />
                  </div>
                  {earnedBadges.length > 0 && (
                    <div
                      aria-label="Earned badges"
                      className="inline-flex shrink-0 flex-nowrap items-center gap-0.5 rounded-xl border border-white/10 bg-[#09090D] px-1.5 py-1 sm:ml-0.5 sm:gap-1"
                    >
                      {earnedBadges.map((badge) => (
                        <div key={badge.id} className="group relative shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={badge.image}
                            alt={badge.name}
                            width={28}
                            height={28}
                            className="h-7 w-7 rounded-md object-cover transition-transform duration-150 group-hover:scale-125 sm:h-7 sm:w-7"
                          />
                          <div className="pointer-events-none absolute right-0 bottom-full z-40 mb-2 hidden w-44 rounded-lg border border-white/15 bg-[#09090D] px-2.5 py-1.5 text-left shadow-xl group-hover:block">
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
                <p className="mt-0.5 text-xs font-semibold text-white/75">
                  {contributor.displayName}
                  {contributor.pronouns && (
                    <span className="ml-1.5 font-normal text-white/45">· {contributor.pronouns}</span>
                  )}
                </p>
                <p className="mt-1 text-[11px] text-white/50">
                  {contributor.roleLabel} · {contributor.country}
                </p>
              </div>

              {/* About Me */}
              {contributor.bio && (
                <div className="border-t border-white/[0.07] pt-3">
                  <p className="mb-1 font-mono text-[10px] font-bold tracking-wider text-white/45 uppercase">
                    About Me
                  </p>
                  <p className="text-xs leading-relaxed text-white/85">
                    {contributor.bio}
                  </p>
                </div>
              )}

              {/* Rank Progress Bar */}
              <div className="border-t border-white/[0.07] pt-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-bold text-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={lvl.level >= 8 ? '/badges/celestial-tier.webp' : lvl.level >= 7 ? '/badges/immortal-tier.webp' : lvl.level >= 6 ? '/badges/mythic-tier.webp' : '/badges/early-supporter.webp'} alt="" width={16} height={16} className="h-4 w-4 rounded object-cover" />
                    {lvl.title}
                    <span className="font-mono text-[10px] font-normal text-white/45">
                      T{lvl.level}/{LEVELS.length}
                    </span>
                  </span>
                  <span className="font-mono text-[10px] tabular-nums text-white/50">
                    {lvl.nextAt
                      ? `${contributor.totalEdits.toLocaleString()} / ${lvl.nextAt.toLocaleString()}`
                      : 'MAX'}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#8E5CF6]"
                    style={{ width: `${lvl.pct}%` }}
                  />
                </div>
                {lvl.nextTitle && (
                  <p className="mt-1 text-[10px] text-white/45">
                    Next rank: <span className="font-semibold text-white/75">{lvl.nextTitle}</span>
                  </p>
                )}
              </div>

              {/* Last Active / Coverage */}
              <div className="grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-3">
                <div>
                  <p className="font-mono text-[9px] font-bold tracking-wider text-white/45 uppercase">
                    Last Active
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-white/90">
                    {formatDateShort(contributor.lastActiveAt) ?? '—'}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[9px] font-bold tracking-wider text-white/45 uppercase">
                    Member Since
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-white/90">
                    {formatDateShort(contributor.joinedAt) ?? '—'}
                  </p>
                </div>
              </div>

              {/* Game Roles */}
              <div className="border-t border-white/[0.07] pt-3">
                <p className="mb-2 font-mono text-[9px] font-bold tracking-wider text-white/45 uppercase">
                  Game Roles
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {contributor.allGamesAccess ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#15151A] px-2 py-0.5 text-[11px] font-semibold text-white/90">
                      <span className="h-2 w-2 rounded-full bg-[#8E5CF6]" />
                      All Esports Titles
                    </span>
                  ) : contributor.games.length > 0 ? (
                    contributor.games.map((g) => (
                      <Link
                        key={g.id}
                        href={`/${g.slug}`}
                        prefetch={false}
                        className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#15151A] px-2 py-0.5 text-[11px] font-semibold text-white/90 transition hover:border-[#8E5CF6]"
                      >
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        {g.shortName || g.name}
                      </Link>
                    ))
                  ) : (
                    <span className="text-[11px] text-white/55">Community Contributor</span>
                  )}
                </div>
              </div>

              {/* Social Links */}
              {socialEntries.length > 0 && (
                <div className="border-t border-white/[0.07] pt-3">
                  <p className="mb-2 font-mono text-[9px] font-bold tracking-wider text-white/45 uppercase">
                    Connections
                  </p>
                  <div className="space-y-1.5">
                    {socialEntries.map(([key, value]) => {
                      const isUrl = /^https?:\/\//i.test(value)
                      const label = SOCIAL_LABELS[key] ?? key
                      const iconPath = SOCIAL_ICONS[key]
                      const row = (
                        <div className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-[#15151A] px-3 py-2 text-xs transition hover:border-white/20">
                          <span className="inline-flex items-center gap-2 font-semibold text-white/90">
                            {iconPath ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={iconPath} alt="" className="h-3.5 w-3.5 object-contain" />
                            ) : (
                              <ExternalLink className="h-3.5 w-3.5 text-white/55" />
                            )}
                            {label}
                          </span>
                          <span className="truncate font-mono text-[10px] text-white/45">
                            {isUrl ? '↗' : value}
                          </span>
                        </div>
                      )
                      return isUrl ? (
                        <a key={key} href={value} target="_blank" rel="noreferrer" className="block">
                          {row}
                        </a>
                      ) : (
                        <div key={key}>{row}</div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: Stats, Badges, Breakdown, Rank Ladder & Public History */}
        <div className="space-y-5">
          {/* 4-Card KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Total Credits', value: contributor.totalEdits.toLocaleString() },
              { label: 'Current Rank', value: lvl.title },
              { label: 'Badges Earned', value: `${earnedBadges.length} / ${badges.length}` },
              { label: 'Pages Touched', value: pagesCount.toLocaleString() },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/[0.08] bg-[#111115] p-4"
              >
                <p className="font-mono text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                  {stat.label}
                </p>
                <p className="mt-1.5 font-heading text-2xl font-extrabold tabular-nums text-white">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* 3D Badges Showcase */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-lg font-bold text-white">
                  Badges &amp; Honors
                </h2>
                <p className="mt-0.5 text-xs text-white/50">
                  Limited edition 3D EsportsTalks contributor badges
                </p>
              </div>
              <span className="rounded-full border border-white/10 bg-[#0B0B10] px-2.5 py-1 font-mono text-[10px] font-semibold text-white/75">
                {earnedBadges.length} / {badges.length} Unlocked
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`group flex items-start gap-3.5 rounded-xl border p-3.5 transition ${
                    badge.earned
                      ? 'border-white/10 bg-[#0B0B10] hover:border-white/30 hover:bg-[#14141B]'
                      : 'border-white/[0.05] bg-[#0B0B10]/50 opacity-50 grayscale'
                  }`}
                >
                  <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-[#111115] transition-transform duration-150 group-hover:scale-105">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={badge.image}
                      alt={badge.name}
                      width={72}
                      height={72}
                      className="h-full w-full object-cover"
                    />
                    {!badge.earned && (
                      <span className="absolute right-1 bottom-1 rounded-full bg-[#09090D] p-1 text-white/70">
                        <Lock className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span
                      className={`inline-block rounded-full border px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider ${RARITY_STYLES[badge.rarity]}`}
                    >
                      {badge.rarity}
                    </span>
                    <p className="mt-1 text-xs font-bold leading-snug text-white">{badge.name}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-white/60 transition-colors group-hover:text-white/85">
                      {badge.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Breakdown + Rank Ladder */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <section className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white">
              <h2 className="font-heading text-lg font-bold text-white">
                Contribution Breakdown
              </h2>
              <div className="mt-4 space-y-3">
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
            </section>

            <section className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-2 font-heading text-lg font-bold text-white">
                  <Trophy className="h-4 w-4 text-amber-300" />
                  Rank Ladder
                </h2>
                <span className="font-mono text-[10px] text-white/45">Up to Eternal</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {LEVELS.map((tier) => {
                  const unlocked = contributor.totalEdits >= tier.min
                  const isCurrent = tier.level === lvl.level
                  return (
                    <div
                      key={tier.level}
                      className={`rounded-xl border px-2.5 py-2 text-center ${
                        isCurrent
                          ? 'border-[#8E5CF6] bg-[#8E5CF6]/15 text-white'
                          : unlocked
                            ? 'border-white/10 bg-[#0B0B10] text-white/85'
                            : 'border-white/[0.05] bg-[#0B0B10]/40 text-white/35'
                      }`}
                    >
                      <p className="font-mono text-[9px] uppercase opacity-70">T{tier.level}</p>
                      <p className="text-xs font-bold">{tier.title}</p>
                      <p className="font-mono text-[9px] opacity-60">
                        {tier.min >= 1000 ? `${tier.min / 1000}k+` : `${tier.min}+`}
                      </p>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>

          {/* Public Contribution History (admin/security actions excluded server-side) */}
          <section
            id="portfolio"
            className="scroll-mt-24 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading text-lg font-bold text-white">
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
              <div className="rounded-xl border border-dashed border-white/[0.08] bg-white/[0.02] p-8 text-center">
                <FileCheck2 className="mx-auto h-8 w-8 text-white/35" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-white">
                  No recent public contributions
                </p>
                <p className="mt-1 text-xs text-white/60">
                  Verified esports edits will appear here as pages are updated.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="border-b border-white/[0.08] bg-[#0B0B10] font-mono text-[10px] font-semibold tracking-wider text-white/50 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Page</th>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {contributor.recentActivity.map((act) => (
                      <tr key={act.id} className="transition hover:bg-white/[0.03]">
                        <td className="px-4 py-2.5 font-semibold text-white">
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
                        <td className="px-4 py-2.5 capitalize text-white/60">
                          {act.entityType.replace(/_/g, ' ')}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-xs text-white/50">
                          {formatDateShort(act.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
