'use client'

import { useEffect, useState } from 'react'

const SPLASH_STORAGE_KEY = 'et_splash_seen_v3'
const SPLASH_DURATION_MS = 2100
const FADE_DURATION_MS = 550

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

    const fadeTimer = window.setTimeout(() => {
      setPhase('fade')
    }, SPLASH_DURATION_MS)

    return () => window.clearTimeout(fadeTimer)
  }, [])

  useEffect(() => {
    if (phase !== 'fade') return

    const hideTimer = window.setTimeout(() => {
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
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#05020A] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        phase === 'fade'
          ? 'pointer-events-none scale-[1.04] opacity-0 blur-[2px]'
          : 'opacity-100'
      }`}
    >
      {/* Volumetric Obsidian Backlight */}
      <div
        className="et-splash-bloom pointer-events-none absolute h-[420px] w-[420px] rounded-full opacity-60 blur-[120px]"
        style={{
          background:
            'radial-gradient(circle, rgba(139,92,246,0.38) 0%, rgba(91,47,163,0.14) 45%, transparent 72%)',
        }}
      />

      {/* Floating Unboxed ET Crest + Cinema Wordmark + Center-Out Hairline */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <div className="et-splash-logo relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="EsportsTalks"
            className="h-20 w-20 rounded-2xl object-contain drop-shadow-[0_12px_36px_rgba(139,92,246,0.45)] sm:h-24 sm:w-24"
          />
        </div>

        <p className="et-splash-wordmark mt-6 font-heading text-xs font-bold tracking-[0.34em] text-white/90 uppercase sm:text-sm">
          EsportsTalks
        </p>

        {/* 1px Center-Out Hairline */}
        <div className="et-splash-line mt-3.5 h-px w-36 bg-gradient-to-r from-transparent via-[#C4A8FF]/70 to-transparent sm:w-44" />
      </div>
    </div>
  )
}
