import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Award, ExternalLink, Gamepad2, ShieldCheck } from 'lucide-react'
import { getPublicContributorByHandle } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import {
  Breadcrumbs,
  Card,
  Chip,
  DataTable,
  EmptyState,
  StatCard,
} from '@/components/ui/primitives'
import { formatDate, formatNumber } from '@/lib/format'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const contributor = await getPublicContributorByHandle(slug)
  if (!contributor) return { title: 'Contributor Not Found' }
  return {
    title: `${contributor.displayName} · Contributor Portfolio`,
    description: `${contributor.displayName} (${contributor.roleLabel}) — ${contributor.totalEdits} verified esports wiki contributions on EsportsTalks.`,
  }
}

export default async function ContributorPortfolioPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const contributor = await getPublicContributorByHandle(slug)
  if (!contributor) notFound()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Contributors', href: '/contributors' },
            { label: contributor.displayName },
          ]}
        />
        <Link
          href="/contributors"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#C6F135] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>All contributors</span>
        </Link>
      </div>

      {/* Portfolio Hero */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Media
              src={null}
              alt={contributor.displayName}
              slug={contributor.handle}
              fallbackText={contributor.displayName}
              variant="photo"
              className="h-20 w-20 shrink-0"
              sizes="80px"
            />
            <div className="space-y-1.5">
              <Chip tone="success">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verified Contributor
              </Chip>
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
                {contributor.displayName}
              </h1>
              <p className="text-sm text-[#9AA6BF]">
                {contributor.roleLabel} · {contributor.country}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {contributor.socialOrPortfolioUrl && (
              <a
                href={contributor.socialOrPortfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#2A3142] bg-[#1C2333] px-4 text-xs font-semibold text-[#E8ECF4] hover:border-[#C6F135]"
              >
                <span>Social / Portfolio</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            <StatCard
              label="Total Edits"
              value={formatNumber(contributor.totalEdits)}
              highlight
            />
          </div>
        </div>

        {/* Game Scope */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#232B3D] pt-4 text-xs text-[#9AA6BF]">
          <Gamepad2 className="h-4 w-4 text-[#C6F135]" aria-hidden="true" />
          <span className="font-semibold">Game Scope:</span>
          {contributor.allGamesAccess ? (
            <Chip tone="accent">All Games</Chip>
          ) : contributor.games.length > 0 ? (
            contributor.games.map((g) => (
              <Chip key={g.id} href={`/${g.slug}`}>
                {g.shortName}
              </Chip>
            ))
          ) : (
            <span>General Desk</span>
          )}
        </div>
      </Card>

      {/* Breakdown Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Orgs & Rosters" value={contributor.breakdown.orgs} />
        <StatCard label="Players & Stats" value={contributor.breakdown.players} />
        <StatCard label="Tournaments" value={contributor.breakdown.tournaments} />
        <StatCard label="Rostermania" value={contributor.breakdown.transfers} />
        <StatCard label="Game Codex" value={contributor.breakdown.codex} />
        <StatCard label="News & Pages" value={contributor.breakdown.articles} />
      </div>

      {/* Recent Verified Credits */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#C6F135]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
              Recent Proof-of-Work Contributions
            </h2>
          </div>
          <span className="text-xs text-[#9AA6BF]">
            Latest {contributor.recentActivity.length} logged actions
          </span>
        </div>

        {contributor.recentActivity.length === 0 ? (
          <EmptyState title="Verified database contributions will appear here automatically" />
        ) : (
          <DataTable
            headers={[
              { label: 'Action' },
              { label: 'Entity' },
              { label: 'Date', align: 'right' },
            ]}
          >
            {contributor.recentActivity.map((item) => (
              <tr key={item.id} className="hover:bg-[#1C2333]">
                <td className="px-4 py-3">
                  <Chip>{item.action}</Chip>
                </td>
                <td className="px-4 py-3 font-semibold text-[#E8ECF4]">
                  {item.href ? (
                    <Link
                      href={item.href}
                      className="hover:text-[#C6F135] hover:underline"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span className="capitalize">{item.label}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs text-[#9AA6BF]">
                  {formatDate(item.createdAt)}
                </td>
              </tr>
            ))}
          </DataTable>
        )}
      </section>
    </div>
  )
}
