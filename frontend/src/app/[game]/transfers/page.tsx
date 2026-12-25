import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeftRight, ExternalLink, Info } from 'lucide-react'
import { cachedTransfersList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Term } from '@/components/ui/Term'
import { StatusPill } from '@/components/ui/StatusPill'
import { Pagination } from '@/components/ui/Pagination'
import { formatDateShort, paginate } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: `${game.toUpperCase()} Transfers`,
    description: `Rostermania: signed, released, and rumoured transfers in ${game.toUpperCase()}.`,
  }
}

const TYPE_TABS = [
  { label: 'All', value: '' },
  { label: 'Signed', value: 'signed' },
  { label: 'Released', value: 'released' },
  { label: 'Rumour', value: 'rumour' },
]

export default async function GameTransfersPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ type?: string; page?: string }>
}) {
  const { game: gameSlug } = await params
  const { type, page } = await searchParams
  const [transfers, shell] = await Promise.all([
    cachedTransfersList(gameSlug),
    cachedShellData(),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()

  const filtered = transfers.filter((tr) => {
    if (!type) return true
    if (type === 'rumour') return tr.credibility.toLowerCase().includes('rumo')
    return tr.transferType.toLowerCase() === type
  })

  const { items, currentPage, totalPages } = paginate(filtered, page)

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 py-8 sm:px-6">
      <PageBackdrop src="/Futuristic Purple Esports Arena (1).png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Transfers' },
          ]}
        />
      </div>

      {/* HERO */}
      <header className="rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
          Rostermania Wire
        </p>
        <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {gameName} Transfers
        </h1>
        <p className="mt-1.5 text-sm text-white/75">
          <Term term="Rostermania">Rostermania</Term>: verified signings, loans, releases, and reported moves.
        </p>

        {/* Filter Pills */}
        <div className="no-scrollbar -mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          {TYPE_TABS.map((tab) => {
            const active = (type ?? '') === tab.value
            return (
              <Link
                key={tab.label}
                href={
                  tab.value
                    ? `/${gameSlug}/transfers?type=${tab.value}`
                    : `/${gameSlug}/transfers`
                }
                className={`inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-md'
                    : 'border-white/15 bg-white/[0.05] text-white/80 hover:border-white/30 hover:text-white'
                }`}
              >
                {tab.label}
              </Link>
            )
          })}
        </div>

        {/* Info Strip */}
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-white/70">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C4A8FF]" aria-hidden="true" />
          <p>
            <strong className="text-white">Confirmed</strong> moves are officially announced by the team or player.{' '}
            <strong className="text-white">Rumour</strong> entries are reported moves awaiting official confirmation.
          </p>
        </div>
      </header>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 p-10 text-center text-white backdrop-blur-xl">
          <ArrowLeftRight className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-white">
            No transfers found
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Try viewing all transfer activity.
          </p>
          <Link
            href={`/${gameSlug}/transfers`}
            className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            All transfers
          </Link>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 sm:hidden">
            {items.map((tr) => (
              <div
                key={tr.id}
                className="rounded-2xl border border-white/12 bg-[#0B0814]/70 p-4 text-white backdrop-blur-xl"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={playerProfileHref(gameSlug, tr.playerSlug)}
                    className="font-heading text-base font-bold text-white hover:text-[#C4A8FF]"
                  >
                    {tr.playerIgn}
                  </Link>
                  <StatusPill status={tr.credibility} />
                </div>
                <p className="mt-1.5 text-xs text-white/75">
                  {tr.fromTeamName ?? 'Free Agent'}{' '}
                  <span className="text-[#C4A8FF]">→</span>{' '}
                  <strong className="text-white">
                    {tr.toTeamName ?? 'Free Agent'}
                  </strong>
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs text-white/55">
                  <span>{formatDateShort(tr.announcedAt)}</span>
                  {tr.sourceUrl && (
                    <a
                      href={tr.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#C4A8FF]"
                    >
                      Source
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/70 text-white backdrop-blur-xl sm:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Player</th>
                  <th className="px-5 py-3.5">Move</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5 text-right">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {items.map((tr) => (
                  <tr key={tr.id} className="transition hover:bg-white/[0.04]">
                    <td className="px-5 py-3.5 font-heading font-bold text-white">
                      <Link
                        href={playerProfileHref(gameSlug, tr.playerSlug)}
                        className="hover:text-[#C4A8FF] hover:underline"
                      >
                        {tr.playerIgn}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-white/75">
                      {tr.fromTeamName ?? 'Free Agent'}{' '}
                      <span className="text-[#C4A8FF]">→</span>{' '}
                      <strong className="text-white">
                        {tr.toTeamName ?? 'Free Agent'}
                      </strong>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusPill status={tr.credibility} />
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-white/60">
                      {formatDateShort(tr.announcedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {tr.sourceUrl ? (
                        <a
                          href={tr.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#C4A8FF] hover:text-white hover:underline"
                        >
                          Link
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-white/40">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath={`/${gameSlug}/transfers`}
            searchParams={{ type }}
          />
        </>
      )}
    </div>
  )
}
