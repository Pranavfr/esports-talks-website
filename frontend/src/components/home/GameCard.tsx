import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Media } from '@/components/ui/Media'

interface GameCardData {
  slug: string
  name: string
  shortName: string
  logoUrl?: string | null
}

export function GameCard({ game }: { game: GameCardData }) {
  return (
    <Link
      href={`/${game.slug}`}
      className="et-surface-interactive group relative flex flex-col overflow-hidden p-0"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#190D33]">
        <Media
          src={game.logoUrl}
          alt={game.name}
          fallbackText={game.shortName || game.name}
          className="h-full w-full"
          imgClassName="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-108"
          rounded="none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#190D33]/75 via-transparent to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-60"
        />
        <span className="absolute bottom-2.5 left-2.5 rounded-md border border-white/20 bg-black/45 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-white uppercase backdrop-blur-xs">
          {game.shortName || game.slug}
        </span>
      </div>

      <div className="flex min-h-[60px] items-center justify-between gap-2 bg-white px-3.5 py-3">
        <span className="line-clamp-2 font-heading text-sm font-bold tracking-tight text-[#190D33] transition-colors group-hover:text-[#5B2FA3]">
          {game.name}
        </span>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E2DAF2] bg-[#F5F2FB] text-[#5B2FA3] transition-all duration-200 group-hover:border-[#5B2FA3] group-hover:bg-[#5B2FA3] group-hover:text-white">
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  )
}
