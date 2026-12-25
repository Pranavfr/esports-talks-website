'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { GLOSSARY_ENTRIES } from '@/lib/glossary'

export function GlossaryClient() {
  const [query, setQuery] = useState('')

  const sorted = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...GLOSSARY_ENTRIES]
      .filter(
        (e) =>
          !q ||
          e.term.toLowerCase().includes(q) ||
          e.definition.toLowerCase().includes(q) ||
          (e.aliases ?? []).some((a) => a.toLowerCase().includes(q))
      )
      .sort((a, b) => a.term.localeCompare(b.term))
  }, [query])

  const letters = useMemo(() => {
    return Array.from(new Set(sorted.map((e) => e.term[0].toUpperCase())))
  }, [sorted])

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/45"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search esports terms…"
          aria-label="Search glossary terms"
          className="h-12 w-full rounded-2xl border border-white/15 bg-[#0B0814]/80 pr-4 pl-11 text-sm text-white placeholder:text-white/45 backdrop-blur-xl focus:border-[#8E5CF6] focus:outline-none"
        />
      </div>

      {letters.length > 0 && (
        <nav
          aria-label="Jump to letter"
          className="sticky top-16 z-20 flex flex-wrap gap-1 rounded-2xl border border-white/15 bg-[#0B0814]/85 p-2 shadow-lg backdrop-blur-xl"
        >
          {letters.map((letter) => (
            <a
              key={letter}
              href={`#letter-${letter}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl font-mono text-xs font-bold text-[#C4A8FF] transition hover:bg-[#5B2FA3]/40 hover:text-white"
            >
              {letter}
            </a>
          ))}
        </nav>
      )}

      {sorted.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 p-8 text-center text-sm text-white/65 backdrop-blur-xl">
          No terms match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="space-y-3.5">
          {sorted.map((entry, idx) => {
            const letter = entry.term[0].toUpperCase()
            const isFirstForLetter =
              idx === 0 || sorted[idx - 1].term[0].toUpperCase() !== letter
            return (
              <article
                key={entry.term}
                id={isFirstForLetter ? `letter-${letter}` : undefined}
                className="scroll-mt-32 rounded-2xl border border-white/12 bg-[#0B0814]/70 p-5 text-white backdrop-blur-xl transition hover:border-[#8E5CF6]/50"
              >
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 className="font-heading text-lg font-bold text-white">
                    {entry.term}
                  </h2>
                  {entry.aliases && entry.aliases.length > 0 && (
                    <span className="font-mono text-xs text-white/55">
                      ({entry.aliases.join(', ')})
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-white/75">
                  {entry.definition}
                </p>
                {entry.usedOn.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-[11px] font-semibold text-white/50 uppercase">
                      Used on:
                    </span>
                    {entry.usedOn.map((u) => (
                      <Link
                        key={u.href}
                        href={u.href}
                        className="rounded-full border border-[#8E5CF6]/35 bg-[#5B2FA3]/25 px-2.5 py-0.5 font-semibold text-[#C4A8FF] transition hover:bg-[#5B2FA3]/50 hover:text-white"
                      >
                        {u.label}
                      </Link>
                    ))}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
