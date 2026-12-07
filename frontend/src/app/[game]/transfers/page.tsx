import { getTransfersList } from '@esportstalks/backend'

export const revalidate = 60

export default async function GameTransfersPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game } = await params
  const transfers = await getTransfersList(game)

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold text-white">
        Rostermania &amp; Transfers
      </h2>
      {transfers.length === 0 ? (
        <p className="text-sm text-purple-200/70">
          No transfers logged for this title yet.
        </p>
      ) : (
        <div className="space-y-3">
          {transfers.map((tr) => (
            <div
              key={tr.id}
              className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">{tr.playerIgn}</span>
                <span className="rounded bg-purple-600/30 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-200">
                  {tr.credibility}
                </span>
              </div>
              <p className="mt-1 text-sm text-purple-300">
                {tr.fromTeamName ?? 'Free Agent'} →{' '}
                <span className="font-bold text-white">
                  {tr.toTeamName ?? 'Free Agent'}
                </span>
              </p>
              <p className="mt-1 text-xs text-purple-100/70">{tr.summary}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
