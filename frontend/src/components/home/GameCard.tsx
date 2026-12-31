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
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white transition duration-200 hover:-translate-y-1 hover:border-[#C4B5FD]/30 hover:bg-[#15151A]"
    >
      <div className="relative aspect-[4/3] overflow-hidden border-b border-white/10 bg-[#120926]">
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
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B10]/90 via-transparent to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-60"
        />
        <span className="absolute bottom-2.5 left-2.5 rounded-md border border-white/20 bg-black/55 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#C4A8FF] uppercase backdrop-blur-xs">
          {game.shortName || game.slug}
        </span>
      </div>

      <div className="flex min-h-[60px] items-center justify-between gap-2 px-3.5 py-3">
        <span className="line-clamp-2 font-heading text-sm font-bold tracking-tight text-white transition-colors group-hover:text-[#C4A8FF]">
          {game.name}
        </span>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.05] text-[#C4A8FF] transition-all duration-200 group-hover:border-[#8E5CF6] group-hover:bg-[#5B2FA3] group-hover:text-white">
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  )
}
