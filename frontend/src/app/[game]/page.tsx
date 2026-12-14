import Link from 'next/link'
import {
  ArrowRight,
  Building2,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react'
import {
  getPlayersList,
  getPublicCodexByGame,
  getPublicGameHubExtras,
  getPublishedArticles,
  getTeamRankings,
  getTeamsList,
  getTournamentsList,
  getTransfersList,
} from '@esportstalks/backend'
import { VideoShowcaseGrid } from '@/components/video-showcase'
import { Media } from '@/components/ui/media'
import { Card, Chip, EmptyState, SectionHeader } from '@/components/ui/primitives'
import { formatDate, formatNumber, formatPrizePool } from '@/lib/format'

export const revalidate = 60

export default async function GameOverviewPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params

  const [
    hubExtras,
    tournaments,
    rankings,
    articles,
    transfers,
    teams,
    players,
    codexData,
  ] = await Promise.all([
    getPublicGameHubExtras(gameSlug),
    getTournamentsList(gameSlug),
    getTeamRankings(gameSlug),
    getPublishedArticles(gameSlug),
    getTransfersList(gameSlug),
    getTeamsList(gameSlug),
    getPlayersList(gameSlug),
    getPublicCodexByGame(gameSlug),
  ])

  const gameName = hubExtras.game?.shortName ?? codexData.game?.shortName ?? gameSlug.toUpperCase()
  const accentColor = hubExtras.game?.accentColor ?? '#C6F135'
  const teamLogoMap = new Map(teams.map((t) => [t.id, t.logoUrl]))
  const playerPhotoMap = new Map(players.map((p) => [p.slug, p.photoUrl]))
  const featuredCodexItems = codexData.entries
    .filter((e) => Boolean(e.imageUrl && e.imageUrl.trim()))
    .slice(0, 6)

  const quickTiles = [
    { label: 'Tournaments', count: tournaments.length, href: `/${gameSlug}/tournaments` },
    { label: 'Teams', count: teams.length, href: `/${gameSlug}/teams` },
    { label: 'Players', count: players.length, href: `/${gameSlug}/players` },
    { label: 'Power rankings', count: rankings.length, href: `/${gameSlug}/rankings` },
    { label: 'Codex specs', count: codexData.entries.length, href: `/${gameSlug}/codex` },
    { label: 'Compare pros', count: players.length, href: `/${gameSlug}/compare` },
  ]

  const featuredOrgs = hubExtras.orgs.slice(0, 6)
  const featuredTeams = [...teams]
    .sort((a, b) => (b.logoUrl ? 500 : 0) + b.powerRating - ((a.logoUrl ? 500 : 0) + a.powerRating))
    .slice(0, 6)
  const featuredPlayers = [...players]
    .sort((a, b) => (b.photoUrl ? 800 : 0) + b.totalElims - ((a.photoUrl ? 800 : 0) + a.totalElims))
    .slice(0, 8)
  const featuredCreators = hubExtras.creators.slice(0, 6)
  const featuredTournaments = tournaments.slice(0, 3)
  const topRankings = rankings.slice(0, 5)
  const latestNews = articles.slice(0, 3)
  const recentTransfers = transfers.slice(0, 5)
  const gameVideos = hubExtras.game?.videoUrls ?? []
  const gameGallery = hubExtras.game?.galleryUrls ?? []

  return (
    <div className="space-y-10">
      {/* Quick Ecosystem Nav Pills */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {quickTiles.map((tile) => (
          <Link key={tile.href} href={tile.href} className="group block">
            <Card
              hover
              className="flex min-h-[54px] items-center justify-between gap-2 px-3.5 py-3"
            >
              <div className="min-w-0">
                <p className="truncate font-display text-xs font-bold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)] sm:text-sm">
                  {tile.label}
                </p>
                <p className="font-mono text-[11px] text-[#9AA6BF]">
                  {formatNumber(tile.count)} tracked
                </p>
              </div>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 text-[#9AA6BF] transition group-hover:translate-x-0.5 group-hover:text-[var(--game-accent,#C6F135)]"
                aria-hidden="true"
              />
            </Card>
          </Link>
        ))}
      </section>

      {/* Game Videos Showcase */}
      {gameVideos.length > 0 && (
        <VideoShowcaseGrid
          title={`${gameName} Highlights & Trailers`}
          videos={gameVideos}
          accentColor={accentColor}
        />
      )}

      {/* Organizations Competing in This Game */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="Clubs & Franchises"
          illustration="orgs"
          title={`${gameName} Organizations (${hubExtras.orgs.length})`}
          subtitle="Esports organizations fielding lineups, pros, and creators in this title."
          href="/orgs"
          linkLabel="All Orgs"
        />
        {featuredOrgs.length === 0 ? (
          <EmptyState
            title="No organizations linked to this title yet"
            description="Assign teams, players, or creators to an organization in the CMS to populate this section."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredOrgs.map((org) => (
              <Link key={org.id} href={`/orgs/${org.slug}`} className="group block">
                <Card hover className="flex h-full items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <Media
                      src={org.logoUrl}
                      alt={org.name}
                      slug={org.slug}
                      fallbackText={org.shortCode}
                      variant="logo"
                      className="h-12 w-12 shrink-0 rounded-xl border border-[#232B3D]"
                      sizes="48px"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Chip tone="accent">{org.shortCode}</Chip>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#9AA6BF]">
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          {org.region}
                        </span>
                      </div>
                      <h3 className="mt-1 truncate font-display text-base font-bold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)]">
                        {org.name}
                      </h3>
                      <p className="text-[11px] text-[#9AA6BF]">
                        {org.teamCount} team{org.teamCount === 1 ? '' : 's'} · {org.playerCount} pro{org.playerCount === 1 ? '' : 's'} · {org.creatorCount} creator{org.creatorCount === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                  <Building2 className="h-4 w-4 shrink-0 text-[#9AA6BF] group-hover:text-[var(--game-accent,#C6F135)]" />
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Pro Teams & Rosters */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="Active Divisions"
          illustration="rankings"
          title={`${gameName} Teams (${teams.length})`}
          subtitle="Competitive squads, tags, and power ratings in this title."
          href={`/${gameSlug}/teams`}
          linkLabel="All Teams"
        />
        {featuredTeams.length === 0 ? (
          <EmptyState
            title="No teams added for this game yet"
            description="Teams registered for this title will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredTeams.map((t) => (
              <Link key={t.id} href={`/${gameSlug}/teams/${t.slug}`} className="group block">
                <Card hover className="flex items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <Media
                      src={t.logoUrl}
                      alt={t.name}
                      slug={t.slug}
                      fallbackText={t.tag}
                      variant="logo"
                      className="h-11 w-11 shrink-0 rounded-xl border border-[#232B3D]"
                      sizes="44px"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-[#1C2333] px-2 py-0.5 font-mono text-[10px] font-bold text-[#9AA6BF]">
                          {t.tag}
                        </span>
                        <span className="text-[11px] text-[#9AA6BF]">{t.region}</span>
                      </div>
                      <h3 className="mt-1 truncate font-display text-sm font-bold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)] sm:text-base">
                        {t.name}
                      </h3>
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <span className="block text-sm font-bold text-[var(--game-accent,#C6F135)]">
                      {t.powerRating}
                    </span>
                    <span className="text-[10px] text-[#9AA6BF]">PWR</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Pro Players Roster Spotlight */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="Athletes & Pros"
          illustration="players"
          title={`${gameName} Players (${players.length})`}
          subtitle="Verified pros, in-game roles, gear configs, and career finishes."
          href={`/${gameSlug}/players`}
          linkLabel="All Players"
        />
        {featuredPlayers.length === 0 ? (
          <EmptyState
            title="No players tracked yet"
            description="Players competing in this title will appear here."
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {featuredPlayers.map((p) => (
              <Link
                key={p.id}
                href={`/${gameSlug}/players/${p.slug}`}
                className="group block"
              >
                <Card hover className="flex h-full flex-col justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <Media
                      src={p.photoUrl}
                      alt={p.ign}
                      slug={p.slug}
                      fallbackText={p.ign}
                      variant="photo"
                      className="h-12 w-12 shrink-0 rounded-xl border border-[#232B3D]"
                      sizes="48px"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)] sm:text-base">
                        {p.ign}
                      </p>
                      <p className="truncate text-xs text-[#9AA6BF]">
                        {p.teamTag ? `${p.teamTag} · ` : ''}
                        {p.role}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#232B3D] pt-2.5 font-mono text-[11px] text-[#9AA6BF]">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" aria-hidden="true" />
                      {p.nationality}
                    </span>
                    <span className="font-semibold text-[#E8ECF4]">
                      {p.totalElims > 0 ? `${formatNumber(p.totalElims)} elims` : p.status}
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Game Creators & Streamers */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="Streamers & Talent"
          illustration="creators"
          title={`${gameName} Creators (${hubExtras.creators.length})`}
          subtitle="Content creators, casters, and signed streamers representing this title."
          href="/creators"
          linkLabel="Creator Directory"
        />
        {featuredCreators.length === 0 ? (
          <EmptyState
            title="No creators assigned to this title yet"
            description="Set a creator's Primary Game to this title in the CMS to highlight them here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredCreators.map((c) => (
              <Link key={c.id} href={`/creators/${c.slug}`} className="group block">
                <Card hover className="flex items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <Media
                      src={c.photoUrl}
                      alt={c.name}
                      slug={c.slug}
                      fallbackText={c.name}
                      variant="photo"
                      className="h-12 w-12 shrink-0 rounded-xl border border-[#232B3D]"
                      sizes="48px"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Chip tone="accent">{c.category}</Chip>
                        {c.orgShortCode && <Chip>{c.orgShortCode}</Chip>}
                      </div>
                      <h3 className="mt-1 truncate font-display text-sm font-bold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)] sm:text-base">
                        {c.name}
                      </h3>
                    </div>
                  </div>
                  <Sparkles className="h-4 w-4 shrink-0 text-[#9AA6BF] group-hover:text-[var(--game-accent,#C6F135)]" />
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Tournaments */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="Championships"
          illustration="tournaments"
          title={`${gameName} Tournaments (${tournaments.length})`}
          href={`/${gameSlug}/tournaments`}
          linkLabel="All"
        />
        {featuredTournaments.length === 0 ? (
          <EmptyState
            title="No tournaments tracked yet"
            description="Tournaments for this title will appear here once scheduled."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {featuredTournaments.map((t) => {
              const prize =
                t.prizePoolInr > 0
                  ? formatPrizePool(t.prizePoolInr, 'INR')
                  : t.prizePoolUsd > 0
                    ? formatPrizePool(t.prizePoolUsd, 'USD')
                    : 'TBA'
              return (
                <Link
                  key={t.id}
                  href={`/${gameSlug}/tournaments/${t.slug}`}
                  className="group block"
                >
                  <Card hover className="flex h-full flex-col overflow-hidden">
                    <Media
                      src={t.bannerUrl || t.logoUrl}
                      alt={t.name}
                      slug={t.slug}
                      fallbackText={t.shortName}
                      variant="banner"
                      className="aspect-[16/9] w-full rounded-none"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                    <div className="space-y-1 p-4">
                      <h3 className="line-clamp-1 font-display text-base font-bold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)]">
                        {t.name}
                      </h3>
                      <p className="text-xs text-[#9AA6BF]">
                        {t.tier} · {prize} · {t.status}
                      </p>
                    </div>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* Codex Items Visual Strip */}
      {featuredCodexItems.length > 0 && (
        <section className="space-y-4">
          <SectionHeader
            eyebrow="Codex Showcase"
            illustration="codex"
            title={`${gameName} Codex Items (${codexData.entries.length})`}
            href={`/${gameSlug}/codex`}
            linkLabel="Open Full Codex"
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {featuredCodexItems.map((item) => (
              <Link
                key={item.id}
                href={`/${gameSlug}/codex?entry=${encodeURIComponent(item.slug)}`}
                className="group block"
              >
                <Card hover className="flex h-full flex-col items-center gap-2.5 p-3.5 text-center">
                  <Media
                    src={item.imageUrl}
                    alt={item.name}
                    slug={item.slug}
                    fallbackText={item.name}
                    variant="logo"
                    className="h-16 w-16 rounded-xl border border-[#232B3D] bg-[#0B0E14]"
                    sizes="64px"
                  />
                  <div className="min-w-0 w-full">
                    <p className="truncate font-display text-sm font-bold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)]">
                      {item.name}
                    </p>
                    <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
                      {item.subCategory || item.rarityOrTier || 'Codex Item'}
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 2-Col Split: Team Rankings + Latest News */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="flex flex-col overflow-hidden lg:col-span-6">
          <div className="flex items-center justify-between gap-2 border-b border-[#232B3D] px-5 py-3.5">
            <h2 className="font-display text-base font-bold text-[#E8ECF4]">
              Team rankings
            </h2>
            <Link
              href={`/${gameSlug}/rankings`}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[var(--game-accent,#C6F135)] hover:underline"
            >
              <span>Full table</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex-1 px-5 py-2">
            {topRankings.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#9AA6BF]">
                No rankings published yet.
              </p>
            ) : (
              <div className="divide-y divide-[#232B3D]">
                {topRankings.map((r) => {
                  const delta =
                    r.previousRank !== null ? r.previousRank - r.rank : 0
                  return (
                    <Link
                      key={r.teamId}
                      href={`/${gameSlug}/teams/${r.teamSlug}`}
                      className="group grid min-h-[52px] w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 font-mono text-xs font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                          #{r.rank}
                        </span>
                        <Media
                          src={teamLogoMap.get(r.teamId) ?? null}
                          alt={r.teamName}
                          slug={r.teamSlug}
                          fallbackText={r.teamTag}
                          variant="logo"
                          className="h-7 w-7 shrink-0"
                          sizes="28px"
                        />
                        <span className="rounded bg-[#1C2333] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#9AA6BF]">
                          {r.teamTag}
                        </span>
                      </div>

                      <span className="truncate font-semibold text-[#E8ECF4] transition group-hover:text-[var(--game-accent,#C6F135)]">
                        {r.teamName}
                      </span>

                      <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                        <span className="font-semibold text-[#E8ECF4]">
                          {formatNumber(r.points)} pts
                        </span>
                        <span
                          className={`min-w-[28px] rounded px-1.5 py-0.5 text-center text-[11px] font-semibold ${
                            delta > 0
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : delta < 0
                                ? 'bg-[#FF5A36]/15 text-[#FF876C]'
                                : 'bg-[#1C2333] text-[#9AA6BF]'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta < 0 ? delta : '—'}
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </Card>

        <Card className="flex flex-col overflow-hidden lg:col-span-6">
          <div className="flex items-center justify-between gap-2 border-b border-[#232B3D] px-5 py-3.5">
            <h2 className="font-display text-base font-bold text-[#E8ECF4]">
              Latest news
            </h2>
            <Link
              href={`/news?game=${encodeURIComponent(gameSlug)}`}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[var(--game-accent,#C6F135)] hover:underline"
            >
              <span>All</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex flex-1 flex-col justify-center px-5 py-2">
            {latestNews.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#9AA6BF]">
                No articles published for this title yet.
              </p>
            ) : (
              <div className="divide-y divide-[#232B3D]">
                {latestNews.map((a) => (
                  <Link
                    key={a.id}
                    href={`/news/${a.slug}`}
                    className="group grid min-h-[52px] w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Media
                        src={a.coverImageUrl}
                        alt={a.title}
                        slug={a.slug}
                        fallbackText={a.category}
                        variant="cover"
                        className="h-9 w-12 shrink-0 rounded-[8px]"
                        sizes="48px"
                      />
                      <span className="shrink-0 rounded bg-[#1C2333] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--game-accent,#C6F135)]">
                        {a.category}
                      </span>
                      <span className="truncate font-medium text-[#E8ECF4] transition group-hover:text-[var(--game-accent,#C6F135)]">
                        {a.title}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[#9AA6BF]">
                      {formatDate(a.publishedAt)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Card>
      </section>

      {/* Rostermania · recent moves */}
      <Card className="p-5">
        <div className="flex items-center justify-between gap-2 pb-3">
          <h2 className="font-display text-base font-bold text-[#E8ECF4]">
            Rostermania · recent moves
          </h2>
          <Link
            href={`/${gameSlug}/transfers`}
            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[var(--game-accent,#C6F135)] hover:underline"
          >
            <span>Wire</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {recentTransfers.length === 0 ? (
          <EmptyState title="No transfers recorded yet" />
        ) : (
          <div className="divide-y divide-[#232B3D]">
            {recentTransfers.map((tr) => (
              <div
                key={tr.id}
                className="flex min-h-[52px] flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Media
                    src={playerPhotoMap.get(tr.playerSlug) ?? null}
                    alt={tr.playerIgn}
                    slug={tr.playerSlug || tr.id}
                    fallbackText={tr.playerIgn}
                    variant="photo"
                    className="h-8 w-8 shrink-0"
                    sizes="32px"
                  />
                  <div className="min-w-0">
                    <span className="font-semibold text-[#E8ECF4]">
                      {tr.playerIgn}
                    </span>
                    <span className="ml-2 text-xs text-[#9AA6BF]">
                      {tr.fromTeamName ?? 'Free Agent'} →{' '}
                      {tr.toTeamName ?? 'Free Agent'}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-semibold capitalize text-[var(--game-accent,#C6F135)]">
                  {tr.transferType}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Game Gallery if configured */}
      {gameGallery.length > 0 && (
        <section className="space-y-4">
          <SectionHeader
            eyebrow="Media Vault"
            title={`${gameName} Photo Gallery`}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {gameGallery.map((img, i) => (
              <Card key={`${img.url}-${i}`} className="overflow-hidden">
                <Media
                  src={img.url}
                  alt={img.caption || `${gameName} photo ${i + 1}`}
                  slug={`${gameSlug}-gallery-${i}`}
                  fallbackText={gameName}
                  variant="cover"
                  className="aspect-[16/10] w-full rounded-none"
                  sizes="(max-width: 768px) 50vw, 25vw"
                />
                {img.caption && (
                  <p className="truncate px-3 py-2 text-xs text-[#9AA6BF]">
                    {img.caption}
                  </p>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
