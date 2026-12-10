import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BookOpen } from 'lucide-react'
import { getPublicCodexByGame } from '@esportstalks/backend'
import { GameCodexClient } from '@/components/game-codex-client'
import { Card } from '@/components/ui/primitives'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: 'Codex & Wiki',
    description: `Structured encyclopedia, competitive reference, and codex for ${game.toUpperCase()}.`,
  }
}

export default async function PublicGameCodexPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ entry?: string }>
}) {
  const { game } = await params
  const sp = await searchParams
  const data = await getPublicCodexByGame(game)
  if (!data.game) notFound()

  const categorySummary =
    data.categories.length > 0
      ? `Browse ${data.categories.map((c) => c.name.toLowerCase()).join(', ')} for ${data.game.name}.`
      : `Structured encyclopedia and competitive reference for ${data.game.name}.`

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <BookOpen
                className="h-5 w-5 text-[var(--game-accent,#C6F135)]"
                aria-hidden="true"
              />
              <h2 className="font-display text-2xl font-bold text-[#E8ECF4]">
                {data.game.name} Codex &amp; Wiki
              </h2>
            </div>
            <p className="mt-1.5 text-sm text-[#9AA6BF]">{categorySummary}</p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#9AA6BF]">
            <span>
              <strong className="font-mono text-[#E8ECF4]">
                {data.categories.length}
              </strong>{' '}
              categories
            </span>
            <span>
              <strong className="font-mono text-[#E8ECF4]">
                {data.entries.length}
              </strong>{' '}
              entries
            </span>
          </div>
        </div>
      </Card>

      <GameCodexClient
        gameName={data.game.name}
        gameShortName={data.game.shortName}
        categories={data.categories}
        entries={data.entries}
        initialEntrySlug={sp.entry}
      />
    </div>
  )
}
