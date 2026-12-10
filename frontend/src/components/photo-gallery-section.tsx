'use client'

import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react'
import type { GalleryImageItem } from '@esportstalks/backend'

export function PhotoGallerySection({
  title = 'Photo Gallery',
  images,
}: {
  title?: string
  images?: GalleryImageItem[] | null
}) {
  const items = (images ?? []).filter((img) => Boolean(img?.url))
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  useEffect(() => {
    if (activeIndex === null) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setActiveIndex(null)
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        )
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % items.length
        )
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIndex, items.length])

  if (items.length === 0) return null

  const active = activeIndex !== null ? items[activeIndex] : null

  return (
    <section className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
          <Images className="h-4 w-4 text-purple-400" />
          <span>{title}</span>
          <span className="rounded-full bg-purple-600/25 px-2 py-0.5 font-mono text-[10px] font-bold text-purple-200">
            {items.length}
          </span>
        </h3>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((img, idx) => (
          <button
            key={`${img.url}-${idx}`}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className="group overflow-hidden rounded-xl border border-purple-500/20 bg-[#090414] text-left transition hover:border-purple-400/60"
          >
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#130826]">
              <img
                src={img.url}
                alt={img.caption || `${title} ${idx + 1}`}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            </div>
            {img.caption && (
              <p className="truncate px-2.5 py-2 text-[11px] font-medium text-purple-200/80">
                {img.caption}
              </p>
            )}
          </button>
        ))}
      </div>

      {active && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="Close gallery"
              className="absolute right-2 top-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-purple-500/30 bg-[#0E071D]/90 text-white hover:border-purple-400"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative flex w-full items-center justify-center">
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((activeIndex - 1 + items.length) % items.length)
                  }
                  aria-label="Previous image"
                  className="mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-purple-500/30 bg-[#0E071D]/90 text-white hover:border-purple-400"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <img
                src={active.url}
                alt={active.caption || `${title} ${activeIndex + 1}`}
                className="max-h-[78vh] w-auto max-w-full rounded-2xl border border-purple-500/30 object-contain shadow-2xl"
              />

              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((activeIndex + 1) % items.length)
                  }
                  aria-label="Next image"
                  className="ml-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-purple-500/30 bg-[#0E071D]/90 text-white hover:border-purple-400"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-purple-200">
              <span className="font-mono text-purple-400">
                {activeIndex + 1} / {items.length}
              </span>
              {active.caption && <span>{active.caption}</span>}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
