import Link from 'next/link'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatusPill } from '@/components/ui/StatusPill'
import { Media } from '@/components/ui/Media'
import { MatchVersusCard } from './MatchVersusCard'
import { playerProfileHref } from '@/lib/player-profile'
import type {
  TournamentMatchItem,
  TournamentPlayerStatItem,
} from './BattleRoyaleEngine'

export interface CodexHeroRef {
  name: string
  slug: string
  imageUrl: string | null
}

interface TeamMatchEngineProps {
  gameSlug: string
  matches: TournamentMatchItem[]
  playerStats: TournamentPlayerStatItem[]
  teamLogos?: Record<string, string | null>
  heroIndex?: Record<string, CodexHeroRef>
}

function normHeroKey(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

function slugifyHero(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function HeroPickTile({
  gameSlug,
  heroName,
  heroIndex,
  isBan = false,
}: {
  gameSlug: string
  heroName: string
  heroIndex: Record<string, CodexHeroRef>
  isBan?: boolean
}) {
  const ref = heroIndex[normHeroKey(heroName)] ?? null
  const href = `/codex?game=${encodeURIComponent(gameSlug)}&entry=${encodeURIComponent(
    ref?.slug ?? slugifyHero(heroName)
  )}`
  const label = ref?.name ?? heroName

  return (
    <Link
      href={href}
      title={`${label} — Open in Codex`}
      aria-label={`Open ${label} in ${gameSlug.toUpperCase()} Codex`}
      className={`group relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border transition sm:h-10 sm:w-10 ${
        isBan
          ? 'border-rose-400/35 bg-rose-950/30 opacity-75 grayscale hover:opacity-100 hover:grayscale-0'
          : 'border-white/20 bg-[#120926] hover:-translate-y-0.5 hover:border-[#8E5CF6]'
      }`}
    >
      {ref?.imageUrl ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={ref.imageUrl}
          alt={label}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="px-0.5 text-center font-mono text-[8px] font-bold leading-tight text-[#D8C5FF]">
          {label.slice(0, 4)}
        </span>
      )}
    </Link>
  )
}

export function TeamMatchEngine({
  gameSlug,
  matches,
  playerStats,
  teamLogos = {},
  heroIndex = {},
}: TeamMatchEngineProps) {
  if (matches.length === 0) {
    return (
      <EmptyState
        title="No matches scheduled yet"
        description="Match results, drafts, and scores will appear here."
        actionLabel="All tournaments"
        actionHref={`/${gameSlug}/tournaments`}
      />
    )
  }

  const featuredMatch = matches.find((m) => m.status === 'live') ?? matches[0]

  const resolveLogo = (name?: string | null, direct?: string | null) =>
    direct || (name ? teamLogos[name.toLowerCase()] ?? null : null)

  return (
    <div className="space-y-6">
      {featuredMatch && (
        <MatchVersusCard
          title={featuredMatch.title || `Match ${featuredMatch.matchNumber}`}
          stageName={featuredMatch.stageName}
          status={featuredMatch.status}
          teamAName={featuredMatch.teamAName ?? 'TBD'}
          teamBName={featuredMatch.teamBName ?? 'TBD'}
          teamALogoUrl={resolveLogo(
            featuredMatch.teamAName,
            featuredMatch.teamALogoUrl
          )}
          teamBLogoUrl={resolveLogo(
            featuredMatch.teamBName,
            featuredMatch.teamBLogoUrl
          )}
          teamAScore={featuredMatch.teamAScore ?? 0}
          teamBScore={featuredMatch.teamBScore ?? 0}
        />
      )}

      <section aria-label="Series & Draft Results" className="space-y-3">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
            Series Log
          </p>
          <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase">
            Matches &amp; Drafts
          </h2>
        </div>
        <div className="space-y-4">
          {matches.map((m) => {
            const scoreA = m.teamAScore ?? 0
            const scoreB = m.teamBScore ?? 0
            const aWonSeries = m.status === 'completed' && scoreA > scoreB
            const bWonSeries = m.status === 'completed' && scoreB > scoreA
            const logoA = resolveLogo(m.teamAName, m.teamALogoUrl)
            const logoB = resolveLogo(m.teamBName, m.teamBLogoUrl)
            const boLabel =
              m.bestOf && m.bestOf > 0
                ? `Bo${m.bestOf}`
                : m.seriesMaps.length >= 4
                  ? 'Bo5'
                  : m.seriesMaps.length === 3
                    ? 'Bo3'
                    : null
            const dateStr = m.scheduledAt
              ? new Date(m.scheduledAt).toLocaleString('en-IN', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : null
            const mvps = m.seriesMaps
              .map((sm) => sm.mvp?.trim())
              .filter((v): v is string => Boolean(v))
            const anyBans = m.seriesMaps.some(
              (sm) =>
                (sm.draft?.teamABans?.length ?? 0) > 0 ||
                (sm.draft?.teamBBans?.length ?? 0) > 0
            )

            return (
              <div
                key={m.id}
                className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white"
              >
                {/* Top Schedule / Status Ribbon */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-4 py-2.5 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2">
                    {m.stageName && (
                      <span className="font-mono font-bold tracking-wider text-[#C4A8FF] uppercase">
                        {m.stageName}
                      </span>
                    )}
                    {dateStr && (
                      <span className="font-mono text-white/60">{dateStr}</span>
                    )}
                  </div>
                  <StatusPill status={m.status} />
                </div>

                {/* Series Header: Team A · Score (Bo5) · Team B */}
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 border-b border-white/10 px-4 py-3.5 sm:px-5">
                  <div className="flex min-w-0 items-center justify-end gap-2.5 text-right">
                    <span
                      className={`truncate font-heading text-sm font-extrabold sm:text-base ${
                        aWonSeries ? 'text-emerald-300' : 'text-white'
                      }`}
                    >
                      {m.teamAName ?? m.fixture?.teamATbdLabel ?? 'TBD'}
                    </span>
                    <div className="h-9 w-9 shrink-0">
                      <Media
                        src={logoA}
                        alt={m.teamAName ?? 'TBD'}
                        fallbackText={m.teamATag ?? m.teamAName ?? 'TBD'}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.5)]"
                        rounded="none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-center px-2">
                    <span className="font-mono text-lg font-black tabular-nums text-white sm:text-xl">
                      <span className={aWonSeries ? 'text-emerald-300' : ''}>
                        {scoreA}
                      </span>
                      <span className="mx-1.5 text-white/40">:</span>
                      <span className={bWonSeries ? 'text-emerald-300' : ''}>
                        {scoreB}
                      </span>
                    </span>
                    {boLabel && (
                      <span className="font-mono text-[10px] font-bold text-white/55">
                        ({boLabel})
                      </span>
                    )}
                  </div>

                  <div className="flex min-w-0 items-center justify-start gap-2.5 text-left">
                    <div className="h-9 w-9 shrink-0">
                      <Media
                        src={logoB}
                        alt={m.teamBName ?? 'TBD'}
                        fallbackText={m.teamBTag ?? m.teamBName ?? 'TBD'}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.5)]"
                        rounded="none"
                      />
                    </div>
                    <span
                      className={`truncate font-heading text-sm font-extrabold sm:text-base ${
                        bWonSeries ? 'text-emerald-300' : 'text-white'
                      }`}
                    >
                      {m.teamBName ?? m.fixture?.teamBTbdLabel ?? 'TBD'}
                    </span>
                  </div>
                </div>

                {/* Per-Game Draft Rows (Liquipedia MLBB layout) */}
                {m.seriesMaps.length > 0 ? (
                  <div className="divide-y divide-white/10">
                    {m.seriesMaps.map((sm, idx) => {
                      const aWon =
                        sm.winner === 'teamA' ||
                        (!sm.winner && sm.teamA > sm.teamB)
                      const bWon =
                        sm.winner === 'teamB' ||
                        (!sm.winner && sm.teamB > sm.teamA)
                      const picksA = sm.draft?.teamAPicks ?? []
                      const picksB = sm.draft?.teamBPicks ?? []

                      return (
                        <div
                          key={idx}
                          className="space-y-2 px-3 py-3 sm:px-5"
                        >
                          <div className="grid grid-cols-1 items-center gap-2.5 md:grid-cols-[auto_minmax(0,1fr)_120px_minmax(0,1fr)_auto]">
                            {/* Left W/L */}
                            <div className="hidden md:flex">
                              <span
                                className={`inline-flex h-7 w-7 items-center justify-center rounded-md font-mono text-xs font-extrabold ${
                                  aWon
                                    ? 'bg-emerald-500/25 text-emerald-300 ring-1 ring-emerald-400/40'
                                    : bWon
                                      ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/35'
                                      : 'bg-white/10 text-white/55'
                                }`}
                              >
                                {aWon ? 'W' : bWon ? 'L' : '–'}
                              </span>
                            </div>

                            {/* Team A Hero Picks */}
                            <div className="flex flex-wrap items-center justify-center gap-1.5 md:justify-end">
                              <span
                                className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-[10px] font-extrabold md:hidden ${
                                  aWon
                                    ? 'bg-emerald-500/25 text-emerald-300'
                                    : bWon
                                      ? 'bg-rose-500/20 text-rose-300'
                                      : 'bg-white/10 text-white/55'
                                }`}
                              >
                                {aWon ? 'W' : bWon ? 'L' : '–'}
                              </span>
                              {picksA.length > 0 ? (
                                picksA.map((hero, i) => (
                                  <HeroPickTile
                                    key={`ap-${idx}-${i}`}
                                    gameSlug={gameSlug}
                                    heroName={hero}
                                    heroIndex={heroIndex}
                                  />
                                ))
                              ) : (
                                <span className="font-mono text-[11px] text-white/40">
                                  Game {idx + 1} · {sm.teamA}
                                </span>
                              )}
                            </div>

                            {/* Center: Duration + Map */}
                            <div className="flex flex-col items-center justify-center text-center">
                              {sm.duration ? (
                                <span className="font-mono text-xs font-bold tabular-nums text-white/90">
                                  {sm.duration}
                                </span>
                              ) : (
                                <span className="font-mono text-xs font-bold tabular-nums text-[#C4A8FF]">
                                  {sm.teamA} – {sm.teamB}
                                </span>
                              )}
                              <span className="mt-0.5 text-[11px] font-semibold text-sky-300">
                                {sm.map || `Game ${idx + 1}`}
                              </span>
                            </div>

                            {/* Team B Hero Picks */}
                            <div className="flex flex-wrap items-center justify-center gap-1.5 md:justify-start">
                              {picksB.length > 0 ? (
                                picksB.map((hero, i) => (
                                  <HeroPickTile
                                    key={`bp-${idx}-${i}`}
                                    gameSlug={gameSlug}
                                    heroName={hero}
                                    heroIndex={heroIndex}
                                  />
                                ))
                              ) : (
                                <span className="font-mono text-[11px] text-white/40">
                                  {sm.teamB} · Game {idx + 1}
                                </span>
                              )}
                              <span
                                className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-[10px] font-extrabold md:hidden ${
                                  bWon
                                    ? 'bg-emerald-500/25 text-emerald-300'
                                    : aWon
                                      ? 'bg-rose-500/20 text-rose-300'
                                      : 'bg-white/10 text-white/55'
                                }`}
                              >
                                {bWon ? 'W' : aWon ? 'L' : '–'}
                              </span>
                            </div>

                            {/* Right W/L */}
                            <div className="hidden md:flex">
                              <span
                                className={`inline-flex h-7 w-7 items-center justify-center rounded-md font-mono text-xs font-extrabold ${
                                  bWon
                                    ? 'bg-emerald-500/25 text-emerald-300 ring-1 ring-emerald-400/40'
                                    : aWon
                                      ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/35'
                                      : 'bg-white/10 text-white/55'
                                }`}
                              >
                                {bWon ? 'W' : aWon ? 'L' : '–'}
                              </span>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="px-5 py-3 text-xs text-white/55">
                    Per-game draft picks, bans, durations, and maps will appear once recorded.
                  </p>
                )}

                {/* MVPs Bar */}
                {mvps.length > 0 && (
                  <div className="border-t border-amber-400/25 bg-amber-500/10 px-4 py-2 text-center text-xs text-amber-200">
                    <span className="font-mono font-bold uppercase">MVPs:</span>{' '}
                    <span className="font-semibold">{mvps.join(', ')}</span>
                  </div>
                )}

                {/* Collapsible Bans Drawer */}
                {anyBans && (
                  <details className="border-t border-white/10 bg-white/[0.02]">
                    <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2 text-xs font-bold text-white/75 hover:bg-white/[0.04] hover:text-white">
                      <span>Bans</span>
                      <span className="rounded border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                        Show / Hide
                      </span>
                    </summary>
                    <div className="space-y-2 border-t border-white/10 px-4 py-3">
                      {m.seriesMaps.map((sm, idx) => {
                        const bansA = sm.draft?.teamABans ?? []
                        const bansB = sm.draft?.teamBBans ?? []
                        if (!bansA.length && !bansB.length) return null
                        return (
                          <div
                            key={`ban-${idx}`}
                            className="grid grid-cols-1 items-center gap-2 md:grid-cols-[minmax(0,1fr)_100px_minmax(0,1fr)]"
                          >
                            <div className="flex flex-wrap justify-center gap-1 md:justify-end">
                              {bansA.map((hero, i) => (
                                <HeroPickTile
                                  key={`ab-${idx}-${i}`}
                                  gameSlug={gameSlug}
                                  heroName={hero}
                                  heroIndex={heroIndex}
                                  isBan
                                />
                              ))}
                            </div>
                            <span className="text-center font-mono text-[10px] font-bold text-white/50 uppercase">
                              Game {idx + 1}
                            </span>
                            <div className="flex flex-wrap justify-center gap-1 md:justify-start">
                              {bansB.map((hero, i) => (
                                <HeroPickTile
                                  key={`bb-${idx}-${i}`}
                                  gameSlug={gameSlug}
                                  heroName={hero}
                                  heroIndex={heroIndex}
                                  isBan
                                />
                              ))}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </details>
                )}

                {/* Casters Footer */}
                {m.casters && m.casters.length > 0 && (
                  <div className="border-t border-white/10 bg-black/20 px-4 py-2 text-center text-xs text-white/70">
                    <span className="font-mono font-bold text-white/50 uppercase">
                      Casters:
                    </span>{' '}
                    <span className="font-medium text-sky-300">
                      {m.casters.join(', ')}
                    </span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {playerStats.length > 0 && (
        <section aria-label="Player stats" className="space-y-3">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
              Individual Leaderboard
            </p>
            <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase">
              Top Performers
            </h2>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111115] text-white">
            <table className="w-full min-w-[420px] border-collapse text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#15151A] font-mono text-[10px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                <tr>
                  <th className="px-4 py-3.5">Player</th>
                  <th className="px-4 py-3.5 text-right">Elims</th>
                  <th className="px-4 py-3.5 text-right">Assists</th>
                  <th className="px-4 py-3.5 text-right">MVPs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {playerStats.slice(0, 10).map((p) => (
                  <tr key={p.playerId} className="transition hover:bg-white/[0.04]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#120926]">
                          <Media
                            src={p.playerPhotoUrl}
                            alt={p.playerIgn}
                            fallbackText={p.playerIgn}
                            className="h-full w-full"
                            imgClassName="h-full w-full object-cover object-top"
                            rounded="none"
                          />
                        </div>
                        <div>
                          {p.playerSlug ? (
                            <Link
                              href={playerProfileHref(gameSlug, p.playerSlug)}
                              className="font-heading font-bold text-white hover:text-[#C4A8FF] hover:underline"
                            >
                              {p.playerIgn}
                            </Link>
                          ) : (
                            <span className="font-heading font-bold text-white">
                              {p.playerIgn}
                            </span>
                          )}
                          {p.teamTag && (
                            <span className="ml-2 font-mono text-xs text-white/55">
                              {p.teamTag}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#C4A8FF]">
                      {p.elims}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-white/75">
                      {p.assists}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-amber-300">
                      {p.mvps}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
