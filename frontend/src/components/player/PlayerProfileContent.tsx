import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ExternalLink } from 'lucide-react'
import {
  cachedPlayerProfile,
  cachedEntityCredits,
  cachedShellData,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { WikiLayout } from '@/components/wiki/WikiLayout'
import { InShort } from '@/components/wiki/InShort'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { HowItWorks } from '@/components/ui/HowItWorks'
import { Term } from '@/components/ui/Term'
import { GalleryLightbox } from '@/components/ui/GalleryLightbox'
import { EmptyState } from '@/components/ui/EmptyState'
import { CopySensitivityButton } from '@/components/player/CopySensitivityButton'
import { formatDateShort, formatPrizePool } from '@/lib/format'
import { teamProfileHref, tournamentProfileHref } from '@/lib/profile-hrefs'

const SOCIAL_ICON_PATHS: Record<string, string> = {
  kick: '/social-icons/kick.svg',
  instagram: '/social-icons/instagram.svg',
  youtube: '/social-icons/youtube.svg',
  x: '/social-icons/x.svg',
  twitch: '/social-icons/twitch.svg',
  liquipedia: '/social-icons/liquipedia.svg',
}

const SOCIAL_HOVER_COLORS: Record<string, string> = {
  kick: 'hover:text-[#53FC19]',
  instagram: 'hover:text-[#FF0069]',
  youtube: 'hover:text-[#FF0000]',
  x: 'hover:text-[#000000]',
  twitch: 'hover:text-[#9146FF]',
  liquipedia: 'hover:text-[#00162C]',
}

function computeAge(dob?: string | null): string | null {
  if (!dob) return null
  const birth = new Date(dob)
  if (Number.isNaN(birth.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - birth.getFullYear()
  const m = now.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age -= 1
  return `${formatDateShort(birth)} (${age} yrs)`
}

export default async function PlayerProfileContent({
  gameSlug,
  slug,
}: {
  gameSlug: string
  slug: string
}) {
  const [player, shell] = await Promise.all([
    cachedPlayerProfile(gameSlug, slug),
    cachedShellData(),
  ])

  if (!player) notFound()

  const credits = await cachedEntityCredits('player', player.id)
  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameObj?.name || gameSlug.toUpperCase()

  const placements = player.tournamentStats
    .map((s) => s.teamPlacement)
    .filter((p): p is number => typeof p === 'number' && p > 0)
  const titlesCount = placements.filter((p) => p === 1).length
  const bestFinish = placements.length > 0 ? `#${Math.min(...placements)}` : '—'

  const gear = player.gearConfig ?? {}
  const hasGear = Boolean(
    gear.device ||
      gear.controlLayout ||
      gear.gyroSensitivity ||
      gear.sensitivityCode ||
      gear.mouse ||
      gear.dpi ||
      gear.crosshairCode ||
      gear.resolution
  )

  const toc = [
    { id: 'summary', label: 'Summary' },
    { id: 'career', label: 'Career timeline' },
    { id: 'results', label: 'Results' },
    { id: 'gear', label: 'Gear & settings' },
    ...(player.galleryUrls.length > 0
      ? [{ id: 'gallery', label: 'Gallery' }]
      : []),
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: player.realName || player.ign,
    alternateName: player.ign,
    nationality: player.nationality,
    jobTitle: `${gameName} Esports Player (${player.role})`,
    ...(player.photoUrl ? { image: player.photoUrl } : {}),
  }

  const infobox = (
    <div className="et-card overflow-hidden">
      <div className="border-b border-[#E4DCF4] bg-[#F6F3FC] px-5 py-3">
        <h2 className="text-sm font-bold text-[#2A1556]">Quick facts</h2>
      </div>
      <div className="p-5">
        <Media
          src={player.photoUrl}
          alt={player.ign}
          fallbackText={player.ign}
          priority
          className="mx-auto aspect-[1/2] w-full max-w-[200px] border border-[#E4DCF4]"
          imgClassName="h-full w-full object-contain"
          rounded="2xl"
        />

        <dl className="mt-5 divide-y divide-[#E4DCF4] text-sm">
          {player.teamName && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Team</dt>
              <dd className="text-right font-semibold text-[#2A1556]">
                <Link
                  href={teamProfileHref(
                    gameSlug,
                    player.teamName.toLowerCase().replace(/\s+/g, '-')
                  )}
                  className="text-[#5B2FA3] hover:underline"
                >
                  {player.teamName}
                </Link>
              </dd>
            </div>
          )}
          {player.currentOrg && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Organisation</dt>
              <dd className="text-right font-semibold text-[#2A1556]">
                <Link
                  href={`/orgs/${player.currentOrg.slug}`}
                  className="text-[#5B2FA3] hover:underline"
                >
                  {player.currentOrg.name}
                </Link>
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-3 py-2.5">
            <dt className="text-[#5F5875]">Role</dt>
            <dd className="text-right font-semibold text-[#2A1556]">
              <Term term={player.role}>{player.role}</Term>
            </dd>
          </div>
          {computeAge(player.dateOfBirth) && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Born</dt>
              <dd className="text-right font-medium text-[#1E1633]">
                {computeAge(player.dateOfBirth)}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-3 py-2.5">
            <dt className="text-[#5F5875]">Nationality</dt>
            <dd className="text-right font-medium text-[#1E1633]">
              {player.nationality}
            </dd>
          </div>
        </dl>

        {player.socials && Object.values(player.socials).some(Boolean) && (
          <div className="mt-4 border-t border-[#E4DCF4] pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#5F5875]">
              Socials
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {Object.entries(player.socials).map(([platform, url]) => {
                if (!url) return null
                const iconPath = SOCIAL_ICON_PATHS[platform.toLowerCase()]

                return (
                  <a
                    key={platform}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${platform} profile`}
                    title={`${platform} profile`}
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4DCF4] bg-[#F6F3FC] text-[#5B2FA3] hover:border-[#5B2FA3] ${SOCIAL_HOVER_COLORS[platform.toLowerCase()] ?? ''}`}
                  >
                    {iconPath ? (
                      <span
                        aria-hidden="true"
                        className="h-5 w-5 bg-current"
                        style={{
                          maskImage: `url("${iconPath}")`,
                          maskPosition: 'center',
                          maskRepeat: 'no-repeat',
                          maskSize: 'contain',
                          WebkitMaskImage: `url("${iconPath}")`,
                          WebkitMaskPosition: 'center',
                          WebkitMaskRepeat: 'no-repeat',
                          WebkitMaskSize: 'contain',
                        }}
                      />
                    ) : (
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    )}
                  </a>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Breadcrumbs
        items={[
          { label: 'Players', href: '/players' },
          { label: player.ign },
        ]}
      />

      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold text-[#2A1556] sm:text-4xl">
            {player.ign}
          </h1>
          <StatusPill status={player.status} />
        </div>
        <p className="mt-1.5 text-sm text-[#5F5875]">
          {[player.realName, player.role, player.nationality]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </header>

      <WikiLayout
        toc={toc}
        infobox={infobox}
        inShort={
          <InShort
            clauses={[
              `${player.ign}${player.realName ? ` (${player.realName})` : ''} is a ${player.nationality} ${gameName} ${player.role}.`,
              player.teamName
                ? `Currently plays for ${player.teamName}.`
                : null,
              player.totalElims > 0
                ? `Recorded ${player.totalElims.toLocaleString()} eliminations across ${player.matchesPlayed} matches.`
                : null,
              titlesCount > 0 ? `Won ${titlesCount} tournament title${titlesCount > 1 ? 's' : ''}.` : null,
            ]}
          />
        }
      >
        {/* Summary + 4 StatCards */}
        <section id="summary" className="scroll-mt-24 space-y-4">
          <h2 className="text-xl font-bold text-[#2A1556]">Summary</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="et-card p-4">
              <p className="text-xs font-semibold text-[#5F5875]">
                Total eliminations
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#2A1556]">
                {player.totalElims.toLocaleString()}
              </p>
            </div>
            <div className="et-card p-4">
              <p className="text-xs font-semibold text-[#5F5875]">
                Matches played
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#2A1556]">
                {player.matchesPlayed.toLocaleString()}
              </p>
            </div>
            <div className="et-card p-4">
              <p className="text-xs font-semibold text-[#5F5875]">Titles</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#2A1556]">
                {titlesCount}
              </p>
            </div>
            <div className="et-card p-4">
              <p className="text-xs font-semibold text-[#5F5875]">Best finish</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#5B2FA3]">
                {bestFinish}
              </p>
            </div>
          </div>

          {player.bio && (
            <div className="et-card p-5">
              <p className="leading-relaxed text-[#1E1633]">{player.bio}</p>
            </div>
          )}
        </section>

        {/* Career timeline */}
        <section id="career" className="scroll-mt-24 space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">Career timeline</h2>
          {player.tenures.length === 0 ? (
            <EmptyState
              title="No roster history recorded"
              description="Past and current teams will appear here once added."
              actionLabel={`All ${gameName} players`}
              actionHref={`/${gameSlug}/players`}
            />
          ) : (
            <div className="et-card p-5">
              <ol className="relative space-y-5 border-l-2 border-[#E4DCF4] pl-5">
                {player.tenures.map((ten) => (
                  <li key={ten.id} className="relative">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white ${
                        ten.isCurrent ? 'bg-[#5B2FA3]' : 'bg-[#C4B5FD]'
                      }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {ten.orgSlug ? (
                          <Link
                            href={`/orgs/${ten.orgSlug}`}
                            className="font-bold text-[#2A1556] hover:text-[#5B2FA3] hover:underline"
                          >
                            {ten.orgName}
                          </Link>
                        ) : (
                          <span className="font-bold text-[#2A1556]">
                            {ten.orgName}
                          </span>
                        )}
                        {ten.isCurrent && (
                          <span className="rounded-full bg-[#EDE6FA] px-2 py-0.5 text-[11px] font-bold text-[#5B2FA3]">
                            Current
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-[#5F5875]">
                        {formatDateShort(ten.joinedAt)} –{' '}
                        {ten.leftAt ? formatDateShort(ten.leftAt) : 'Present'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#5F5875]">
                      {ten.role} · <span className="capitalize">{ten.tenureType}</span>
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>

        {/* Results */}
        <section id="results" className="scroll-mt-24 space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">Results</h2>
          {player.tournamentStats.length === 0 ? (
            <EmptyState
              title="No tournament results yet"
              description="Tournament placements and stats will appear here."
              actionLabel={`Browse ${gameName} tournaments`}
              actionHref={`/${gameSlug}/tournaments`}
            />
          ) : (
            <div className="et-card overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
                  <tr>
                    <th className="px-4 py-3">Tournament</th>
                    <th className="px-4 py-3">Placement</th>
                    <th className="px-4 py-3 text-right">Elims</th>
                    <th className="px-4 py-3 text-right">Prize</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DCF4]">
                  {player.tournamentStats.map((st) => (
                    <tr key={st.id} className="hover:bg-[#F6F3FC]/60">
                      <td className="px-4 py-3 font-semibold text-[#2A1556]">
                        {st.tournamentSlug ? (
                          <Link
                            href={tournamentProfileHref(
                              gameSlug,
                              st.tournamentSlug
                            )}
                            className="hover:text-[#5B2FA3] hover:underline"
                          >
                            {st.tournamentName}
                          </Link>
                        ) : (
                          st.tournamentName
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {st.teamPlacement ? `#${st.teamPlacement}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {st.elims}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#5F5875]">
                        {formatPrizePool(st.prizeShareInr) ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Gear & settings */}
        <section id="gear" className="scroll-mt-24 space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">Gear &amp; settings</h2>
          <HowItWorks title="About sensitivity codes">
            Sensitivity codes let you import a player&apos;s exact aim and{' '}
            <Term term="Gyroscope">gyroscope</Term> layout inside the game.
            Treat them as a starting point and adjust for your own screen size.
          </HowItWorks>

          {!hasGear ? (
            <EmptyState
              title="No gear or settings listed"
              description="Device and sensitivity settings haven't been added for this player yet."
              actionLabel="Submit an update"
              actionHref="/contribute"
            />
          ) : (
            <div className="et-card p-5">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {gear.device && (
                  <div>
                    <dt className="text-xs font-semibold text-[#5F5875]">Device</dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#2A1556]">
                      {gear.device}
                    </dd>
                  </div>
                )}
                {gear.controlLayout && (
                  <div>
                    <dt className="text-xs font-semibold text-[#5F5875]">
                      Control layout
                    </dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#2A1556]">
                      {gear.controlLayout}
                    </dd>
                  </div>
                )}
                {gear.gyroSensitivity && (
                  <div>
                    <dt className="text-xs font-semibold text-[#5F5875]">
                      Gyro sensitivity
                    </dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#2A1556]">
                      {gear.gyroSensitivity}
                    </dd>
                  </div>
                )}
                {gear.mouse && (
                  <div>
                    <dt className="text-xs font-semibold text-[#5F5875]">Mouse</dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#2A1556]">
                      {gear.mouse}
                    </dd>
                  </div>
                )}
                {gear.dpi && (
                  <div>
                    <dt className="text-xs font-semibold text-[#5F5875]">DPI</dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#2A1556]">
                      {gear.dpi}
                    </dd>
                  </div>
                )}
                {gear.resolution && (
                  <div>
                    <dt className="text-xs font-semibold text-[#5F5875]">
                      Resolution
                    </dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#2A1556]">
                      {gear.resolution}
                    </dd>
                  </div>
                )}
              </dl>

              {gear.sensitivityCode && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4DCF4] bg-[#F6F3FC] p-3.5">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#5F5875]">
                      Sensitivity code
                    </p>
                    <p className="truncate font-mono text-sm font-bold text-[#2A1556]">
                      {gear.sensitivityCode}
                    </p>
                  </div>
                  <CopySensitivityButton code={gear.sensitivityCode} />
                </div>
              )}
            </div>
          )}
        </section>

        {/* Gallery */}
        {player.galleryUrls.length > 0 && (
          <section id="gallery" className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-bold text-[#2A1556]">Gallery</h2>
            <GalleryLightbox images={player.galleryUrls} title={player.ign} />
          </section>
        )}

        <CreditsBar credits={credits} />
      </WikiLayout>
    </div>
  )
}
