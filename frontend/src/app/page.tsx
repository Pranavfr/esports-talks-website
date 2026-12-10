import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowRightLeft,
  Award,
  BookOpen,
  Building2,
  Gamepad2,
  Newspaper,
  Radio,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react'
import {
  getHomeSectionsData,
  getLiveStreamsList,
  getPlayersList,
  getPublicShellData,
  getPublishedArticles,
  getTeamRankings,
  getTeamsList,
  getTournamentsList,
  getTransfersList,
} from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import {
  Card,
  Chip,
  EmptyState,
  LiveBadge,
  SectionHeader,
} from '@/components/ui/primitives'
import { formatDate, formatNumber, formatPrizePool } from '@/lib/format'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicShellData()
  return {
    title: `${settings.siteName} — Esports News, Live Points Tables & Wiki`,
    description:
      settings.heroSubheadline ||
      settings.tagline ||
      'India-first, global-ready esports news, live points tables, power rankings, and wiki.',
    openGraph: settings.heroBannerUrl
      ? { images: [{ url: settings.heroBannerUrl }] }
      : undefined,
  }
}

export default async function HomePage() {
  const [
    shell,
    homeSections,
    articles,
    tournaments,
    rankings,
    transfers,
    liveStreams,
    teams,
    players,
  ] = await Promise.all([
    getPublicShellData(),
    getHomeSectionsData(),
    getPublishedArticles(),
    getTournamentsList(),
    getTeamRankings(),
    getTransfersList(),
    getLiveStreamsList(),
    getTeamsList(),
    getPlayersList(),
  ])

  const teamLogoMap = new Map(teams.map((t) => [t.id, t.logoUrl]))
  const playerPhotoMap = new Map(players.map((p) => [p.slug, p.photoUrl]))

  const defaultGameSlug = shell.games[0]?.slug ?? 'bgmi'
  const enabledSections = homeSections.filter((s) => s.isEnabled)
  const sectionsToRender =
    enabledSections.length > 0
      ? enabledSections
      : [
          {
            id: 'default-hero',
            sectionKey: 'hero_editorial',
            title: 'Latest Headlines',
            subtitle: 'Breaking news, match recaps, and Rostermania coverage.',
            sortOrder: 1,
            isEnabled: true,
          },
          {
            id: 'default-ticker',
            sectionKey: 'live_ticker',
            title: 'Live Now',
            subtitle: '',
            sortOrder: 2,
            isEnabled: true,
          },
          {
            id: 'default-tournaments',
            sectionKey: 'featured_tournaments',
            title: 'Featured Tournaments',
            subtitle: 'Active and upcoming events across tracked titles.',
            sortOrder: 3,
            isEnabled: true,
          },
          {
            id: 'default-rankings',
            sectionKey: 'rankings_spotlight',
            title: 'Power Rankings Spotlight',
            subtitle: 'Top-ranked rosters by official circuit points.',
            sortOrder: 4,
            isEnabled: true,
          },
          {
            id: 'default-transfers',
            sectionKey: 'transfers_wire',
            title: 'Rostermania Wire',
            subtitle: 'Latest confirmed and rumored roster moves.',
            sortOrder: 5,
            isEnabled: true,
          },
        ]

  const leadArticle = articles[0] ?? null
  const secondaryArticles = articles.slice(1, 5)
  const liveOnlyStreams = liveStreams.filter((s) => s.isLive)
  const liveTournaments = tournaments.filter((t) => t.status === 'live')

  const quickLinks = [
    { label: 'Newsroom', href: '/news', icon: Newspaper },
    { label: 'Tournaments', href: '/tournaments', icon: Trophy },
    { label: 'Rankings', href: '/rankings', icon: Award },
    { label: 'Transfers', href: '/transfers', icon: ArrowRightLeft },
    { label: 'Live Streams', href: '/live', icon: Radio },
    { label: 'Game Codex', href: '/codex', icon: BookOpen },
    { label: 'Organizations', href: '/orgs', icon: Building2 },
    { label: 'Pro Players', href: '/players', icon: Users },
    { label: 'Creators', href: '/creators', icon: Sparkles },
    { label: "Pick'Em", href: '/pickem', icon: Gamepad2 },
    { label: 'Contributors', href: '/contributors', icon: UserCheck },
    { label: 'Contribute', href: '/contribute', icon: ArrowRight },
  ]

  return (
    <div className="space-y-10">
      {sectionsToRender.map((sec) => {
        switch (sec.sectionKey) {
          case 'hero_editorial': {
            return (
              <section key={sec.id} className="space-y-5">
                {leadArticle ? (
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Lead Featured Story */}
                    <Link
                      href={`/news/${leadArticle.slug}`}
                      className="group lg:col-span-7"
                    >
                      <Card hover className="h-full overflow-hidden">
                        <Media
                          src={leadArticle.coverImageUrl}
                          alt={leadArticle.title}
                          slug={leadArticle.slug}
                          fallbackText={leadArticle.category}
                          variant="cover"
                          className="aspect-[16/9] w-full rounded-none"
                          sizes="(max-width: 1024px) 100vw, 60vw"
                          priority
                        />
                        <div className="space-y-2.5 p-5 sm:p-6">
                          <div className="flex flex-wrap items-center gap-2">
                            <Chip tone="accent">{leadArticle.category}</Chip>
                            {leadArticle.gameSlug && (
                              <Chip>{leadArticle.gameSlug.toUpperCase()}</Chip>
                            )}
                            <span className="text-xs text-[#9AA6BF]">
                              {formatDate(leadArticle.publishedAt)}
                            </span>
                          </div>
                          <h1 className="font-display text-2xl font-bold leading-tight text-[#E8ECF4] transition group-hover:text-[#C6F135] sm:text-3xl">
                            {leadArticle.title}
                          </h1>
                          {leadArticle.excerpt && (
                            <p className="line-clamp-2 text-sm text-[#9AA6BF]">
                              {leadArticle.excerpt}
                            </p>
                          )}
                        </div>
                      </Card>
                    </Link>

                    {/* Latest News List */}
                    <div className="flex flex-col justify-between gap-3 lg:col-span-5">
                      <SectionHeader
                        title={sec.title || 'Latest News'}
                        href="/news"
                      />
                      <div className="flex flex-1 flex-col gap-3">
                        {secondaryArticles.length === 0 ? (
                          <EmptyState
                            title="More stories coming soon"
                            description="Check back for breaking news and match recaps."
                          />
                        ) : (
                          secondaryArticles.map((a) => (
                            <Link
                              key={a.id}
                              href={`/news/${a.slug}`}
                              className="group block"
                            >
                              <Card hover className="flex items-center gap-3.5 p-3">
                                <Media
                                  src={a.coverImageUrl}
                                  alt={a.title}
                                  slug={a.slug}
                                  fallbackText={a.category}
                                  variant="cover"
                                  className="h-16 w-24 shrink-0"
                                  sizes="96px"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
                                    <span className="text-[#C6F135]">
                                      {a.category}
                                    </span>
                                    <span>·</span>
                                    <span>{formatDate(a.publishedAt)}</span>
                                  </div>
                                  <h3 className="mt-1 line-clamp-2 font-display text-sm font-bold text-[#E8ECF4] transition group-hover:text-[#C6F135]">
                                    {a.title}
                                  </h3>
                                </div>
                              </Card>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <Card className="overflow-hidden p-6 sm:p-10">
                    <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
                      <div className="space-y-4 lg:col-span-7">
                        <Chip tone="accent">{shell.settings.siteName}</Chip>
                        <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
                          {shell.settings.heroHeadline ||
                            'Esports News, Live Points Tables & Rankings'}
                        </h1>
                        <p className="text-base text-[#9AA6BF]">
                          {shell.settings.heroSubheadline ||
                            shell.settings.tagline}
                        </p>
                        <div className="flex flex-wrap gap-3 pt-1">
                          <Link
                            href="/news"
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#C6F135] px-5 text-sm font-semibold text-[#0B0E14]"
                          >
                            Browse News
                          </Link>
                          <Link
                            href={`/${defaultGameSlug}`}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#2A3142] bg-[#1C2333] px-5 text-sm font-medium text-[#E8ECF4]"
                          >
                            Explore Game Hubs
                          </Link>
                        </div>
                      </div>
                      {shell.settings.heroBannerUrl && (
                        <div className="lg:col-span-5">
                          <Media
                            src={shell.settings.heroBannerUrl}
                            alt={shell.settings.siteName}
                            slug="hero-banner"
                            variant="banner"
                            className="aspect-[16/9] w-full"
                            priority
                          />
                        </div>
                      )}
                    </div>
                  </Card>
                )}
              </section>
            )
          }

          case 'live_ticker': {
            if (liveOnlyStreams.length === 0 && liveTournaments.length === 0) {
              return null
            }
            return (
              <section
                key={sec.id}
                aria-label="Live broadcasts and events"
                className="rounded-[14px] border border-[#FF5A36]/30 bg-[#141925] px-4 py-3"
              >
                <div className="no-scrollbar flex items-center gap-3 overflow-x-auto">
                  <LiveBadge label="LIVE NOW" />
                  {liveOnlyStreams.map((s) => (
                    <Link
                      key={s.id}
                      href="/live"
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-2 rounded-full border border-[#232B3D] bg-[#1C2333] px-3.5 text-xs font-medium text-[#E8ECF4] hover:border-[#FF5A36]"
                    >
                      <span className="font-semibold text-[#FF876C]">
                        {s.platform}
                      </span>
                      <span className="truncate max-w-[220px]">{s.title}</span>
                    </Link>
                  ))}
                  {liveTournaments.map((t) => (
                    <Link
                      key={t.id}
                      href={`/${t.gameSlug}/tournaments/${t.slug}`}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-2 rounded-full border border-[#232B3D] bg-[#1C2333] px-3.5 text-xs font-medium text-[#E8ECF4] hover:border-[#C6F135]"
                    >
                      <span className="font-semibold text-[#C6F135]">
                        {t.gameSlug.toUpperCase()}
                      </span>
                      <span>{t.shortName || t.name}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )
          }

          case 'featured_tournaments': {
            const topTournaments = tournaments.slice(0, 3)
            return (
              <section key={sec.id} className="space-y-4">
                <SectionHeader
                  title={sec.title || 'Featured Tournaments'}
                  subtitle={sec.subtitle || undefined}
                  href={`/${defaultGameSlug}/tournaments`}
                />
                {topTournaments.length === 0 ? (
                  <EmptyState
                    title="No tournaments listed yet"
                    description="Upcoming and live tournaments will appear here once added."
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {topTournaments.map((t) => (
                      <Link
                        key={t.id}
                        href={`/${t.gameSlug}/tournaments/${t.slug}`}
                        className="group block"
                      >
                        <Card hover className="flex h-full flex-col justify-between gap-4 p-5">
                          <div className="flex items-start gap-3.5">
                            <Media
                              src={t.logoUrl}
                              alt={t.name}
                              slug={t.slug}
                              fallbackText={t.shortName}
                              variant="logo"
                              className="h-12 w-12 shrink-0"
                              sizes="48px"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {t.status === 'live' ? (
                                  <LiveBadge />
                                ) : (
                                  <Chip
                                    tone={
                                      t.status === 'upcoming'
                                        ? 'warning'
                                        : 'default'
                                    }
                                  >
                                    {t.status}
                                  </Chip>
                                )}
                                <Chip>{t.tier}</Chip>
                              </div>
                              <h3 className="mt-2 line-clamp-2 font-display text-base font-bold text-[#E8ECF4] transition group-hover:text-[#C6F135]">
                                {t.name}
                              </h3>
                            </div>
                          </div>

                          <div className="flex items-center justify-between border-t border-[#232B3D] pt-3 text-xs text-[#9AA6BF]">
                            <span>{t.gameSlug.toUpperCase()}</span>
                            <span className="font-semibold text-[#E8ECF4]">
                              {t.prizePoolInr > 0
                                ? formatPrizePool(t.prizePoolInr, 'INR')
                                : t.prizePoolUsd > 0
                                  ? formatPrizePool(t.prizePoolUsd, 'USD')
                                  : 'TBA'}
                            </span>
                            <span>{formatDate(t.startsAt)}</span>
                          </div>
                        </Card>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            )
          }

          case 'rankings_spotlight': {
            const topRankings = rankings.slice(0, 5)
            return (
              <section key={sec.id} className="space-y-4">
                <SectionHeader
                  title={sec.title || 'Power Rankings'}
                  subtitle={sec.subtitle || undefined}
                  href={`/${defaultGameSlug}/rankings`}
                />
                {topRankings.length === 0 ? (
                  <EmptyState
                    title="No rankings published yet"
                    description="Team power rankings will appear here once snapshots are published."
                  />
                ) : (
                  <Card className="divide-y divide-[#232B3D]">
                    {topRankings.map((r) => {
                      const delta =
                        r.previousRank !== null ? r.previousRank - r.rank : 0
                      return (
                        <Link
                          key={r.teamId}
                          href={`/${defaultGameSlug}/teams/${r.teamSlug}`}
                          className="flex min-h-[56px] items-center justify-between gap-4 px-5 py-3 transition hover:bg-[#1C2333]"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <span className="w-7 font-display text-base font-bold tabular-nums text-[#C6F135]">
                              #{r.rank}
                            </span>
                            <Media
                              src={teamLogoMap.get(r.teamId) ?? null}
                              alt={r.teamName}
                              slug={r.teamSlug}
                              fallbackText={r.teamTag}
                              variant="logo"
                              className="h-9 w-9 shrink-0"
                              sizes="36px"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#E8ECF4]">
                                {r.teamName}
                              </p>
                              <p className="text-xs text-[#9AA6BF]">
                                {r.teamTag} · {r.eventsCount} events
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-4 text-xs">
                            <span className="font-mono font-semibold tabular-nums text-[#E8ECF4]">
                              {formatNumber(r.points)} pts
                            </span>
                            <span
                              className={`font-mono font-semibold ${
                                delta > 0
                                  ? 'text-emerald-300'
                                  : delta < 0
                                    ? 'text-[#FF876C]'
                                    : 'text-[#9AA6BF]'
                              }`}
                            >
                              {delta > 0
                                ? `▲ +${delta}`
                                : delta < 0
                                  ? `▼ ${delta}`
                                  : '— 0'}
                            </span>
                          </div>
                        </Link>
                      )
                    })}
                  </Card>
                )}
              </section>
            )
          }

          case 'transfers_wire': {
            const topTransfers = transfers.slice(0, 5)
            return (
              <section key={sec.id} className="space-y-4">
                <SectionHeader
                  title={sec.title || 'Rostermania Wire'}
                  subtitle={sec.subtitle || undefined}
                  href={`/${defaultGameSlug}/transfers`}
                />
                {topTransfers.length === 0 ? (
                  <EmptyState
                    title="No transfers recorded yet"
                    description="Confirmed signings, releases, and loans will appear here."
                  />
                ) : (
                  <Card className="divide-y divide-[#232B3D]">
                    {topTransfers.map((tr) => (
                      <div
                        key={tr.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Media
                            src={playerPhotoMap.get(tr.playerSlug) ?? null}
                            alt={tr.playerIgn}
                            slug={tr.playerSlug || tr.id}
                            fallbackText={tr.playerIgn}
                            variant="photo"
                            className="h-10 w-10 shrink-0"
                            sizes="40px"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-sm font-bold text-[#E8ECF4]">
                                {tr.playerIgn}
                              </span>
                              <Chip>{tr.gameSlug.toUpperCase()}</Chip>
                              <Chip
                                tone={
                                  tr.credibility === 'official'
                                    ? 'success'
                                    : 'warning'
                                }
                              >
                                {tr.credibility}
                              </Chip>
                            </div>
                            <p className="mt-1 text-xs text-[#9AA6BF]">
                              {tr.fromTeamName ?? 'Free Agent'} →{' '}
                              <strong className="text-[#E8ECF4]">
                                {tr.toTeamName ?? 'Free Agent'}
                              </strong>
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-[#9AA6BF]">
                          {formatDate(tr.announcedAt)}
                        </span>
                      </div>
                    ))}
                  </Card>
                )}
              </section>
            )
          }

          default:
            return null
        }
      })}

      {/* Everything in One Place Quick-Access Grid */}
      <section className="space-y-4">
        <SectionHeader
          title="Everything in one place"
          subtitle="Jump directly to any directory, wiki, or live desk."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {quickLinks.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.href + item.label}
                href={item.href}
                className="group"
              >
                <Card
                  hover
                  className="flex min-h-[84px] flex-col justify-between p-4"
                >
                  <Icon
                    className="h-5 w-5 text-[var(--game-accent,#C6F135)]"
                    aria-hidden="true"
                  />
                  <span className="mt-3 font-display text-sm font-bold text-[#E8ECF4] transition group-hover:text-[var(--game-accent,#C6F135)]">
                    {item.label}
                  </span>
                </Card>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
