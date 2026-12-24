import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedTransfersList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { HowItWorks } from '@/components/ui/HowItWorks'
import { Term } from '@/components/ui/Term'
import { StatusPill } from '@/components/ui/StatusPill'
import { EmptyState } from '@/components/ui/EmptyState'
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

      <header>
        <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
          {gameName} Transfers
        </h1>
        <p className="mt-1.5 text-sm text-white/80">
          <Term term="Rostermania">Rostermania</Term>: who is joining and leaving teams.
        </p>
      </header>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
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
              className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold ${
                active
                  ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
                  : 'border-[#E4DCF4] bg-white text-[#2A1556]'
              }`}
            >
              {tab.label}
            </Link>
          )
        })}
      </div>

      <HowItWorks title="Confirmed vs Rumour">
        <Term term="Confirmed">Confirmed</Term> moves are officially announced by
        the team or player. <Term term="Rumour">Rumour</Term> entries are reported
        moves awaiting official confirmation.
      </HowItWorks>

      {items.length === 0 ? (
        <EmptyState
          title="No transfers found"
          description="Try viewing all transfer activity."
          actionLabel="All transfers"
          actionHref={`/${gameSlug}/transfers`}
        />
      ) : (
        <>
          <div className="et-card overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
                <tr>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Move</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DCF4]">
                {items.map((tr) => (
                  <tr key={tr.id} className="hover:bg-[#F6F3FC]/60">
                    <td className="px-4 py-3 font-bold text-[#2A1556]">
                      <Link
                        href={playerProfileHref(gameSlug, tr.playerSlug)}
                        className="hover:text-[#5B2FA3] hover:underline"
                      >
                        {tr.playerIgn}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[#1E1633]">
                      {tr.fromTeamName ?? 'Free Agent'} →{' '}
                      <strong>{tr.toTeamName ?? 'Free Agent'}</strong>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={tr.credibility} />
                    </td>
                    <td className="px-4 py-3 text-[#5F5875]">
                      {formatDateShort(tr.announcedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {tr.sourceUrl ? (
                        <a
                          href={tr.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#5B2FA3] hover:underline"
                        >
                          Link →
                        </a>
                      ) : (
                        <span className="text-[#5F5875]">—</span>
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
