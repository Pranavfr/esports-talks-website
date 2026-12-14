'use client'

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'

export function CopySensitivityButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E4DCF4] bg-[#F6F3FC] px-3.5 py-2 text-xs font-bold text-[#5B2FA3] transition hover:border-[#5B2FA3]"
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-[#166534]" aria-hidden="true" />
          <span className="text-[#166534]">Copied!</span>
        </>
      ) : (
        <>
          <Copy className="h-4 w-4" aria-hidden="true" />
          <span>Copy</span>
        </>
      )}
    </button>
  )
}
