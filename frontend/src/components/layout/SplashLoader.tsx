'use client'

import { useEffect, useState } from 'react'

const SPLASH_STORAGE_KEY = 'et_splash_seen_v3'
const MIN_BRAND_MS = 380
const MAX_WAIT_MS = 1200
const FADE_DURATION_MS = 360

export function SplashLoader() {
  const [phase, setPhase] = useState<'show' | 'fade' | 'done'>('show')

  useEffect(() => {
    if (document.documentElement.dataset.etSplash === 'done') {
      setPhase('done')
      return
    }

    try {
      window.sessionStorage.setItem(SPLASH_STORAGE_KEY, '1')
    } catch {
      // ignore storage errors
    }

    const start = performance.now()
    let finished = false
    let fadeTimer: number | undefined

    const triggerFade = () => {
      if (finished) return
      finished = true
      const elapsed = performance.now() - start
      const remaining = Math.max(0, MIN_BRAND_MS - elapsed)
      fadeTimer = window.setTimeout(() => setPhase('fade'), remaining)
    }

    if (document.readyState === 'complete') {
      triggerFade()
    } else {
      window.addEventListener('load', triggerFade, { once: true })
    }

    // Safety cap so a slow third-party image never traps the user on the splash screen
    const maxTimer = window.setTimeout(triggerFade, MAX_WAIT_MS)

    return () => {
      window.removeEventListener('load', triggerFade)
      if (fadeTimer) window.clearTimeout(fadeTimer)
      window.clearTimeout(maxTimer)
    }
  }, [])

  useEffect(() => {
    if (phase !== 'fade') return
    const hideTimer = window.setTimeout(() => {
      document.documentElement.dataset.etSplash = 'done'
      setPhase('done')
    }, FADE_DURATION_MS)
    return () => window.clearTimeout(hideTimer)
  }, [phase])

  if (phase === 'done') return null

  return (
    <div
      id="et-splash-loader"
      aria-hidden="true"
      onClick={() => setPhase('fade')}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#07060B] transition-opacity duration-300 ease-out ${
        phase === 'fade' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Lightweight Matte Backlight (no heavy GPU blur filter on mobile) */}
      <div
        className="pointer-events-none absolute h-[380px] w-[380px] rounded-full opacity-70"
        style={{
          background:
            'radial-gradient(circle, rgba(139,92,246,0.22) 0%, rgba(91,47,163,0.08) 42%, transparent 72%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <div className="et-splash-logo relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.webp"
            alt="EsportsTalks"
            width={88}
            height={88}
            decoding="sync"
            className="h-20 w-20 rounded-2xl object-contain sm:h-22 sm:w-22"
          />
        </div>

        <p className="et-splash-wordmark mt-5 font-heading text-xs font-bold tracking-[0.34em] text-white/90 uppercase sm:text-sm">
          EsportsTalks
        </p>

        <div className="et-splash-line mt-3 h-px w-36 bg-gradient-to-r from-transparent via-[#C4A8FF]/70 to-transparent sm:w-44" />
      </div>
    </div>
  )
}
