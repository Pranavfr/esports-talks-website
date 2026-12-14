import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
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
      className="et-card group overflow-hidden p-0 transition hover:-translate-y-0.5 hover:border-[#5B2FA3] hover:shadow-md"
    >
      <div className="aspect-[4/3] overflow-hidden bg-[#F6F3FC]">
        <Media
          src={game.logoUrl}
          alt={game.name}
          fallbackText={game.shortName || game.name}
          className="h-full w-full"
          imgClassName="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          rounded="none"
        />
      </div>
      <div className="flex min-h-[64px] items-center justify-between gap-2 border-t border-[#E4DCF4] bg-white px-3 py-3">
        <span className="line-clamp-2 text-sm font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
          {game.name}
        </span>
        <span className="shrink-0 rounded-full bg-[#F6F3FC] p-1.5 text-[#5B2FA3] transition group-hover:bg-[#5B2FA3] group-hover:text-white">
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  )
}
