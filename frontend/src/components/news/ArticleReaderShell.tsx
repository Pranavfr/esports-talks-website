'use client'

import { useEffect, useState } from 'react'
import { Bold, Check, Copy, Type } from 'lucide-react'
import { Media } from '@/components/ui/Media'
import { MarkdownBody } from '@/components/ui/MarkdownBody'

interface ArticleReaderShellProps {
  slug?: string
  content: string
  coverImageUrl?: string | null
  title: string
  category: string
}

export function ArticleReaderShell({
  slug,
  content,
  coverImageUrl,
  title,
  category,
}: ArticleReaderShellProps) {
  const [isBold, setIsBold] = useState(false)
  const [largeText, setLargeText] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!slug) return
    try {
      const key = `et_read_${slug}`
      if (sessionStorage.getItem(key) === '1') return
      sessionStorage.setItem(key, '1')
    } catch {
      /* ignore sessionStorage restrictions */
    }
    const base =
      process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, '') ||
      'https://api.esportstalks.com'
    fetch(`${base}/api/v1/articles/${encodeURIComponent(slug)}/view`, {
      method: 'POST',
      keepalive: true,
    }).catch(() => {})
  }, [slug])

  async function onCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-[#F4F1FA] shadow-2xl">
      {/* Unified Cover Image inside the Article Card */}
      {coverImageUrl && (
        <div className="border-b border-white/10">
          <Media
            src={coverImageUrl}
            alt={title}
            fallbackText={category}
            priority
            className="aspect-[16/9] w-full sm:aspect-[16/8]"
            imgClassName="h-full w-full object-cover object-center"
            rounded="none"
          />
        </div>
      )}

      {/* Reader Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/25 px-5 py-3.5 sm:px-8">
        <span className="font-mono text-[11px] font-bold tracking-wider text-[#C4A8FF] uppercase">
          Reader Controls
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsBold((v) => !v)}
            aria-pressed={isBold}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              isBold
                ? 'border-[#A855F7] bg-[#6D28D9] text-white shadow-sm'
                : 'border-white/20 bg-white/10 text-white hover:border-[#A855F7] hover:bg-white/15'
            }`}
          >
            <Bold className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isBold ? 'Bold: ON' : 'Make Text Bold'}</span>
          </button>

          <button
            type="button"
            onClick={() => setLargeText((v) => !v)}
            aria-pressed={largeText}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              largeText
                ? 'border-[#A855F7] bg-[#6D28D9] text-white shadow-sm'
                : 'border-white/20 bg-white/10 text-white hover:border-[#A855F7] hover:bg-white/15'
            }`}
          >
            <Type className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{largeText ? 'A+ Large' : 'A Standard'}</span>
          </button>

          <button
            type="button"
            onClick={onCopyLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:border-[#A855F7] hover:bg-white/15"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied!' : 'Share'}</span>
          </button>
        </div>
      </div>

      {/* Article Body over translucent page backdrop */}
      <div className="p-6 sm:p-10">
        <MarkdownBody
          content={content}
          theme="dark"
          className={`${
            isBold
              ? 'font-semibold text-white [&_p]:font-semibold [&_p]:text-white [&_li]:font-semibold [&_li]:text-white'
              : ''
          } ${largeText ? 'text-[19px] [&_p]:leading-9 [&_li]:leading-9' : ''}`}
        />
      </div>
    </div>
  )
}
