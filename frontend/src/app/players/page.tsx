import { getPlayersList, getPublicShellData } from '@esportstalks/backend'
import { PlayersDirectoryClient } from '@/components/players-directory-client'

export const revalidate = 60

export default async function PlayersDirectoryPage() {
  const [players, shell] = await Promise.all([
    getPlayersList(),
    getPublicShellData(),
  ])

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section
        className="relative overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6 sm:p-8"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(168,85,247,0.035) 0px, rgba(168,85,247,0.035) 1px, transparent 1px, transparent 10px)',
        }}
      >
        <p className="text-[11px] font-bold uppercase tracking-widest text-purple-400">
          Pro Athletes Directory
        </p>
        <h1 className="mt-2 font-display text-4xl font-black uppercase tracking-tight text-white sm:text-5xl">
          Players
        </h1>
        <p className="mt-2 max-w-xl text-sm text-purple-200/75">
          Active pros, free agents, roles and tournament profiles across every
          tracked game.
        </p>
      </section>

      <PlayersDirectoryClient players={players} games={shell.games} />
    </div>
  )
}
