'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { lookupGlossaryTerm } from '@/lib/glossary'

interface TermProps {
  term: string
  children?: React.ReactNode
}

export function Term({ term, children }: TermProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLSpanElement>(null)
  const entry = lookupGlossaryTerm(term)

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('mousedown', onClickOutside)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('mousedown', onClickOutside)
    }
  }, [open])

  if (!entry) {
    return <span>{children ?? term}</span>
  }

  return (
    <span ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="cursor-help border-b border-dotted border-[#C4A8FF]/70 font-medium text-[#C4A8FF] hover:text-white"
      >
        {children ?? term}
      </button>
      {open && (
        <span
          role="dialog"
          aria-label={`Definition of ${entry.term}`}
          className="absolute bottom-full left-0 z-50 mb-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-white/15 bg-[#120926]/95 p-3.5 text-left text-xs text-white shadow-2xl backdrop-blur-xl sm:left-1/2 sm:-translate-x-1/2"
        >
          <span className="block font-bold text-[#C4A8FF]">{entry.term}</span>
          <span className="mt-1 block leading-relaxed text-white/85">
            {entry.definition}
          </span>
          <Link
            href="/glossary"
            className="mt-2 inline-block font-semibold text-[#C4A8FF] hover:text-white hover:underline"
          >
            See full glossary →
          </Link>
        </span>
      )}
    </span>
  )
}
