import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ExternalLink, ShieldCheck } from 'lucide-react'
import { getPublicPlayerProfile } from '@esportstalks/backend'
import { SocialPills } from '@/components/social-pills'

export const revalidate = 60

export default async function PlayerProfilePage({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}) {
  const { game, slug } = await params
  const player = await getPublicPlayerProfile(game, slug)
  if (!player) notFound()

  const avgElims =
    player.matchesPlayed > 0
      ? (player.totalElims / player.matchesPlayed).toFixed(2)
      : '—'
  const gearEntries = Object.entries(player.gearConfig ?? {}).filter(
    ([, v]) => Boolean(v)
  )

  return (
    <div className="space-y-6">
      {/* Player Header */}
      <div className="rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            {player.photoUrl ? (
              <img
                src={player.photoUrl}
                alt={player.ign}
                className="h-20 w-20 rounded-2xl border border-purple-500/30 bg-black/40 object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-purple-500/30 bg-purple-950/60 font-display text-2xl font-black text-purple-300">
                {player.ign.slice(0, 2).toUpperCase()}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold uppercase text-purple-300">
                  {player.role}
                </span>
                <span className="text-purple-400/60">·</span>
                {player.currentOrg ? (
                  <Link
                    href={`/orgs/${player.currentOrg.slug}`}
                    className="font-bold text-purple-200 hover:text-white hover:underline"
                  >
                    {player.currentOrg.name} [{player.currentOrg.shortCode}]
                  </Link>
                ) : (
                  <span className="text-purple-200/80">
                    {player.teamName ?? 'Free Agent'}
                  </span>
                )}
                <span className="rounded bg-purple-600/30 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-100">
                  {player.status}
                </span>
              </div>

              <h2 className="mt-1 font-display text-3xl font-black text-white">
                {player.ign}
              </h2>
              <p className="text-sm text-purple-200/75">
                {player.realName ? `${player.realName} · ` : ''}
                {player.nationality}
                {player.dateOfBirth ? ` · Born ${player.dateOfBirth}` : ''}
              </p>

              <div className="mt-3">
                <SocialPills socials={player.socials} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-right">
            <div>
              <p className="text-xs text-purple-300/65">Total Finishes</p>
              <p className="font-mono text-2xl font-black text-white">
                {player.totalElims.toLocaleString('en-IN')}
              </p>
            </div>
            <div>
              <p className="text-xs text-purple-300/65">Matches</p>
              <p className="font-mono text-2xl font-black text-purple-200">
                {player.matchesPlayed.toLocaleString('en-IN')}
              </p>
            </div>
            <div>
              <p className="text-xs text-purple-300/65">Avg / Match</p>
              <p className="font-mono text-2xl font-black text-purple-300">
                {avgElims}
              </p>
            </div>
          </div>
        </div>

        {player.bio && (
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-purple-100/80">
            {player.bio}
          </p>
        )}

        {(player.baselineElims > 0 ||
          player.statsSourceNote ||
          player.statsSourceUrls.length > 0) && (
          <div className="mt-4 rounded-xl border border-purple-500/20 bg-purple-950/25 p-3.5 text-xs">
            <p className="inline-flex items-center gap-1.5 font-bold text-purple-200">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Stats Verification &amp; Baseline Justification
            </p>
            {player.baselineElims > 0 && (
              <p className="mt-1 text-purple-200/80">
                Pre-tracked / Verified Baseline:{' '}
                <strong>{player.baselineElims}</strong> finishes across{' '}
                <strong>{player.baselineMatches}</strong> matches
                {player.baselineCutoffDate
                  ? ` (as of ${player.baselineCutoffDate})`
                  : ''}
                .
              </p>
            )}
            {player.statsSourceNote && (
              <p className="mt-1 text-purple-100/75">
                {player.statsSourceNote}
              </p>
            )}
            {player.statsSourceUrls.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {player.statsSourceUrls.map((url, idx) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-300 hover:text-white hover:underline"
                  >
                    Source #{idx + 1} <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Career Org History */}
      <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6">
        <h3 className="font-display text-lg font-bold text-white">
          Organization &amp; Career History ({player.tenures.length})
        </h3>
        {player.tenures.length === 0 ? (
          <p className="mt-2 text-xs text-purple-200/70">
            No past organization tenures recorded yet.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {player.tenures.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-500/15 bg-purple-950/25 px-4 py-3 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {t.orgSlug ? (
                      <Link
                        href={`/orgs/${t.orgSlug}`}
                        className="font-bold text-white hover:text-purple-300"
                      >
                        {t.orgName}
                      </Link>
                    ) : (
                      <strong className="text-white">{t.orgName}</strong>
                    )}
                    <span className="rounded bg-purple-600/25 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                      {t.role} · {t.tenureType}
                    </span>
                    {t.isCurrent && (
                      <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-purple-200/70">
                    {new Date(t.joinedAt).toLocaleDateString('en-IN')} –{' '}
                    {t.leftAt
                      ? new Date(t.leftAt).toLocaleDateString('en-IN')
                      : 'Present'}
                  </p>
                </div>
                {t.sourceUrl && (
                  <a
                    href={t.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-purple-300 hover:underline"
                  >
                    Proof <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tournament Career Stats */}
      <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6">
        <h3 className="font-display text-lg font-bold text-white">
          Tournament Performance &amp; Finishes ({player.tournamentStats.length})
        </h3>
        {player.tournamentStats.length === 0 ? (
          <p className="mt-2 text-xs text-purple-200/70">
            No per-tournament breakdown recorded yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-purple-500/20 text-[11px] uppercase text-purple-300">
                <tr>
                  <th className="py-2 pr-3">Tournament</th>
                  <th className="px-2 py-2">Tier</th>
                  <th className="px-2 py-2 text-right">Pos</th>
                  <th className="px-2 py-2 text-right">Matches</th>
                  <th className="px-2 py-2 text-right">Kills</th>
                  <th className="px-2 py-2 text-right">Assists</th>
                  <th className="px-2 py-2 text-right">Damage</th>
                  <th className="pl-2 py-2 text-right">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-500/10">
                {player.tournamentStats.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-3 font-semibold text-white">
                      {s.tournamentSlug ? (
                        <Link
                          href={`/${game}/tournaments/${s.tournamentSlug}`}
                          className="hover:text-purple-300"
                        >
                          {s.tournamentShortName}
                        </Link>
                      ) : (
                        s.tournamentName
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-purple-300">
                      {s.tournamentTier}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono text-amber-300">
                      {s.teamPlacement ? `#${s.teamPlacement}` : '—'}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono text-purple-200">
                      {s.matchesPlayed}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono font-bold text-white">
                      {s.elims}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono text-purple-200">
                      {s.assists}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono text-purple-200">
                      {s.damage.toLocaleString('en-IN')}
                    </td>
                    <td className="pl-2 py-2.5 text-right">
                      {s.sourceUrl ? (
                        <a
                          href={s.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-purple-300 hover:underline"
                        >
                          Proof
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Gear & Sensitivity Settings */}
      <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6">
        <h3 className="font-display text-lg font-bold text-white">
          Gear, Device &amp; Sensitivity Settings
        </h3>
        {gearEntries.length === 0 ? (
          <p className="mt-2 text-xs text-purple-200/70">
            No gear or sensitivity settings added yet. Update via CMS.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {gearEntries.map(([key, value]) => (
              <div
                key={key}
                className="rounded-xl border border-purple-500/15 bg-purple-950/25 p-3"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-purple-400">
                  {key.replace(/([A-Z])/g, ' $1')}
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-white">
                  {String(value)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
