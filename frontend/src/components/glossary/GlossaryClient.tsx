'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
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
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search esports terms…"
        aria-label="Search glossary terms"
        className="h-11 w-full rounded-xl border border-[#E4DCF4] bg-white px-4 text-sm text-[#1E1633] placeholder:text-[#5F5875]"
      />

      {letters.length > 0 && (
        <nav
          aria-label="Jump to letter"
          className="sticky top-16 z-20 flex flex-wrap gap-1 rounded-2xl border border-[#E4DCF4] bg-white/95 p-2 backdrop-blur"
        >
          {letters.map((letter) => (
            <a
              key={letter}
              href={`#letter-${letter}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold text-[#5B2FA3] hover:bg-[#F6F3FC]"
            >
              {letter}
            </a>
          ))}
        </nav>
      )}

      {sorted.length === 0 ? (
        <div className="et-card p-8 text-center text-sm text-[#5F5875]">
          No terms match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="space-y-4">
          {sorted.map((entry, idx) => {
            const letter = entry.term[0].toUpperCase()
            const isFirstForLetter =
              idx === 0 || sorted[idx - 1].term[0].toUpperCase() !== letter
            return (
              <article
                key={entry.term}
                id={isFirstForLetter ? `letter-${letter}` : undefined}
                className="et-card scroll-mt-32 p-5"
              >
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 className="font-heading text-lg font-bold text-[#2A1556]">
                    {entry.term}
                  </h2>
                  {entry.aliases && entry.aliases.length > 0 && (
                    <span className="text-xs text-[#5F5875]">
                      ({entry.aliases.join(', ')})
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#1E1633]">
                  {entry.definition}
                </p>
                {entry.usedOn.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#5F5875]">Used on:</span>
                    {entry.usedOn.map((u) => (
                      <Link
                        key={u.href}
                        href={u.href}
                        className="rounded-full bg-[#EDE6FA] px-2.5 py-0.5 font-semibold text-[#5B2FA3] hover:underline"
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
