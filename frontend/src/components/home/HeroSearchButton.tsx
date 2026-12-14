'use client'

import { Search } from 'lucide-react'
import { openCommandPalette } from '@/components/layout/CommandPalette'

export function HeroSearchButton() {
  return (
    <button
      type="button"
      onClick={openCommandPalette}
      aria-label="Search a player, team, tournament or game"
      className="mx-auto mt-6 flex h-12 w-full max-w-2xl items-center gap-3 rounded-2xl border border-white/25 bg-white px-4 text-left text-sm text-[#5F5875] shadow-lg transition hover:border-white focus-visible:outline-white sm:h-14 sm:px-5 sm:text-base"
    >
      <Search className="h-5 w-5 shrink-0 text-[#5B2FA3]" aria-hidden="true" />
      <span className="flex-1 truncate">
        Search a player, team, tournament or game…
      </span>
      <kbd className="hidden rounded-lg border border-[#E4DCF4] bg-[#F6F3FC] px-2 py-1 font-mono text-xs text-[#5F5875] sm:inline">
        ⌘K
      </kbd>
    </button>
  )
}
