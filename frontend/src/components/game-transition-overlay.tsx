'use client'

import { useCallback, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Sparkles } from 'lucide-react'
import { Media } from '@/components/ui/media'

export type GameTransitionMode = 'warp' | 'portal' | 'glitch' | 'slice' | 'video' | 'none'

export interface ActiveGameTransition {
  slug: string
  name: string
  shortName: string
  logoUrl: string | null
  accentColor: string
  mode: GameTransitionMode
  videoUrl: string | null
  durationMs: number
}

function getYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url)
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
    if (host === 'youtu.be') {
      return parsed.pathname.split('/').filter(Boolean)[0] ?? null
    }
    if (host.endsWith('youtube.com')) {
      const v = parsed.searchParams.get('v')
      if (v) return v
      const parts = parsed.pathname.split('/').filter(Boolean)
      if ((parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'embed') && parts[1]) {
        return parts[1]
      }
    }
  } catch {
    return null
  }
  return null
}

export function GameTransitionOverlay({
  target,
  onComplete,
}: {
  target: ActiveGameTransition | null
  onComplete: (slug: string) => void
}) {
  if (!target || typeof document === 'undefined') return null
  return createPortal(
    <GameTransitionOverlayInner
      key={target.slug}
      target={target}
      onComplete={onComplete}
    />,
    document.body
  )
}

