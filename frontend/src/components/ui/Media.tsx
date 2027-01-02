'use client'

import { useState } from 'react'
import { getInitials } from '@/lib/format'

interface MediaProps {
  src?: string | null
  alt: string
  fallbackText?: string
  className?: string
  imgClassName?: string
  priority?: boolean
  rounded?: 'none' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
  surface?: 'auto' | 'light' | 'dark'
}

const ROUNDED_MAP = {
  none: 'rounded-none',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  full: 'rounded-full',
}

export function Media({
  src,
  alt,
  fallbackText,
  className = '',
  imgClassName = 'h-full w-full object-cover',
  priority = false,
  rounded = 'xl',
  surface = 'auto',
}: MediaProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const initials = getInitials(fallbackText ?? alt)
  const roundClass = ROUNDED_MAP[rounded]

  const isFailed = Boolean(src && failedSrc === src)

  if (!src || isFailed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-[#15151A] font-bold text-white/80 select-none ${roundClass} ${className}`}
      >
        <span className="text-sm tracking-tight">{initials}</span>
      </div>
    )
  }

  const isDarkLogo =
    surface === 'dark' ||
    (surface === 'auto' && /(?:^|[-_/])dark(?:mode)?(?:[-_./]|$)/i.test(src))
  const bgClass = isDarkLogo ? 'bg-[#111115]' : 'bg-[#15151A]'

  const isPositioned = /\b(?:absolute|fixed|sticky)\b/.test(className)

  return (
    <div className={`${isPositioned ? '' : 'relative '}overflow-hidden ${bgClass} ${roundClass} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(src)}
        className={`block ${imgClassName}`}
      />
    </div>
  )
}
