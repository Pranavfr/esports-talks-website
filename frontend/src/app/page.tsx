import Link from 'next/link'
import {
  getPublicShellData,
  getHomeSectionsData,
  getPublishedArticles,
  getTournamentsList,
  getTeamRankings,
  getTransfersList,
  getLiveStreamsList,
} from '@esportstalks/backend'
import {
  Trophy,
  ArrowUpRight,
  Radio,
  ArrowLeftRight,
  Flame,
  Building2,
  UserCheck,
  Sparkles,
  Newspaper,
} from 'lucide-react'

export const revalidate = 60

export default async function HomePage() {
  const [shell, sections, articles, tournaments, rankings, transfers, streams] =
    await Promise.all([
      getPublicShellData(),
      getHomeSectionsData(),
      getPublishedArticles(),
      getTournamentsList(),
      getTeamRankings('bgmi'),
      getTransfersList(),
      getLiveStreamsList(),
    ])

  const { settings } = shell
  const enabledSections = sections.filter((s) => s.isEnabled)
  const featuredTournament =
    tournaments.find((t) => t.isFeatured) ?? tournaments[0]
  const leadArticle = articles[0]
  const secondaryArticles = articles.slice(1, 5)
  const liveStream = streams.find((s) => s.isLive)

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-purple-500/25 bg-gradient-to-br from-[#1A0B36] via-[#0D061B] to-[#080411] p-6 sm:p-10">
        {settings.heroBannerUrl && (
          <img
            src={settings.heroBannerUrl}
            alt={settings.heroHeadline}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
          />
        )}
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-400/35 bg-purple-600/20 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-purple-200">
              <Flame className="h-3.5 w-3.5 text-purple-300" />
              {settings.tagline}
            </span>
            <h1 className="font-display text-3xl font-black tracking-tight text-white sm:text-5xl">
              {settings.heroHeadline}
            </h1>
            <p className="text-sm leading-relaxed text-purple-100/75 sm:text-base">
              {settings.heroSubheadline}
            </p>
          </div>

          {liveStream && (
            <Link
              href="/live"
              className="group flex shrink-0 flex-col justify-between rounded-2xl border border-purple-400/30 bg-black/45 p-4 backdrop-blur-md transition hover:border-purple-400/60 lg:w-80"
            >
              <div className="flex items-center justify-between text-xs font-bold text-red-400">
                <span className="inline-flex items-center gap-1.5">
                  <Radio className="h-3.5 w-3.5 animate-pulse" />
                  LIVE NOW
                </span>
                <span className="text-purple-200">
                  {liveStream.currentViewers.toLocaleString('en-IN')} watching
                </span>
              </div>
              <p className="mt-2 font-display text-sm font-bold text-white group-hover:text-purple-300">
                {liveStream.title}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-purple-300">
                Open Live Center <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          )}
        </div>
      </section>

      {/* Quick Explore Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          {
            href: '/orgs',
            label: 'Organizations',
            desc: 'Teams & multi-game rosters',
            icon: Building2,
          },
          {
            href: '/players',
            label: 'Players',
            desc: 'Pro profiles & career stats',
            icon: UserCheck,
          },
          {
            href: '/creators',
            label: 'Creators',
            desc: 'Streamers, coaches & casters',
            icon: Sparkles,
          },
          {
            href: '/news',
            label: 'Newsroom',
            desc: 'Breaking esports coverage',
            icon: Newspaper,
          },
          {
            href: '/live',
            label: 'Live Center',
            desc: 'Official broadcasts & streams',
            icon: Radio,
          },
        ].map((card) => {
          const Icon = card.icon
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group flex items-start gap-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-4 transition hover:-translate-y-0.5 hover:border-purple-400/60 hover:bg-[#130828]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/25 bg-purple-950/60 text-purple-300 transition group-hover:border-purple-400 group-hover:text-white">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-white group-hover:text-purple-300">
                  {card.label}
                </p>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-purple-200/65">
                  {card.desc}
                </p>
              </div>
            </Link>
          )
        })}
      </section>

      {/* Dynamic CMS-ordered Sections */}
      {enabledSections.map((sec) => {
        if (sec.sectionKey === 'hero_editorial' && leadArticle) {
          return (
            <section key={sec.id} className="space-y-4">
              <div className="flex items-end justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    {sec.title}
                  </h2>
                  {sec.subtitle && (
                    <p className="text-xs text-purple-200/65">{sec.subtitle}</p>
                  )}
                </div>
                <Link
                  href="/news"
                  className="text-xs font-semibold text-purple-300 hover:text-white"
                >
                  All News →
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                <Link
                  href={`/news/${leadArticle.slug}`}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0F0720] transition hover:border-purple-400/60 lg:col-span-2"
                >
                  {leadArticle.coverImageUrl && (
                    <img
                      src={leadArticle.coverImageUrl}
                      alt={leadArticle.title}
                      className="h-56 w-full border-b border-purple-500/15 object-cover sm:h-64"
                    />
                  )}
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div className="space-y-3">
                      <span className="inline-block rounded-md bg-purple-600/30 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-purple-200">
                        {leadArticle.category}
                      </span>
                      <h3 className="font-display text-2xl font-bold leading-tight text-white group-hover:text-purple-300 sm:text-3xl">
                        {leadArticle.title}
                      </h3>
                      <p className="text-sm text-purple-100/70">
                        {leadArticle.excerpt}
                      </p>
                    </div>
                    <div className="mt-6 flex items-center justify-between text-xs text-purple-300/65">
                      <span>{leadArticle.authorName}</span>
                      <span>Read story →</span>
                    </div>
                  </div>
                </Link>

                <div className="space-y-3">
                  {secondaryArticles.map((article) => (
                    <Link
                      key={article.id}
                      href={`/news/${article.slug}`}
                      className="flex items-center gap-3 rounded-2xl border border-purple-500/20 bg-[#0E071D] p-3.5 transition hover:border-purple-400/50"
                    >
                      {article.coverImageUrl && (
                        <img
                          src={article.coverImageUrl}
                          alt={article.title}
                          className="h-16 w-20 shrink-0 rounded-xl border border-purple-500/20 object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">
                          {article.category}
                        </span>
                        <h4 className="mt-0.5 line-clamp-2 font-display text-sm font-bold text-white">
                          {article.title}
                        </h4>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          )
        }

        if (sec.sectionKey === 'active_standings' && featuredTournament) {
          return (
            <section key={sec.id} className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-purple-400" />
                    <h2 className="font-display text-2xl font-bold text-white">
                      {featuredTournament.shortName} · Standings
                    </h2>
                  </div>
                  <p className="text-xs text-purple-200/65">
                    {featuredTournament.name} · {featuredTournament.venue}
                  </p>
                </div>
                <Link
                  href={`/${featuredTournament.gameSlug}/tournaments/${featuredTournament.slug}`}
                  className="text-xs font-semibold text-purple-300 hover:text-white"
                >
                  Full Tournament Hub →
                </Link>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-purple-500/20 bg-[#0D061B]">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-purple-500/20 bg-purple-950/35 text-[11px] font-bold uppercase tracking-wider text-purple-300">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">Squad</th>
                      <th className="px-4 py-3 text-right">M</th>
                      <th className="px-4 py-3 text-right">WWCD</th>
                      <th className="px-4 py-3 text-right">Place</th>
                      <th className="px-4 py-3 text-right">Elims</th>
                      <th className="px-4 py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-500/10">
                    {featuredTournament.standings.map((row) => (
                      <tr
                        key={row.teamId}
                        className="transition hover:bg-purple-950/25"
                      >
                        <td className="px-4 py-3 font-mono font-bold text-purple-300">
                          #{row.rank}
                        </td>
                        <td className="px-4 py-3 font-semibold text-white">
                          {row.teamName}{' '}
                          <span className="ml-1 text-xs text-purple-300/60">
                            [{row.teamTag}]
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-purple-200/80">
                          {row.matchesPlayed}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-amber-300">
                          {row.wwcd > 0 ? `${row.wwcd} 🍗` : '—'}
                        </td>
                        <td className="px-4 py-3 text-right text-purple-200/80">
                          {row.placementPoints}
                        </td>
                        <td className="px-4 py-3 text-right text-purple-200/80">
                          {row.elimPoints}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-base font-black text-white">
                          {row.totalPoints}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )
        }

        if (sec.sectionKey === 'power_rankings') {
          return (
            <section key={sec.id} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="space-y-4">
                <div className="flex items-end justify-between">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">
                      {sec.title}
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs text-purple-200/65">{sec.subtitle}</p>
                    )}
                  </div>
                  <Link
                    href="/bgmi/rankings"
                    className="text-xs font-semibold text-purple-300 hover:text-white"
                  >
                    Full Leaderboard →
                  </Link>
                </div>

                <div className="divide-y divide-purple-500/15 rounded-2xl border border-purple-500/20 bg-[#0D061B]">
                  {rankings.slice(0, 5).map((r) => {
                    const delta = r.previousRank ? r.previousRank - r.rank : 0
                    return (
                      <Link
                        key={r.teamId}
                        href={`/bgmi/teams/${r.teamSlug}`}
                        className="flex items-center justify-between px-4 py-3 transition hover:bg-purple-950/30"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-7 font-mono text-sm font-black text-purple-300">
                            #{r.rank}
                          </span>
                          <div>
                            <p className="text-sm font-bold text-white">
                              {r.teamName}
                            </p>
                            <p className="text-[11px] text-purple-300/60">
                              {r.eventsCount} events
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`text-xs font-bold ${
                              delta > 0
                                ? 'text-emerald-400'
                                : delta < 0
                                  ? 'text-rose-400'
                                  : 'text-purple-300/50'
                            }`}
                          >
                            {delta > 0 ? `▲${delta}` : delta < 0 ? `▼${Math.abs(delta)}` : '—'}
                          </span>
                          <span className="font-mono text-sm font-bold text-white">
                            {r.points.toLocaleString('en-IN')} pts
                          </span>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-end justify-between">
                  <div className="flex items-center gap-2">
                    <ArrowLeftRight className="h-4 w-4 text-purple-400" />
                    <h2 className="font-display text-xl font-bold text-white">
                      Rostermania Wire
                    </h2>
                  </div>
                  <Link
                    href="/bgmi/transfers"
                    className="text-xs font-semibold text-purple-300 hover:text-white"
                  >
                    All Transfers →
                  </Link>
                </div>

                <div className="space-y-3">
                  {transfers.slice(0, 4).map((tr) => (
                    <div
                      key={tr.id}
                      className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-4"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white">
                          {tr.playerIgn}
                        </span>
                        <span className="rounded bg-purple-600/30 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                          {tr.credibility}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-purple-300">
                        {tr.fromTeamName ?? 'Free Agent'} →{' '}
                        <span className="font-semibold text-white">
                          {tr.toTeamName ?? 'Free Agent'}
                        </span>
                      </p>
                      <p className="mt-1.5 text-xs text-purple-100/65">
                        {tr.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )
        }

        return null
      })}

      {/* Fallback Highlights when Home Sections haven't been configured yet */}
      {enabledSections.length === 0 && (articles.length > 0 || tournaments.length > 0) && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {articles.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  Latest News
                </h2>
                <Link
                  href="/news"
                  className="text-xs font-semibold text-purple-300 hover:text-white"
                >
                  All News →
                </Link>
              </div>
              <div className="space-y-2.5">
                {articles.slice(0, 4).map((a) => (
                  <Link
                    key={a.id}
                    href={`/news/${a.slug}`}
                    className="flex items-center gap-3 rounded-xl border border-purple-500/15 bg-[#090414] p-3 transition hover:border-purple-400/50"
                  >
                    {a.coverImageUrl && (
                      <img
                        src={a.coverImageUrl}
                        alt={a.title}
                        className="h-14 w-20 shrink-0 rounded-lg border border-purple-500/20 object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase text-purple-400">
                        {a.category}
                      </p>
                      <p className="mt-0.5 line-clamp-2 font-display text-sm font-bold text-white">
                        {a.title}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {tournaments.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  Recent &amp; Live Tournaments
                </h2>
              </div>
              <div className="space-y-2.5">
                {tournaments.slice(0, 4).map((t) => (
                  <Link
                    key={t.id}
                    href={`/${t.gameSlug}/tournaments/${t.slug}`}
                    className="flex items-center justify-between rounded-xl border border-purple-500/15 bg-[#090414] p-3.5 transition hover:border-purple-400/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-white">
                        {t.name}
                      </p>
                      <p className="text-[11px] text-purple-200/70">
                        {t.gameSlug.toUpperCase()} · {t.tier} · {t.status}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-purple-300" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
