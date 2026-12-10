import type { Metadata } from 'next'
import Link from 'next/link'
import { Award, ExternalLink, Gamepad2, ShieldCheck, Sparkles } from 'lucide-react'
import { getPublicContributorsList } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import {
  Breadcrumbs,
  Button,
  Card,
  Chip,
  EmptyState,
} from '@/components/ui/primitives'
import { formatNumber } from '@/lib/format'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Contributors & Editorial Crew',
  description:
    'Meet the verified esports editors, stats leads, tournament scorers, and Rostermania trackers powering EsportsTalks.',
}

export default async function ContributorsDirectoryPage() {
  const contributors = await getPublicContributorsList()

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Home', href: '/' }, { label: 'Contributors' }]}
      />

      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#232B3D] pb-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6F135]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Verified Wiki Crew</span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
            Contributors &amp; Editorial Crew
          </h1>
          <p className="max-w-2xl text-sm text-[#9AA6BF]">
            Every verified player profile, org division, live tournament
            scorecard, and Rostermania move is tracked and attributed here.
          </p>
        </div>

        <Button href="/contribute" variant="primary">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>Become a Contributor</span>
        </Button>
      </header>

      {contributors.length === 0 ? (
        <EmptyState
          title="No contributors listed yet"
          description="Contributor portfolios will appear here as verified edits are logged."
          actionHref="/contribute"
          actionLabel="Apply to contribute"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {contributors.map((c, idx) => (
            <Card
              key={c.id}
              hover
              className="flex flex-col justify-between gap-4 p-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Media
                      src={null}
                      alt={c.displayName}
                      slug={c.handle}
                      fallbackText={c.displayName}
                      variant="photo"
                      className="h-11 w-11 shrink-0"
                      sizes="44px"
                    />
                    <div className="min-w-0">
                      <Link
                        href={`/contributors/${c.handle}`}
                        className="block truncate font-display text-base font-bold text-[#E8ECF4] transition hover:text-[#C6F135]"
                      >
                        {c.displayName}
                      </Link>
                      <p className="truncate text-xs text-[#9AA6BF]">
                        {c.roleLabel} · {c.country}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="font-mono text-xs font-bold text-[#C6F135]">
                      #{idx + 1}
                    </span>
                    <Chip tone="success">{formatNumber(c.totalEdits)} edits</Chip>
                  </div>
                </div>

                {/* Breakdown Bar */}
                <div className="grid grid-cols-3 gap-2 rounded-[10px] border border-[#232B3D] bg-[#0B0E14] p-3 text-center text-[11px]">
                  <div>
                    <p className="font-mono text-sm font-bold text-[#E8ECF4]">
                      {formatNumber(c.breakdown.orgs + c.breakdown.players)}
                    </p>
                    <p className="text-[#9AA6BF]">Orgs/Players</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-bold text-[#E8ECF4]">
                      {formatNumber(c.breakdown.tournaments)}
                    </p>
                    <p className="text-[#9AA6BF]">Tournaments</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-bold text-[#E8ECF4]">
                      {formatNumber(c.breakdown.transfers + c.breakdown.codex)}
                    </p>
                    <p className="text-[#9AA6BF]">Moves/Codex</p>
                  </div>
                </div>

                {/* Game Scope */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <Gamepad2
                    className="h-3.5 w-3.5 shrink-0 text-[#9AA6BF]"
                    aria-hidden="true"
                  />
                  {c.allGamesAccess ? (
                    <Chip tone="accent">All Games</Chip>
                  ) : c.games.length > 0 ? (
                    c.games.slice(0, 4).map((g) => (
                      <Chip key={g.id}>{g.shortName}</Chip>
                    ))
                  ) : (
                    <span className="text-xs text-[#9AA6BF]">General Desk</span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[#232B3D] pt-3 text-xs">
                <Link
                  href={`/contributors/${c.handle}`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-[#C6F135] hover:underline"
                >
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View Portfolio →</span>
                </Link>
                {c.socialOrPortfolioUrl && (
                  <a
                    href={c.socialOrPortfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1 text-[#9AA6BF] hover:text-[#E8ECF4]"
                  >
                    <span>Profile</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
