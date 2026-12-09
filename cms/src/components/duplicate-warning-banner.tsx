'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AlertTriangle, ShieldCheck } from 'lucide-react'

interface DuplicateCandidate {
  id: string
  title: string
  subtitle: string
  href: string
  isVerified?: boolean
}

export function DuplicateWarningBanner({
  type,
  query,
  excludeId,
}: {
  type: 'player' | 'org' | 'game'
  query: string
  excludeId?: string | null
}) {
  const [candidates, setCandidates] = useState<DuplicateCandidate[]>([])

  useEffect(() => {
    const clean = query.trim()
    if (clean.length < 2) {
      return
    }
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/duplicates?type=${type}&q=${encodeURIComponent(clean)}`
        )
        if (!res.ok) return
        const data = (await res.json()) as { candidates?: DuplicateCandidate[] }
        if (!cancelled) {
          setCandidates(
            (data.candidates ?? []).filter((c) => c.id !== excludeId)
          )
        }
      } catch {
        // Silent fallback when offline
      }
    }, 220)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [type, query, excludeId])

  if (query.trim().length < 2 || candidates.length === 0) return null

  return (
    <div className="rounded-xl border border-[#F59E0B]/40 bg-[#422006]/60 p-3 text-xs">
      <div className="flex items-center gap-2 font-bold text-[#FDE68A]">
        <AlertTriangle className="h-4 w-4 shrink-0 text-[#FBBF24]" />
        <span>
          Possible duplicate {type}s already in database ({candidates.length}) —
          verify before creating a duplicate:
        </span>
      </div>
      <div className="mt-2 space-y-1.5">
        {candidates.map((c) => (
          <div
            key={c.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F59E0B]/25 bg-[#1B1206]/70 px-3 py-1.5"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-[#FEF3C7]">{c.title}</span>
                {c.isVerified && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-[#123828] px-1.5 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                    <ShieldCheck className="h-3 w-3" />
                    Verified
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#FDE68A]/80">{c.subtitle}</p>
            </div>
            <Link
              href={c.href}
              className="shrink-0 rounded-md bg-[#F59E0B]/20 px-2.5 py-1 text-[11px] font-bold text-[#FDE68A] hover:bg-[#F59E0B]/30"
            >
              Open Existing →
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}
