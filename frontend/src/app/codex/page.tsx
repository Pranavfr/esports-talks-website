import type { Metadata } from 'next'
import Link from 'next/link'
import { BookOpen } from 'lucide-react'
import { getPublicShellData } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Breadcrumbs, Card, Chip, EmptyState } from '@/components/ui/primitives'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Game Codex Directory',
  description:
    'Select a game title to explore its weapons, maps, agents, items, and mechanics codex.',
}

export default async function GlobalCodexDirectoryPage() {
  const { games } = await getPublicShellData()

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Codex' }]} />

      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6F135]">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Encyclopedia &amp; Wiki</span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
          Game Codex Directory
        </h1>
        <p className="text-sm text-[#9AA6BF]">
          Choose a game title to browse weapons, maps, agents, equipment, and
          mechanics.
        </p>
      </header>

      {games.length === 0 ? (
        <EmptyState title="No games configured yet" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((g) => (
            <Link key={g.id} href={`/${g.slug}/codex`} className="group block">
              <Card hover className="flex items-center gap-4 p-5">
                <Media
                  src={g.logoUrl}
                  alt={g.name}
                  slug={g.slug}
                  fallbackText={g.shortName}
                  variant="logo"
                  className="h-14 w-14 shrink-0"
                  sizes="56px"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Chip tone="accent">{g.shortName}</Chip>
                    <Chip>{g.regionFocus}</Chip>
                  </div>
                  <h2 className="mt-2 truncate font-display text-lg font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                    {g.name} Codex
                  </h2>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
