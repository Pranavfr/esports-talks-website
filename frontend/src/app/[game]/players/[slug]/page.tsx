import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPublicPlayerProfile } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import {
  Breadcrumbs,
  Card,
  DataTable,
  EmptyState,
  StatCard,
} from '@/components/ui/primitives'
import { CopyCodeButton } from '@/components/copy-code-button'
import { CreditsBar } from '@/components/credits-bar'
import { PhotoGallerySection } from '@/components/photo-gallery-section'
import { SocialPills } from '@/components/social-pills'
import { VideoShowcaseGrid } from '@/components/video-showcase'
import { formatDate, formatNumber } from '@/lib/format'

export const revalidate = 60
export const dynamicParams = true

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}): Promise<Metadata> {
  const { game, slug } = await params
  const player = await getPublicPlayerProfile(game, slug)
  if (!player) return { title: 'Player Not Found' }
  return {
    title: `${player.ign} (${player.realName || player.role})`,
    description:
      player.bio ||
      `${player.ign} career stats, roster history, and sensitivity settings on EsportsTalks.`,
    openGraph: player.photoUrl
      ? { images: [{ url: player.photoUrl }] }
      : undefined,
  }
}

export default async function PlayerProfilePage({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}) {
  const { game: gameSlug, slug } = await params
  const player = await getPublicPlayerProfile(gameSlug, slug)
  if (!player) notFound()

  const gear = (player.gearConfig ?? {}) as Record<string, string | undefined>
  const device = gear.device
  const controlLayout = gear.controlLayout
  const gyroSensitivity = gear.gyroSensitivity
  const sensitivityCode = gear.sensitivityCode
  const knownKeys = new Set([
    'device',
    'controlLayout',
    'gyroSensitivity',
    'sensitivityCode',
  ])
  const extraGear = Object.entries(gear).filter(
    ([k, v]) => !knownKeys.has(k) && Boolean(v)
  )

  const subtitleParts = [
    player.realName,
    player.role,
    player.nationality,
    player.dateOfBirth ? `Born ${player.dateOfBirth}` : null,
  ].filter(Boolean)

  return (
    <div className="space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Players', href: '/players' },
          { label: player.ign },
        ]}
      />

      {/* Top Hero: Rectangular Photo + IGN, Bio, 3 Stat Cards */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start">
        <div className="md:col-span-4">
          <Media
            src={player.photoUrl}
            alt={player.ign}
            slug={player.slug}
            fallbackText={player.ign}
            variant="photo"
            className="aspect-[4/3] w-full rounded-[14px]"
            sizes="(max-width: 768px) 100vw, 380px"
            priority
          />
        </div>

        <div className="space-y-4 md:col-span-8">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
              {player.ign}
            </h1>
            <p className="mt-1 text-sm text-[#9AA6BF]">
              {subtitleParts.join(' · ')}
            </p>
          </div>

          {player.bio && (
            <p className="max-w-3xl text-sm leading-relaxed text-[#E8ECF4]/90">
              {player.bio}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              label="Elims"
              value={formatNumber(player.totalElims)}
              highlight
            />
            <StatCard
              label="Matches"
              value={formatNumber(player.matchesPlayed)}
            />
            <StatCard
              label="Team"
              value={
                player.activeTenures && player.activeTenures.length > 1
                  ? player.activeTenures
                      .map(
                        (tn) =>
                          `${tn.orgShortCode || tn.orgName} (${
                            tn.rosterStatus === 'loaned_out'
                              ? 'Parent'
                              : tn.rosterStatus === 'benched'
                                ? 'Bench'
                                : tn.tenureType === 'loan'
                                  ? 'Loan'
                                  : tn.tenureType === 'stand_in'
                                    ? 'Stand-In'
                                    : 'Active'
                          })`
                      )
                      .join(' · ')
                  : player.teamName ||
                    player.currentOrg?.name ||
                    'Free Agent'
              }
            />
          </div>

          <SocialPills socials={player.socials} />
        </div>
      </section>

      {/* Career Table */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
          Career
        </h2>
        {player.tenures.length === 0 ? (
          <EmptyState title="No career history recorded yet" />
        ) : (
          <DataTable
            headers={[
              { label: 'Org / Team' },
              { label: 'Role' },
              { label: 'Joined' },
              { label: 'Left' },
            ]}
          >
            {player.tenures.map((t) => (
              <tr key={t.id} className="hover:bg-[#1C2333]">
                <td className="px-4 py-3 font-semibold text-[#E8ECF4]">
                  {t.orgSlug ? (
                    <Link
                      href={`/orgs/${t.orgSlug}`}
                      className="hover:text-[var(--game-accent,#C6F135)] hover:underline"
                    >
                      {t.orgName}
                    </Link>
                  ) : (
                    t.orgName
                  )}
                </td>
                <td className="px-4 py-3 text-sm text-[#9AA6BF]">
                  {t.role} ({t.tenureType}
                  {t.isCurrent && t.rosterStatus === 'loaned_out'
                    ? ' · Loaned Out'
                    : t.isCurrent && t.rosterStatus === 'benched'
                      ? ' · Benched'
                      : ''}
                  )
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[#9AA6BF]">
                  {formatDate(t.joinedAt)}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[#9AA6BF]">
                  {t.isCurrent || !t.leftAt ? 'Present' : formatDate(t.leftAt)}
                </td>
              </tr>
            ))}
          </DataTable>
        )}
      </section>

      {/* Tournament Finishes Table */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
          Tournament finishes
        </h2>
        {player.tournamentStats.length === 0 ? (
          <EmptyState title="No per-tournament breakdown recorded yet" />
        ) : (
          <DataTable
            headers={[
              { label: 'Tournament' },
              { label: 'Placement', align: 'right' },
              { label: 'Kills', align: 'right' },
            ]}
          >
            {player.tournamentStats.map((st) => (
              <tr key={st.id} className="hover:bg-[#1C2333]">
                <td className="px-4 py-3 font-semibold text-[#E8ECF4]">
                  {st.tournamentSlug ? (
                    <Link
                      href={`/${gameSlug}/tournaments/${st.tournamentSlug}`}
                      className="hover:text-[var(--game-accent,#C6F135)] hover:underline"
                    >
                      {st.tournamentName}
                    </Link>
                  ) : (
                    st.tournamentName
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {st.teamPlacement ? `#${st.teamPlacement}` : '—'}
                </td>
                <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                  {formatNumber(st.elims)}
                </td>
              </tr>
            ))}
          </DataTable>
        )}
      </section>

      {/* Bottom 2-Col Split: Gear & Sensitivity + Gallery */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-6">
          <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
            Gear &amp; sensitivity
          </h2>
          <div className="mt-4 divide-y divide-[#232B3D] text-sm">
            <div className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-[#9AA6BF]">Device</span>
              <span className="font-medium text-[#E8ECF4]">
                {device || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-[#9AA6BF]">Layout</span>
              <span className="font-medium text-[#E8ECF4]">
                {controlLayout || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-[#9AA6BF]">Gyro</span>
              <span className="font-medium text-[#E8ECF4]">
                {gyroSensitivity || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-[#9AA6BF]">Sens code</span>
              {sensitivityCode ? (
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--game-accent,#C6F135)]">
                    {sensitivityCode}
                  </span>
                  <CopyCodeButton value={sensitivityCode} />
                </div>
              ) : (
                <span className="font-medium text-[#E8ECF4]">—</span>
              )}
            </div>
            {extraGear.map(([k, v]) => (
              <div
                key={k}
                className="flex items-center justify-between gap-4 py-2.5"
              >
                <span className="capitalize text-[#9AA6BF]">{k}</span>
                <span className="font-medium text-[#E8ECF4]">{v}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 lg:col-span-6">
          <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
            Gallery
          </h2>
          {player.galleryUrls && player.galleryUrls.length > 0 ? (
            <div className="mt-4">
              <PhotoGallerySection title="" images={player.galleryUrls} />
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState title="No gallery photos uploaded yet" />
            </div>
          )}
        </Card>
      </section>

      {player.videoUrls && player.videoUrls.length > 0 && (
        <VideoShowcaseGrid
          title={`${player.ign} Highlights & Videos`}
          videos={player.videoUrls}
        />
      )}

      <CreditsBar
        entityType="player"
        entityId={player.id}
        entityLabel="player"
      />
    </div>
  )
}
