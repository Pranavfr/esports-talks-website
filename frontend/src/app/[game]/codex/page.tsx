import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, BookOpen } from 'lucide-react'
import { getPublicCodexByGame } from '@esportstalks/backend'
import { GameCodexClient } from '@/components/game-codex-client'

export const revalidate = 60

export default async function PublicGameCodexPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game } = await params
  const data = await getPublicCodexByGame(game)
  if (!data.game) notFound()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6">
        <div>
          <Link
            href={`/${game}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to {data.game.shortName} Hub</span>
          </Link>
          <div className="mt-2 flex items-center gap-2.5">
            <BookOpen className="h-6 w-6 text-purple-400" />
            <h1 className="font-display text-2xl font-black text-white sm:text-3xl">
              {data.game.name} Codex &amp; Wiki
            </h1>
          </div>
          <p className="mt-1 text-xs text-purple-200/75">
            Complete reference of weapons, vehicles, utilities, equipment, characters, and maps for {data.game.shortName}.
          </p>
        </div>
      </div>

      <GameCodexClient
        gameName={data.game.name}
        gameShortName={data.game.shortName}
        categories={data.categories}
        entries={data.entries}
      />
    </div>
  )
}
