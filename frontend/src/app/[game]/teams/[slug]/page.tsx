import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Building2, Users } from 'lucide-react'
import {
  getPlayersList,
  getPublicOrgsList,
  getTeamsList,
} from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Card, Chip, EmptyState, StatCard } from '@/components/ui/primitives'
import { formatNumber, formatPrizePool } from '@/lib/format'

export const revalidate = 60
export const dynamicParams = true

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}): Promise<Metadata> {
  const { game, slug } = await params
  const teams = await getTeamsList(game)
  const team = teams.find((t) => t.slug === slug)
  if (!team) return { title: 'Team Not Found' }
  return {
    title: `${team.name} [${team.tag}]`,
    description:
      team.bio ||
      `${team.name} active roster, power rating, and organization details.`,
    openGraph: team.logoUrl ? { images: [{ url: team.logoUrl }] } : undefined,
  }
}

export default async function TeamProfilePage({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}) {
  const { game: gameSlug, slug } = await params
  const [teams, allPlayers, orgs] = await Promise.all([
    getTeamsList(gameSlug),
    getPlayersList(gameSlug),
    getPublicOrgsList(),
  ])

  const team = teams.find((t) => t.slug === slug)
  if (!team) notFound()

  const roster = allPlayers.filter((p) => p.currentTeamId === team.id)
  const org = orgs.find(
    (o) =>
      o.shortCode.toLowerCase() === team.tag.toLowerCase() ||
      o.name.toLowerCase() === team.name.toLowerCase()
  ) ?? null

  return (
    <div className="space-y-6">
      <Link
        href={`/${gameSlug}/teams`}
        className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[var(--game-accent,#C6F135)] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>All {gameSlug.toUpperCase()} teams</span>
      </Link>

      {/* Team Header */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Media
            src={team.logoUrl}
            alt={team.name}
            slug={team.slug}
            fallbackText={team.tag}
            variant="logo"
            className="h-20 w-20 shrink-0"
            sizes="80px"
            priority
          />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="accent">{team.tag}</Chip>
              <Chip>{team.region}</Chip>
              {org && (
                <Link
                  href={`/orgs/${org.slug}`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#232B3D] bg-[#1C2333] px-3 text-xs font-medium text-[#E8ECF4] hover:border-[var(--game-accent,#C6F135)]"
                >
                  <Building2 className="h-3.5 w-3.5 text-[var(--game-accent,#C6F135)]" aria-hidden="true" />
                  <span>{org.name}</span>
                </Link>
              )}
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4]">
              {team.name}
            </h1>
            {team.bio && (
              <p className="max-w-3xl text-sm text-[#9AA6BF]">{team.bio}</p>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          label="Power Rating"
          value={formatNumber(team.powerRating)}
          highlight
        />
        <StatCard label="Active Roster" value={roster.length} />
        <StatCard
          label="Total Earnings"
          value={
            team.totalEarningsInr > 0
              ? formatPrizePool(team.totalEarningsInr, 'INR')
              : '—'
          }
        />
      </div>

      {/* Active Roster */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[var(--game-accent,#C6F135)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
            Active Roster ({roster.length})
          </h2>
        </div>

        {roster.length === 0 ? (
          <EmptyState title="No active players assigned to this roster yet" />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {roster.map((p) => (
              <Link
                key={p.id}
                href={`/${gameSlug}/players/${p.slug}`}
                className="group block"
              >
                <Card hover className="flex items-center gap-3.5 p-4">
                  <Media
                    src={p.photoUrl}
                    alt={p.ign}
                    slug={p.slug}
                    fallbackText={p.ign}
                    variant="photo"
                    className="h-14 w-14 shrink-0"
                    sizes="56px"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-display text-base font-bold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)]">
                      {p.ign}
                    </h3>
                    <p className="truncate text-xs text-[#9AA6BF]">
                      {p.realName ? `${p.realName} · ` : ''}
                      {p.nationality}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[var(--game-accent,#C6F135)]">
                      {p.role} · {formatNumber(p.totalElims)} finishes
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
