import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react'
import { getPublicEntityCredits, getPublicPlayerProfile } from '@esportstalks/backend'
import { PhotoGallerySection } from '@/components/photo-gallery-section'
import { SocialPills } from '@/components/social-pills'
import { WikiCreditsBar } from '@/components/wiki-credits-bar'

export const revalidate = 60

export default async function PlayerProfilePage({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}) {
  const { game, slug } = await params
  const player = await getPublicPlayerProfile(game, slug)
  if (!player) notFound()
  const credits = await getPublicEntityCredits('player', player.id)

  const avgElims =
    player.matchesPlayed > 0
      ? (player.totalElims / player.matchesPlayed).toFixed(2)
      : '—'

  const gear = (player.gearConfig ?? {}) as Record<string, string | undefined>
  const device = gear.device
  const controlLayout = gear.controlLayout
  const gyroSensitivity = gear.gyroSensitivity
  const sensitivityCode = gear.sensitivityCode

  const knownGearKeys = new Set([
    'device',
    'controlLayout',
    'gyroSensitivity',
    'sensitivityCode',
  ])
  const extraGearEntries = Object.entries(gear).filter(
    ([k, v]) => !knownGearKeys.has(k) && Boolean(v)
  )

  const controlPills = controlLayout
    ? controlLayout
        .split(/[+,]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : []

  const gyroParts = gyroSensitivity
    ? gyroSensitivity
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((part) => {
          const match = part.match(/^(\d+%?)\s*(.*)$/)
          return match
            ? { value: match[1], label: match[2] || 'SENSITIVITY' }
            : { value: part, label: 'GYRO' }
        })
    : []

  return (
    <div className="space-y-4">
      {/* Top Back Link */}
      <div className="flex items-center justify-between">
        <Link
          href={`/${game}/players`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-300/80 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All {game.toUpperCase()} players</span>
        </Link>
      </div>

      {/* Hero Bento Card */}
      <section
        className="relative overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6 sm:p-8"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(168,85,247,0.035) 0px, rgba(168,85,247,0.035) 1px, transparent 1px, transparent 10px)',
        }}
      >
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0 space-y-3">
            {/* Status + Role */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {player.status}
              </span>
              <span className="text-purple-300">{player.role}</span>
            </div>

            {/* Huge IGN */}
            <h2 className="font-display text-4xl font-black uppercase tracking-tight text-white sm:text-6xl">
              {player.ign}
            </h2>

            {/* Real Name · Nationality · DOB */}
            <p className="text-sm text-purple-200/75">
              {player.realName ? `${player.realName} · ` : ''}
              {player.nationality}
              {player.dateOfBirth ? ` · Born ${player.dateOfBirth}` : ''}
            </p>

            {/* Bio if present */}
            {player.bio && (
              <p className="max-w-2xl text-xs leading-relaxed text-purple-100/80">
                {player.bio}
              </p>
            )}

            {/* Org & Game Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {player.currentOrg ? (
                <Link
                  href={`/orgs/${player.currentOrg.slug}`}
                  className="inline-flex items-center rounded-full border border-purple-500/25 bg-[#150B2B] px-3.5 py-1 text-xs font-semibold text-purple-100 transition hover:border-purple-400/60 hover:text-white"
                >
                  {player.currentOrg.name}
                </Link>
              ) : (
                <span className="inline-flex items-center rounded-full border border-purple-500/25 bg-[#150B2B] px-3.5 py-1 text-xs font-semibold text-purple-100">
                  {player.teamName ?? 'Free Agent'}
                </span>
              )}

              <Link
                href={`/${game}`}
                className="inline-flex items-center rounded-full border border-purple-400/50 bg-purple-600/20 px-3.5 py-1 text-xs font-semibold text-purple-200 transition hover:bg-purple-600/35 hover:text-white"
              >
                Plays {game.toUpperCase()}
              </Link>
            </div>

            {/* Socials */}
            <div className="pt-1">
              <SocialPills socials={player.socials} />
            </div>
          </div>

          {/* Right Tilted Monogram / Photo Badge */}
          <div className="shrink-0">
            {player.photoUrl ? (
              <img
                src={player.photoUrl}
                alt={player.ign}
                className="h-20 w-20 rotate-3 rounded-2xl border-2 border-purple-400/60 bg-[#090414] object-cover shadow-lg shadow-purple-950/60 sm:h-24 sm:w-24"
              />
            ) : (
              <div className="flex h-20 w-20 rotate-3 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-violet-700 font-display text-2xl font-black tracking-tight text-white shadow-lg shadow-purple-950/60 sm:h-24 sm:w-24 sm:text-3xl">
                {player.ign.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bento Grid: Left Stats/Career/Tournaments (7 cols) | Right Loadout (5 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-4 lg:col-span-7">
          {/* 3-Card KPI Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-gradient-to-br from-purple-600 to-violet-700 p-5 text-white shadow-md shadow-purple-950/40">
              <p className="text-[11px] font-bold uppercase tracking-wider text-purple-100/80">
                Total Finishes
              </p>
              <p className="mt-2 font-mono text-3xl font-black tracking-tight sm:text-4xl">
                {player.totalElims.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-purple-300/70">
                Matches
              </p>
              <p className="mt-2 font-mono text-3xl font-black tracking-tight text-white sm:text-4xl">
                {player.matchesPlayed.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-purple-300/70">
                Avg / Match
              </p>
              <p className="mt-2 font-mono text-3xl font-black tracking-tight text-purple-300 sm:text-4xl">
                {avgElims}
              </p>
            </div>
          </div>

          {/* Career Card */}
          <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-white">
                Career
              </h3>
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-300/70">
                {player.tenures.length}{' '}
                {player.tenures.length === 1 ? 'ORGANIZATION' : 'ORGANIZATIONS'}
              </span>
            </div>

            {player.tenures.length === 0 ? (
              <p className="mt-3 text-xs text-purple-200/70">
                No organization tenures recorded yet.
              </p>
            ) : (
              <div className="mt-4 space-y-4 border-l border-purple-500/25 pl-4">
                {player.tenures.map((t) => (
                  <div key={t.id} className="relative space-y-2 text-xs">
                    <span
                      className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ${
                        t.isCurrent ? 'bg-purple-400' : 'bg-purple-800'
                      }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {t.orgSlug ? (
                        <Link
                          href={`/orgs/${t.orgSlug}`}
                          className="font-display text-sm font-bold text-white transition hover:text-purple-300"
                        >
                          {t.orgName}
                        </Link>
                      ) : (
                        <strong className="font-display text-sm font-bold text-white">
                          {t.orgName}
                        </strong>
                      )}
                      {t.sourceUrl && (
                        <a
                          href={t.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-300 hover:text-white"
                        >
                          Proof <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-purple-500/25 bg-[#150B2B] px-2.5 py-0.5 text-[11px] font-semibold text-purple-200">
                        {t.role} · {t.tenureType}
                      </span>
                      {t.isCurrent && (
                        <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                          Active
                        </span>
                      )}
                    </div>

                    <p className="font-mono text-[11px] text-purple-300/70">
                      {new Date(t.joinedAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      →{' '}
                      {t.leftAt
                        ? new Date(t.leftAt).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : 'Present'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tournament Finishes Card */}
          <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-white">
                Tournament finishes
              </h3>
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-300/70">
                {player.tournamentStats.length} EVENTS
              </span>
            </div>

            {player.tournamentStats.length === 0 ? (
              <div className="mt-3 space-y-4">
                <p className="text-xs text-purple-200/70">
                  No per-tournament breakdown recorded yet.
                </p>
                <div className="grid grid-cols-4 gap-2.5">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-14 rounded-xl border border-dashed border-purple-500/25 bg-[#090414]"
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-purple-500/20 text-[10px] font-bold uppercase tracking-wider text-purple-300">
                    <tr>
                      <th className="py-2 pr-3">Tournament</th>
                      <th className="px-2 py-2">Tier</th>
                      <th className="px-2 py-2 text-right">Pos</th>
                      <th className="px-2 py-2 text-right">Matches</th>
                      <th className="px-2 py-2 text-right">Kills</th>
                      <th className="px-2 py-2 text-right">Damage</th>
                      <th className="pl-2 py-2 text-right">Proof</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-500/10">
                    {player.tournamentStats.map((s) => (
                      <tr key={s.id} className="hover:bg-purple-950/25">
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
                        <td className="px-2 py-2.5 text-right font-mono font-bold text-amber-300">
                          {s.teamPlacement ? `#${s.teamPlacement}` : '—'}
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono text-purple-200">
                          {s.matchesPlayed}
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono font-bold text-white">
                          {s.elims}
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono text-purple-200/80">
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
                              Link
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

          {/* Stats Verification (when present) */}
          {(player.baselineElims > 0 ||
            player.statsSourceNote ||
            player.statsSourceUrls.length > 0) && (
            <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 text-xs">
              <p className="inline-flex items-center gap-1.5 font-bold text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Stats Verification &amp; Baseline
              </p>
              {player.baselineElims > 0 && (
                <p className="mt-1.5 text-purple-200/80">
                  Verified Baseline:{' '}
                  <strong className="text-white">{player.baselineElims}</strong>{' '}
                  finishes across{' '}
                  <strong className="text-white">{player.baselineMatches}</strong>{' '}
                  matches
                  {player.baselineCutoffDate
                    ? ` (as of ${player.baselineCutoffDate})`
                    : ''}
                  .
                </p>
              )}
              {player.statsSourceNote && (
                <p className="mt-1 text-purple-200/75">
                  {player.statsSourceNote}
                </p>
              )}
              {player.statsSourceUrls.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-3">
                  {player.statsSourceUrls.map((url, idx) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-300 hover:underline"
                    >
                      Source #{idx + 1} <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Loadout */}
        <aside className="lg:col-span-5">
          <div className="flex h-full flex-col justify-between space-y-5 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 sm:p-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-white">
                  Loadout
                </h3>
                <span className="text-[11px] font-bold uppercase tracking-wider text-purple-300/70">
                  DEVICE &amp; SENSITIVITY
                </span>
              </div>

              {!device &&
              controlPills.length === 0 &&
              gyroParts.length === 0 &&
              !sensitivityCode &&
              extraGearEntries.length === 0 ? (
                <p className="text-xs text-purple-200/70">
                  No gear or sensitivity settings added yet.
                </p>
              ) : (
                <div className="space-y-5">
                  {device && (
                    <div className="border-b border-purple-500/15 pb-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                        DEVICE
                      </p>
                      <p className="mt-1.5 font-display text-base font-bold text-white">
                        {device}
                      </p>
                    </div>
                  )}

                  {controlPills.length > 0 && (
                    <div className="border-b border-purple-500/15 pb-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                        CONTROL LAYOUT
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {controlPills.map((pill) => (
                          <span
                            key={pill}
                            className="rounded-full border border-purple-500/25 bg-[#150B2B] px-3 py-1 text-xs font-semibold text-purple-100"
                          >
                            {pill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {gyroParts.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                        GYRO SENSITIVITY
                      </p>
                      <div
                        className={`mt-2 grid gap-3 ${
                          gyroParts.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                        }`}
                      >
                        {gyroParts.map((part, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-purple-500/20 bg-[#090414] p-4"
                          >
                            <p className="font-mono text-2xl font-black text-purple-300">
                              {part.value}
                            </p>
                            <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                              {part.label}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {extraGearEntries.length > 0 && (
                    <div className="grid grid-cols-2 gap-3">
                      {extraGearEntries.map(([key, value]) => (
                        <div
                          key={key}
                          className="rounded-xl border border-purple-500/20 bg-[#090414] p-3.5"
                        >
                          <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                            {key.replace(/([A-Z])/g, ' $1')}
                          </p>
                          <p className="mt-1 font-mono text-xs font-semibold text-white">
                            {String(value)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {sensitivityCode && (
              <div className="pt-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                  SENSITIVITY CODE
                </p>
                <div className="mt-2 rounded-xl border border-dashed border-purple-400/50 bg-[#090414] px-4 py-3 font-mono text-sm font-bold tracking-wide text-purple-300">
                  {sensitivityCode}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      <PhotoGallerySection
        title={`${player.ign} Photo Gallery`}
        images={player.galleryUrls}
      />

      <WikiCreditsBar credits={credits} entityLabel="player profile" />
    </div>
  )
}
