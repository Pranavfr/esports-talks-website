'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

export function CopyCodeButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy sensitivity code ${value}`}
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#2A3142] bg-[#1C2333] px-3 text-xs font-semibold text-[#E8ECF4] transition hover:border-[var(--game-accent,#C6F135)]"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-[#9AA6BF]" aria-hidden="true" />
          <span>Copy</span>
        </>
      )}
    </button>
  )
}
