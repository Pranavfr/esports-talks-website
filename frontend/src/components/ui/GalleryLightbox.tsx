'use client'

import { useState, useEffect } from 'react'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import type { GalleryImageItem } from '@esportstalks/backend'
import { Media } from './Media'

interface GalleryLightboxProps {
  images: GalleryImageItem[]
  title?: string
}

export function GalleryLightbox({ images, title = 'Gallery' }: GalleryLightboxProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  useEffect(() => {
    if (activeIndex === null) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setActiveIndex(null)
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % images.length
        )
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + images.length) % images.length
        )
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIndex, images.length])

  if (!images || images.length === 0) return null

  const active = activeIndex !== null ? images[activeIndex] : null

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((item, idx) => (
          <button
            key={`${item.url}-${idx}`}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className="group relative overflow-hidden rounded-xl border border-[#E4DCF4] bg-white text-left focus-visible:ring-2 focus-visible:ring-[#5B2FA3]"
          >
            <Media
              src={item.url}
              alt={item.caption || `${title} photo ${idx + 1}`}
              fallbackText={title}
              className="aspect-video w-full"
              imgClassName="h-full w-full object-cover transition duration-200 group-hover:scale-105"
              rounded="none"
            />
            {item.caption && (
              <span className="block truncate px-2.5 py-1.5 text-xs text-[#5F5875]">
                {item.caption}
              </span>
            )}
          </button>
        ))}
      </div>

      {active && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={active.caption || `${title} image viewer`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-[95vw] overflow-hidden rounded-2xl bg-white p-2 shadow-2xl sm:w-auto sm:max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="Close image viewer"
              className="absolute top-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#1E1633] shadow hover:bg-white"
            >
              <X className="h-5 w-5" />
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((activeIndex - 1 + images.length) % images.length)
                  }
                  aria-label="Previous image"
                  className="absolute top-1/2 left-3 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1E1633] shadow hover:bg-white"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex((activeIndex + 1) % images.length)}
                  aria-label="Next image"
                  className="absolute top-1/2 right-3 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1E1633] shadow hover:bg-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.url}
              alt={active.caption || `${title} photo ${activeIndex + 1}`}
              className="max-h-[78vh] w-auto rounded-xl object-contain"
            />
            {active.caption && (
              <p className="px-3 py-2 text-center text-sm text-[#5F5875]">
                {active.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
