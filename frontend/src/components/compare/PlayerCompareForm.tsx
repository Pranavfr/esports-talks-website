'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeftRight, GitCompare, Search, X } from 'lucide-react'
import { Media } from '@/components/ui/Media'

export interface ComparePlayerOption {
  id: string
  slug: string
  ign: string
  realName?: string | null
  teamName?: string | null
  role?: string | null
  photoUrl?: string | null
}

function PlayerCombobox({
  id,
  name,
  label,
  players,
  selectedSlug,
  onSelect,
  excludeSlug,
  placeholder,
}: {
  id: string
  name: string
  label: string
  players: ComparePlayerOption[]
  selectedSlug: string
  onSelect: (slug: string) => void
  excludeSlug?: string
  placeholder: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const selectedPlayer = useMemo(
    () => players.find((p) => p.slug === selectedSlug) ?? null,
    [players, selectedSlug]
  )
  const [query, setQuery] = useState(selectedPlayer?.ign ?? '')
  const [open, setOpen] = useState(false)
  const [highlightIdx, setHighlightIdx] = useState(0)

  useEffect(() => {
    setQuery(selectedPlayer?.ign ?? '')
  }, [selectedPlayer])

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
        setQuery(selectedPlayer?.ign ?? '')
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [selectedPlayer])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const pool = excludeSlug ? players.filter((p) => p.slug !== excludeSlug) : players
    if (!q) return pool.slice(0, 40)
    return pool
      .filter((p) => {
        const hay = `${p.ign} ${p.realName ?? ''} ${p.teamName ?? ''} ${p.role ?? ''}`.toLowerCase()
        return hay.includes(q)
      })
      .sort((a, b) => {
        const aExact = a.ign.toLowerCase() === q ? 0 : a.ign.toLowerCase().startsWith(q) ? 1 : 2
        const bExact = b.ign.toLowerCase() === q ? 0 : b.ign.toLowerCase().startsWith(q) ? 1 : 2
        return aExact - bExact || a.ign.localeCompare(b.ign)
      })
      .slice(0, 40)
  }, [players, query, excludeSlug])

  useEffect(() => {
    setHighlightIdx(0)
  }, [query, open])

  const choose = (player: ComparePlayerOption) => {
    onSelect(player.slug)
    setQuery(player.ign)
    setOpen(false)
  }

  const clear = () => {
    onSelect('')
    setQuery('')
    setOpen(true)
  }

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="block font-mono text-[11px] font-bold tracking-wider text-white/65 uppercase"
      >
        {label}
      </label>

      <input type="hidden" name={name} value={selectedSlug} />

      <div className="relative mt-1.5">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
          aria-hidden="true"
        />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          autoComplete="off"
          value={query}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            if (!open) setOpen(true)
            if (selectedSlug && e.target.value.trim() === '') {
              onSelect('')
            }
          }}
          onKeyDown={(e) => {
            if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              setOpen(true)
              return
            }
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setHighlightIdx((i) => Math.min(filtered.length - 1, i + 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setHighlightIdx((i) => Math.max(0, i - 1))
            } else if (e.key === 'Enter' && open && filtered[highlightIdx]) {
              e.preventDefault()
              choose(filtered[highlightIdx])
            } else if (e.key === 'Escape') {
              setOpen(false)
              setQuery(selectedPlayer?.ign ?? '')
            }
          }}
          className="h-11 w-full rounded-xl border border-white/15 bg-[#120926]/85 pr-9 pl-10 text-sm text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
        />
        {(query || selectedSlug) && (
          <button
            type="button"
            onClick={clear}
            aria-label={`Clear ${label}`}
            className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-white/50 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          className="absolute z-50 mt-1.5 max-h-72 w-full overflow-y-auto rounded-2xl border border-white/15 bg-[#120926]/98 p-1.5 shadow-2xl backdrop-blur-xl"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-4 text-center text-xs text-white/55">
              No players found for &ldquo;{query}&rdquo;
            </li>
          ) : (
            filtered.map((p, idx) => {
              const active = idx === highlightIdx
              const isSelected = p.slug === selectedSlug
              return (
                <li
                  key={p.id}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    choose(p)
                  }}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                    active
                      ? 'bg-[#5B2FA3]/45 text-white'
                      : isSelected
                        ? 'bg-white/10 text-white'
                        : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#0B0814]">
                    <Media
                      src={p.photoUrl}
                      alt={p.ign}
                      fallbackText={p.ign}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover object-top"
                      rounded="none"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-heading text-xs font-extrabold text-white">
                      {p.ign}
                      {p.realName ? (
                        <span className="ml-1.5 font-sans font-normal text-white/50">
                          {p.realName}
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate font-mono text-[10px] text-white/55">
                      {p.teamName ?? 'Free Agent'}
                      {p.role ? ` · ${p.role}` : ''}
                    </p>
                  </div>
                </li>
              )
            })
          )}
        </ul>
      )}
    </div>
  )
}

export function PlayerCompareForm({
  gameSlug,
  players,
  initialA = '',
  initialB = '',
}: {
  gameSlug: string
  players: ComparePlayerOption[]
  initialA?: string
  initialB?: string
}) {
  const router = useRouter()
  const [slugA, setSlugA] = useState(initialA)
  const [slugB, setSlugB] = useState(initialB)

  useEffect(() => {
    setSlugA(initialA)
  }, [initialA])

  useEffect(() => {
    setSlugB(initialB)
  }, [initialB])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (slugA) params.set('a', slugA)
    if (slugB) params.set('b', slugB)
    const qs = params.toString()
    router.push(`/${gameSlug}/compare${qs ? `?${qs}` : ''}`)
  }

  const handleSwap = () => {
    setSlugA(slugB)
    setSlugB(slugA)
  }

  return (
    <form
      method="GET"
      action={`/${gameSlug}/compare`}
      onSubmit={handleSubmit}
      className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-[1fr_auto_1fr_auto]"
    >
      <PlayerCombobox
        id="player-a"
        name="a"
        label="Player A"
        players={players}
        selectedSlug={slugA}
        onSelect={setSlugA}
        excludeSlug={slugB || undefined}
        placeholder="Search player A by IGN, name, or team…"
      />

      <div className="flex items-end justify-center">
        <button
          type="button"
          onClick={handleSwap}
          title="Swap Player A and Player B"
          aria-label="Swap Player A and Player B"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white/75 transition hover:border-[#8E5CF6]/60 hover:bg-[#5B2FA3]/30 hover:text-white"
        >
          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <PlayerCombobox
        id="player-b"
        name="b"
        label="Player B"
        players={players}
        selectedSlug={slugB}
        onSelect={setSlugB}
        excludeSlug={slugA || undefined}
        placeholder="Search player B by IGN, name, or team…"
      />

      <div className="flex items-end">
        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#5B2FA3] px-6 text-sm font-bold text-white transition hover:bg-[#6E3BC2] md:w-auto"
        >
          <GitCompare className="h-4 w-4" aria-hidden="true" />
          Compare
        </button>
      </div>
    </form>
  )
}
