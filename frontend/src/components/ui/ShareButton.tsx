'use client'

import { useState } from 'react'
import { Check, Share2 } from 'lucide-react'

export interface ShareButtonProps {
  title?: string
  text?: string
  url?: string
  label?: string
  size?: 'sm' | 'md'
  className?: string
}

export function ShareButton({
  title,
  text,
  url,
  label = 'Share',
  size = 'md',
  className = '',
}: ShareButtonProps) {
  const [copied, setCopied] = useState(false)

  const handleShare = async () => {
    if (typeof window === 'undefined') return

    const shareUrl = url
      ? new URL(url, window.location.origin).toString()
      : window.location.href
    const shareTitle = title || document.title

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          ...(text ? { text } : {}),
          url: shareUrl,
        })
        return
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = shareUrl
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  const sizeClass =
    size === 'sm'
      ? 'h-8 px-2.5 text-xs gap-1.5 rounded-lg'
      : 'h-9 px-3.5 text-xs gap-2 rounded-xl'

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label={copied ? 'Link copied' : label}
      className={`inline-flex shrink-0 items-center justify-center border border-white/[0.12] bg-[#15151A] font-semibold text-white/90 transition hover:border-white/[0.26] hover:bg-white/[0.08] hover:text-white ${sizeClass} ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          <span className="text-emerald-300">Copied</span>
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  )
}
