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
        className="cursor-help border-b border-dotted border-[#C4B5FD]/70 font-medium text-[#C4B5FD] hover:text-white"
      >
        {children ?? term}
      </button>
      {open && (
        <span
          role="dialog"
          aria-label={`Definition of ${entry.term}`}
          className="absolute bottom-full left-0 z-50 mb-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-white/[0.12] bg-[#15151A] p-3.5 text-left text-xs text-white shadow-2xl sm:left-1/2 sm:-translate-x-1/2"
        >
          <span className="block font-heading font-black text-[#C4B5FD] uppercase">
            {entry.term}
          </span>
          <span className="mt-1 block leading-relaxed text-[#D4D4D8]">
            {entry.definition}
          </span>
          <Link
            href="/glossary"
            className="mt-2 inline-block font-mono text-[10px] font-bold text-[#C4B5FD] uppercase hover:text-white hover:underline"
          >
            See full glossary →
          </Link>
        </span>
      )}
    </span>
  )
}