function GameTransitionOverlayInner({
  target,
  onComplete,
}: {
  target: ActiveGameTransition
  onComplete: (slug: string) => void
}) {
  const doneRef = useRef(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const safetyTimerRef = useRef<number | null>(null)

  const finishNow = useCallback(() => {
    if (doneRef.current) return
    doneRef.current = true
    if (safetyTimerRef.current) {
      window.clearTimeout(safetyTimerRef.current)
      safetyTimerRef.current = null
    }
    onComplete(target.slug)
  }, [target.slug, onComplete])

  const hasVideo = Boolean(target.videoUrl?.trim())
  const isDirectVideo = Boolean(
    hasVideo && /\.(mp4|webm|mov|ogg)(\?.*)?$/i.test(target.videoUrl!)
  )
  const youtubeId = hasVideo && !isDirectVideo ? getYouTubeId(target.videoUrl!) : null
  const customMs = target.durationMs ?? 0

  useEffect(() => {
    doneRef.current = false

    const prevHtmlOverflow = document.documentElement.style.overflow
    const prevBodyOverflow = document.body.style.overflow
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (isDirectVideo) {
      const el = videoRef.current
      if (el) {
        el.currentTime = 0
        el.muted = false
        const playPromise = el.play()
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            el.muted = true
            el.play().catch(() => {
              finishNow()
            })
          })
        }
      }

      if (customMs > 0) {
        safetyTimerRef.current = window.setTimeout(finishNow, customMs)
      } else {
        safetyTimerRef.current = window.setTimeout(finishNow, 25000)
      }
    } else if (youtubeId) {
      const waitMs = customMs > 0 ? customMs : 4500
      safetyTimerRef.current = window.setTimeout(finishNow, waitMs)
    } else {
      const waitMs = prefersReduced
        ? 50
        : target.mode === 'none'
          ? 0
          : customMs > 0
            ? customMs
            : 1000
      safetyTimerRef.current = window.setTimeout(finishNow, waitMs)
    }

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow
      document.body.style.overflow = prevBodyOverflow
      if (safetyTimerRef.current) {
        window.clearTimeout(safetyTimerRef.current)
        safetyTimerRef.current = null
      }
    }
  }, [target.mode, isDirectVideo, youtubeId, customMs, finishNow])

  const accent = target.accentColor || '#C6F135'
  const effectiveMode = target.mode === 'none' && hasVideo ? 'video' : target.mode
  const cssAnimMs = customMs > 0 ? customMs : youtubeId ? 4500 : 1000

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Entering ${target.name} arena`}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        zIndex: 9999,
      }}
      className={`fixed inset-0 flex h-dvh w-screen items-center justify-center overflow-hidden bg-[#05070B] transition-fullscreen-enter transition-overlay-${effectiveMode}`}
    >
      {/* Fullscreen Direct Video Playback */}
      {hasVideo && isDirectVideo && (
        <video
          ref={videoRef}
          src={target.videoUrl!}
          playsInline
          preload="auto"
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget
            if (customMs === 0 && Number.isFinite(vid.duration) && vid.duration > 0) {
              if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current)
              safetyTimerRef.current = window.setTimeout(
                finishNow,
                Math.ceil(vid.duration * 1000) + 1200
              )
            }
          }}
          onEnded={finishNow}
          onError={() => {
            window.setTimeout(finishNow, 400)
          }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* Fullscreen YouTube Embed if non-MP4 YouTube link was attached */}
      {hasVideo && youtubeId && (
        <iframe
          src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=1&controls=0&rel=0&playsinline=1`}
          title={`${target.name} transition`}
          allow="autoplay; encrypted-media"
          className="pointer-events-none absolute inset-0 h-full w-full scale-105 border-0"
        />
      )}

      {/* Non-video Kinetic Geometry Animations */}
      {!isDirectVideo && !youtubeId && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 50%, ${accent}38 0%, rgba(5,7,11,0.95) 68%)`,
            }}
          />

          {effectiveMode === 'warp' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div
                className="h-56 w-56 rounded-full border-2 opacity-60 transition-warp-ring"
                style={{ borderColor: accent }}
              />
              <div
                className="absolute h-80 w-80 rounded-full border opacity-35 transition-warp-ring-delayed"
                style={{ borderColor: '#38BDF8' }}
              />
            </div>
          )}

          {effectiveMode === 'portal' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div
                className="h-72 w-72 rounded-full border-[3px] border-dashed opacity-70 transition-portal-spin"
                style={{ borderColor: accent }}
              />
            </div>
          )}

          {effectiveMode === 'slice' && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div
                className="absolute -left-1/4 top-0 h-full w-1/2 -skew-x-12 opacity-25 transition-slice-bar"
                style={{ backgroundColor: accent }}
              />
            </div>
          )}

          {effectiveMode === 'glitch' && (
            <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.035)_0px,rgba(255,255,255,0.035)_1px,transparent_1px,transparent_3px)]" />
          )}

          <div className="relative z-10 flex max-w-md flex-col items-center px-6 text-center transition-center-pop">
            <div
              className="mb-4 flex h-24 w-24 items-center justify-center rounded-3xl border-2 bg-[#0B0E14] p-2 shadow-2xl"
              style={{
                borderColor: accent,
                boxShadow: `0 0 48px ${accent}55`,
              }}
            >
              <Media
                src={target.logoUrl}
                alt={target.name}
                slug={target.slug}
                fallbackText={target.shortName}
                variant="logo"
                className="h-full w-full rounded-2xl border-0"
                sizes="96px"
              />
            </div>

            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0B0E14] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
              style={{ color: accent }}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Entering Game Arena
            </span>

            <h2 className="mt-3 font-graphic text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl">
              {target.name}
            </h2>
            <p className="mt-1.5 text-xs font-medium text-[#9AA6BF] sm:text-sm">
              Loading orgs, teams, players, creators &amp; Codex...
            </p>

            <div className="mt-5 h-1.5 w-52 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full transition-progress-fill"
                style={{
                  backgroundColor: accent,
                  animationDuration: `${cssAnimMs}ms`,
                }}
              />
            </div>

            <button
              type="button"
              onClick={finishNow}
              className="mt-6 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/20 bg-[#0B0E14] px-4 py-1.5 text-xs font-semibold text-[#E8ECF4] transition hover:border-white/50 hover:text-white"
            >
              <span>Skip</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
