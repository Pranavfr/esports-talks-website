import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ExternalLink, ShieldCheck, Trophy } from 'lucide-react'
import {
  getPublicEntityCredits,
  getPublicTournamentDetail,
  isHeadToHeadEngine,
} from '@esportstalks/backend'
import { PhotoGallerySection } from '@/components/photo-gallery-section'
import { WikiCreditsBar } from '@/components/wiki-credits-bar'

export const revalidate = 30

export default async function TournamentDetailPage({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}) {
  const { game, slug } = await params
  const tournament = await getPublicTournamentDetail(game, slug)
  if (!tournament) notFound()
  const credits = await getPublicEntityCredits('tournament', tournament.id)

  const isSeries = isHeadToHeadEngine(tournament.engineType)

  return (
    <div className="space-y-8">
      {/* Tournament Header Card */}
      <div className="overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0E071D]">
        {tournament.bannerUrl && (
          <img
            src={tournament.bannerUrl}
            alt={tournament.name}
            className="h-48 w-full border-b border-purple-500/20 object-cover sm:h-64"
          />
        )}
        <div className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold uppercase text-purple-300">
                {tournament.tier} · {tournament.organizer} · {tournament.venue}
              </span>
              {tournament.isLan && (
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                  LAN Event
                </span>
              )}
              {tournament.isOfficialCircuit && (
                <span className="rounded bg-purple-500/25 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                  Official Circuit
                </span>
              )}
              {tournament.verifiedLocked && (
                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                  <ShieldCheck className="h-3 w-3" /> Verified
                </span>
              )}
            </div>
            <span className="rounded bg-purple-600/35 px-2.5 py-0.5 font-bold uppercase text-purple-100">
              {tournament.status}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-4">
            {tournament.logoUrl && (
              <img
                src={tournament.logoUrl}
                alt={tournament.shortName}
                className="h-16 w-16 shrink-0 rounded-2xl border border-purple-500/30 bg-[#090414] object-cover shadow-lg shadow-purple-950/40"
              />
            )}
            <h2 className="font-display text-2xl font-black text-white sm:text-3xl">
              {tournament.name}
            </h2>
          </div>
          {tournament.formatSummary && (
            <p className="mt-2 text-sm text-purple-100/75">
              {tournament.formatSummary}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-end justify-between gap-4 text-xs">
            <div className="flex flex-wrap gap-6">
              <div>
                <p className="text-purple-300/60">Prize Pool</p>
                <p className="font-mono text-base font-bold text-white">
                  ₹{tournament.prizePoolInr.toLocaleString('en-IN')} ≈ $
                  {tournament.prizePoolUsd.toLocaleString('en-US')}
                </p>
              </div>
              <div>
                <p className="text-purple-300/60">Schedule</p>
                <p className="font-semibold text-white">
                  {new Date(tournament.startsAt).toLocaleDateString('en-IN')} –{' '}
                  {new Date(tournament.endsAt).toLocaleDateString('en-IN')}
                </p>
              </div>
            </div>

            {tournament.sourceUrl && (
              <a
                href={tournament.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-purple-300 hover:text-white hover:underline"
              >
                Official Source / Proof <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Final Placements & Prize Distribution */}
      {tournament.participants.length > 0 && (
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <Trophy className="h-5 w-5 text-amber-400" />
            Final Placements &amp; Participating Teams (
            {tournament.participants.length})
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-purple-500/20 bg-[#0D061B]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-purple-500/20 bg-purple-950/35 text-[11px] font-bold uppercase tracking-wider text-purple-300">
                <tr>
                  <th className="px-4 py-3">Pos</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3">Seed</th>
                  <th className="px-4 py-3 text-right">Circuit Pts</th>
                  <th className="px-4 py-3 text-right">Prize (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-500/10">
                {tournament.participants.map((p) => (
                  <tr key={p.id} className="hover:bg-purple-950/25">
                    <td className="px-4 py-3 font-mono font-bold text-amber-300">
                      {p.finalPlacement ? `#${p.finalPlacement}` : '—'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-white">
                      <Link
                        href={`/${game}/teams/${p.teamSlug}`}
                        className="hover:text-purple-300"
                      >
                        {p.teamName}{' '}
                        <span className="text-xs text-purple-300/60">
                          [{p.teamTag}]
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs uppercase text-purple-300/75">
                      {p.seedType}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-purple-200">
                      {p.circuitPointsEarned > 0 ? p.circuitPointsEarned : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-white">
                      {p.prizeWonInr > 0
                        ? `₹${p.prizeWonInr.toLocaleString('en-IN')}`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Battle Royale Overall Standings */}
      {!isSeries && (
        <section className="space-y-3">
          <h3 className="font-display text-xl font-bold text-white">
            Overall Points Standings
          </h3>
          {tournament.standings.length === 0 ? (
            <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6 text-sm text-purple-200/70">
              Match-by-match points standings will appear here as soon as
              matches are scored in the CMS.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-purple-500/20 bg-[#0D061B]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-purple-500/20 bg-purple-950/35 text-[11px] font-bold uppercase tracking-wider text-purple-300">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Team</th>
                    <th className="px-4 py-3 text-right">Matches</th>
                    <th className="px-4 py-3 text-right">WWCD</th>
                    <th className="px-4 py-3 text-right">Place Pts</th>
                    <th className="px-4 py-3 text-right">Elim Pts</th>
                    <th className="px-4 py-3 text-right">Total Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-500/10">
                  {tournament.standings.map((row) => (
                    <tr key={row.teamId} className="hover:bg-purple-950/25">
                      <td className="px-4 py-3 font-mono font-bold text-purple-300">
                        #{row.rank}
                      </td>
                      <td className="px-4 py-3 font-semibold text-white">
                        {row.teamName}{' '}
                        <span className="text-xs text-purple-300/60">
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
          )}
        </section>
      )}

      {/* Match-by-Match Results (Both Series/Bracket & BR Logs) */}
      {tournament.matches.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-xl font-bold text-white">
            {isSeries ? 'Series & Bracket Results' : 'Match-by-Match Logs'} (
            {tournament.matches.length})
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tournament.matches.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    {m.stageName && (
                      <span className="rounded bg-purple-600/35 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                        {m.stageName}
                      </span>
                    )}
                    <span className="font-bold text-white">{m.title}</span>
                  </div>
                  <span className="uppercase text-purple-300/75">
                    {m.mapName ?? m.status}
                  </span>
                </div>

                {isSeries ? (
                  <div className="mt-3 space-y-3">
                    <div className="flex items-center justify-between rounded-xl border border-purple-500/15 bg-purple-950/30 px-4 py-3">
                      <span className="font-display text-base font-bold text-white">
                        {m.teamAName ?? 'Team A'}{' '}
                        <span className="text-xs text-purple-300/70">
                          [{m.teamATag}]
                        </span>
                      </span>
                      <span className="font-mono text-xl font-black text-purple-300">
                        {m.teamAScore} – {m.teamBScore}
                      </span>
                      <span className="font-display text-base font-bold text-white">
                        {m.teamBName ?? 'Team B'}{' '}
                        <span className="text-xs text-purple-300/70">
                          [{m.teamBTag}]
                        </span>
                      </span>
                    </div>
                    {m.seriesMaps.length > 0 && (
                      <div className="flex flex-wrap gap-2 text-xs">
                        {m.seriesMaps.map((mp, idx) => (
                          <span
                            key={idx}
                            className="rounded-lg border border-purple-500/20 bg-black/30 px-2.5 py-1 font-mono text-purple-200"
                          >
                            {mp.map}: {mp.teamA}–{mp.teamB}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 space-y-1 text-xs">
                    {m.brResults.slice(0, 5).map((b) => (
                      <div
                        key={b.teamId}
                        className="flex justify-between rounded bg-purple-950/20 px-2.5 py-1"
                      >
                        <span className="text-white">
                          #{b.placement} {b.teamName} [{b.teamTag}]{' '}
                          {b.isWwcd ? '🍗' : ''}
                        </span>
                        <span className="font-mono text-purple-300">
                          {b.elims} kills · {b.totalPoints} pts
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Top Fraggers / Player Leaderboard */}
      {tournament.playerStats.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-xl font-bold text-white">
            Tournament Player Leaderboard
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-purple-500/20 bg-[#0D061B]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-purple-500/20 bg-purple-950/35 text-[11px] font-bold uppercase tracking-wider text-purple-300">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3 text-right">Matches</th>
                  <th className="px-4 py-3 text-right">Elims</th>
                  <th className="px-4 py-3 text-right">Assists</th>
                  <th className="px-4 py-3 text-right">MVPs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-500/10">
                {tournament.playerStats.map((ps, idx) => (
                  <tr key={ps.playerId} className="hover:bg-purple-950/25">
                    <td className="px-4 py-2.5 font-mono text-purple-300">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-white">
                      {ps.playerSlug ? (
                        <Link
                          href={`/${game}/players/${ps.playerSlug}`}
                          className="hover:text-purple-300"
                        >
                          {ps.playerIgn}
                        </Link>
                      ) : (
                        ps.playerIgn
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-purple-300">
                      {ps.teamTag ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-purple-200">
                      {ps.matchesPlayed}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-black text-white">
                      {ps.elims}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-purple-200">
                      {ps.assists}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-amber-300">
                      {ps.mvps > 0 ? ps.mvps : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <PhotoGallerySection
        title={`${tournament.shortName || tournament.name} Gallery`}
        images={tournament.galleryUrls}
      />

      <WikiCreditsBar credits={credits} entityLabel="tournament" />
    </div>
  )
}
