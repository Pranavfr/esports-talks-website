import { notFound } from 'next/navigation'
import { getPlayersList } from '@esportstalks/backend'

export const revalidate = 60

export default async function PlayerProfilePage({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}) {
  const { game, slug } = await params
  const players = await getPlayersList(game)
  const player = players.find((p) => p.slug === slug)
  if (!player) notFound()

  const avgElims =
    player.matchesPlayed > 0
      ? (player.totalElims / player.matchesPlayed).toFixed(2)
      : '—'
  const gearEntries = Object.entries(player.gearConfig ?? {}).filter(
    ([, v]) => Boolean(v)
  )

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase text-purple-300">
              {player.role} · {player.teamName ?? 'Free Agent'}
            </span>
            <h2 className="mt-1 font-display text-3xl font-black text-white">
              {player.ign}
            </h2>
            <p className="text-sm text-purple-200/75">
              {player.realName} · {player.nationality}
            </p>
          </div>
          <div className="flex gap-6 text-right">
            <div>
              <p className="text-xs text-purple-300/65">Total Elims</p>
              <p className="font-mono text-xl font-black text-white">
                {player.totalElims}
              </p>
            </div>
            <div>
              <p className="text-xs text-purple-300/65">Avg / Match</p>
              <p className="font-mono text-xl font-black text-purple-300">
                {avgElims}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6">
        <h3 className="font-display text-lg font-bold text-white">
          Gear, Device &amp; Sensitivity Settings
        </h3>
        {gearEntries.length === 0 ? (
          <p className="mt-2 text-xs text-purple-200/70">
            No gear or sensitivity settings added yet. Update via CMS.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {gearEntries.map(([key, value]) => (
              <div
                key={key}
                className="rounded-xl border border-purple-500/15 bg-purple-950/25 p-3"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-purple-400">
                  {key.replace(/([A-Z])/g, ' $1')}
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-white">
                  {String(value)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
