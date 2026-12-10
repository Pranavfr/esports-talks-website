'use client'

import Image from 'next/image'
import { useState } from 'react'
import { getInitials, getMonogramStyle } from '@/lib/format'

export type MediaVariant = 'logo' | 'banner' | 'photo' | 'cover' | 'gallery'

const VARIANT_CLASSES: Record<MediaVariant, string> = {
  logo: 'rounded-[12px] object-contain bg-[#141925]',
  banner: 'rounded-[14px] object-cover bg-[#141925]',
  photo: 'rounded-[12px] object-cover bg-[#141925]',
  cover: 'rounded-[14px] object-cover bg-[#141925]',
  gallery: 'rounded-[12px] object-cover bg-[#141925]',
}

export function Media({
  src,
  alt,
  slug,
  fallbackText,
  variant = 'photo',
  className = '',
  sizes = '(max-width: 768px) 100vw, 50vw',
  priority = false,
}: {
  src: string | null | undefined
  alt: string
  slug: string
  fallbackText?: string
  variant?: MediaVariant
  className?: string
  sizes?: string
  priority?: boolean
}) {
  const [failed, setFailed] = useState(false)
  const cleanSrc = src?.trim() || ''

  if (!cleanSrc || failed) {
    const palette = getMonogramStyle(slug || alt || 'et')
    const initials = getInitials(fallbackText || alt || slug || 'ET')
    return (
      <div
        role="img"
        aria-label={alt}
        style={{
          backgroundColor: palette.bg,
          color: palette.text,
          borderColor: palette.border,
        }}
        className={`flex items-center justify-center border font-display font-bold tracking-tight select-none ${
          variant === 'banner' || variant === 'cover' || variant === 'gallery'
            ? 'rounded-[14px]'
            : 'rounded-[12px]'
        } ${className}`}
      >
        <span className={variant === 'banner' || variant === 'cover' ? 'text-2xl sm:text-3xl' : 'text-xs sm:text-sm'}>
          {initials}
        </span>
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden ${VARIANT_CLASSES[variant]} ${className}`}>
      <Image
        src={cleanSrc}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized
        onError={() => setFailed(true)}
        className={
          variant === 'logo'
            ? 'object-contain p-1.5'
            : variant === 'photo'
              ? 'object-cover object-top'
              : 'object-cover'
        }
      />
    </div>
  )
}
