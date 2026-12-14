import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRightLeft, ExternalLink } from 'lucide-react'
import { getPlayersList, getPublicShellData, getTransfersList } from '@esportstalks/backend'
import { SectionEmblemIllustration } from '@/components/esports-illustrations'
import { Media } from '@/components/ui/media'
import { Breadcrumbs, Card, Chip, EmptyState } from '@/components/ui/primitives'
import { formatDate } from '@/lib/format'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Rostermania Transfers',
  description: 'Latest confirmed and rumored esports roster moves across all titles.',
}

export default async function GlobalTransfersPage({
  searchParams,
}: {
  searchParams: Promise<{ game?: string; type?: string }>
}) {
  const sp = await searchParams
  const activeGame = sp.game || 'all'
  const typeFilter = sp.type || 'all'

  const [shell, allTransfers, players] = await Promise.all([
    getPublicShellData(),
    getTransfersList(activeGame === 'all' ? undefined : activeGame),
    getPlayersList(activeGame === 'all' ? undefined : activeGame),
  ])
  const playerPhotoMap = new Map(players.map((p) => [p.slug, p.photoUrl]))

  const types = Array.from(new Set(allTransfers.map((t) => t.transferType))).sort()
  const filtered =
    typeFilter === 'all'
      ? allTransfers
      : allTransfers.filter((t) => t.transferType === typeFilter)

  function buildUrl(next: { game?: string; type?: string }) {
    const params = new URLSearchParams()
    const g = next.game ?? activeGame
    const t = next.type ?? typeFilter
    if (g && g !== 'all') params.set('game', g)
    if (t && t !== 'all') params.set('type', t)
    const qs = params.toString()
    return qs ? `/transfers?${qs}` : '/transfers'
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Home', href: '/' }, { label: 'Transfers' }]}
      />

      <header className="relative overflow-hidden rounded-[20px] border border-[#232B3D] bg-gradient-to-br from-[#141A28] to-[#0B0E14] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <SectionEmblemIllustration kind="transfers" className="h-12 w-12 shrink-0" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
                <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rostermania Wire</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
                Transfers &amp; Roster Moves
              </h1>
              <p className="max-w-2xl text-xs text-[#9AA6BF] sm:text-sm">
                Signings, releases, loans, and retirements verified with official proof across tracked games.
              </p>
            </div>
          </div>
          <Link
            href="/players"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[12px] border border-[#2A3142] bg-[#1C2333] px-4 text-xs font-semibold text-[#E8ECF4] transition hover:border-[#38BDF8]"
          >
            <span>Browse Players →</span>
          </Link>
        </div>
      </header>

      {/* Spotlight Latest Official Moves on Unfiltered View */}
      {activeGame === 'all' && typeFilter === 'all' && filtered.length >= 3 && (
        <section className="space-y-3">
          <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
            Latest Headline Roster Moves
          </span>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {filtered.slice(0, 3).map((tr) => (
              <Card
                key={`spot-${tr.id}`}
                hover
                className="flex flex-col justify-between gap-3 border-[#38BDF8]/25 bg-gradient-to-br from-[#161F30] to-[#111622] p-4"
              >
                <div className="flex items-center gap-3">
                  <Media
                    src={playerPhotoMap.get(tr.playerSlug) ?? null}
                    alt={tr.playerIgn}
                    slug={tr.playerSlug || tr.id}
                    fallbackText={tr.playerIgn}
                    variant="photo"
                    className="h-12 w-12 shrink-0 rounded-xl"
                    sizes="48px"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Chip tone="accent">{tr.gameSlug.toUpperCase()}</Chip>
                      <Chip tone={tr.credibility === 'official' ? 'success' : 'warning'}>
                        {tr.credibility}
                      </Chip>
                    </div>
                    {tr.playerSlug ? (
                      <Link
                        href={`/${tr.gameSlug}/players/${tr.playerSlug}`}
                        className="mt-1 block truncate font-display text-base font-bold text-[#E8ECF4] hover:text-[#C6F135]"
                      >
                        {tr.playerIgn}
                      </Link>
                    ) : (
                      <p className="mt-1 truncate font-display text-base font-bold text-[#E8ECF4]">
                        {tr.playerIgn}
                      </p>
                    )}
                  </div>
                </div>
                <p className="border-t border-[#232B3D] pt-2.5 text-xs text-[#9AA6BF]">
                  {tr.fromTeamName ?? 'Free Agent'} →{' '}
                  <strong className="text-[#E8ECF4]">
                    {tr.toTeamName ?? 'Free Agent'}
                  </strong>
                </p>
              </Card>
            ))}
          </div>
        </section>
      )}

      <Card className="space-y-3 p-4">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
            Game:
          </span>
          <Chip href={buildUrl({ game: 'all' })} active={activeGame === 'all'}>
            All Games
          </Chip>
          {shell.games.map((g) => (
            <Chip
              key={g.id}
              href={buildUrl({ game: g.slug })}
              active={activeGame === g.slug}
            >
              {g.shortName}
            </Chip>
          ))}
        </div>

        {types.length > 0 && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-[#232B3D] pt-3">
            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
              Type:
            </span>
            <Chip href={buildUrl({ type: 'all' })} active={typeFilter === 'all'}>
              All
            </Chip>
            {types.map((t) => (
              <Chip
                key={t}
                href={buildUrl({ type: t })}
                active={typeFilter === t}
              >
                {t}
              </Chip>
            ))}
          </div>
        )}
      </Card>

      {filtered.length === 0 ? (
        <EmptyState title="No transfers match these filters" />
      ) : (
        <Card className="divide-y divide-[#232B3D]">
          {filtered.map((tr) => (
            <div
              key={tr.id}
              className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <Media
                  src={playerPhotoMap.get(tr.playerSlug) ?? null}
                  alt={tr.playerIgn}
                  slug={tr.playerSlug || tr.id}
                  fallbackText={tr.playerIgn}
                  variant="photo"
                  className="h-11 w-11 shrink-0"
                  sizes="44px"
                />
                <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {tr.playerSlug ? (
                    <Link
                      href={`/${tr.gameSlug}/players/${tr.playerSlug}`}
                      className="font-display text-base font-bold text-[#E8ECF4] hover:text-[#C6F135]"
                    >
                      {tr.playerIgn}
                    </Link>
                  ) : (
                    <span className="font-display text-base font-bold text-[#E8ECF4]">
                      {tr.playerIgn}
                    </span>
                  )}
                  <Chip tone="accent">{tr.gameSlug.toUpperCase()}</Chip>
                  <Chip>{tr.transferType}</Chip>
                  <Chip
                    tone={tr.credibility === 'official' ? 'success' : 'warning'}
                  >
                    {tr.credibility}
                  </Chip>
                </div>

                <p className="text-sm text-[#9AA6BF]">
                  {tr.fromTeamName ?? 'Free Agent'} →{' '}
                  <strong className="text-[#E8ECF4]">
                    {tr.toTeamName ?? 'Free Agent'}
                  </strong>
                </p>

                {tr.summary && (
                  <p className="text-xs text-[#9AA6BF]">{tr.summary}</p>
                )}
              </div>
              </div>

              <div className="flex shrink-0 items-center gap-3 text-xs text-[#9AA6BF]">
                <span>{formatDate(tr.announcedAt)}</span>
                {tr.sourceUrl && (
                  <a
                    href={tr.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-[#C6F135] hover:underline"
                  >
                    <span>Source</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}
