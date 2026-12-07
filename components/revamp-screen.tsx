'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Instagram, Twitter, Mail } from 'lucide-react'
import { DiscordIcon } from '@/components/ui/discord-icon'

const socials = [
  {
    label: 'Discord Server',
    handle: 'Join Discord',
    href: 'https://discord.gg/Z8Amfxe7f4',
    icon: DiscordIcon,
    primary: true,
  },
  {
    label: 'X Community',
    handle: 'X Community',
    href: 'https://x.com/i/communities/1647207932642353152',
    icon: Twitter,
    primary: false,
  },
  {
    label: 'Instagram',
    handle: '@wetalkkesports',
    href: 'https://www.instagram.com/wetalkkesports',
    icon: Instagram,
    primary: false,
  },
]

export function RevampScreen() {
  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#06030D] text-white selection:bg-purple-500/40 selection:text-white">
      {/* Ambient Royal Purple Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 left-1/2 h-[640px] w-[960px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#6D28D9]/45 via-[#5B21B6]/20 to-transparent blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 right-[-10%] h-[520px] w-[520px] rounded-full bg-[#7C3AED]/25 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1/4 left-[-10%] h-[420px] w-[420px] rounded-full bg-[#4C1D95]/30 blur-[120px]"
      />

      {/* Topographic Contour Lines Pattern matching EsportsTalks Brand Art */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.18]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="et-topo"
            width="420"
            height="420"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M-40 90 C 60 30, 140 150, 240 90 C 330 35, 390 110, 460 70"
              fill="none"
              stroke="#A855F7"
              strokeWidth="1.2"
            />
            <path
              d="M-40 160 C 70 100, 160 220, 260 155 C 350 95, 400 185, 460 140"
              fill="none"
              stroke="#7C3AED"
              strokeWidth="1.2"
            />
            <path
              d="M-40 245 C 80 185, 150 300, 275 235 C 365 185, 410 265, 460 225"
              fill="none"
              stroke="#9333EA"
              strokeWidth="1.2"
            />
            <path
              d="M-40 330 C 75 270, 170 385, 290 320 C 370 275, 415 350, 460 310"
              fill="none"
              stroke="#6D28D9"
              strokeWidth="1.2"
            />
            <circle cx="130" cy="115" r="2.5" fill="#C084FC" />
            <circle cx="310" cy="245" r="2.5" fill="#A855F7" />
            <circle cx="215" cy="345" r="2" fill="#C084FC" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#et-topo)" />
      </svg>

      {/* Subtle Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,#06030D_95%)]"
      />

      {/* Main Container */}
      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Bar */}
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between gap-4 rounded-2xl border border-purple-500/20 bg-[#0F0720]/70 px-4 py-3 backdrop-blur-xl"
        >
          <div className="flex items-center gap-3">
            <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-purple-400/40 shadow-[0_0_20px_rgba(124,58,237,0.45)]">
              <Image
                src="/esportstalks-mark.jpg"
                alt="EsportsTalks Logo"
                fill
                className="object-cover"
                priority
              />
            </div>
            <div>
              <span className="font-display text-lg font-extrabold tracking-tight text-white">
                ESPORTS<span className="text-purple-400">TALKS</span>
              </span>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-purple-300/75">
                esportstalks.in
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-600/20 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-purple-200 shadow-[0_0_24px_rgba(139,92,246,0.25)]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-purple-400 opacity-80" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-purple-300" />
            </span>
            <span>UNDER REVAMP</span>
          </div>
        </motion.header>

        {/* Hero Centerpiece */}
        <main className="my-auto py-12 sm:py-16">
          <div className="mx-auto max-w-5xl text-center">
            {/* Main Big Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08 }}
              className="font-display text-3xl font-black uppercase leading-[1.02] tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl"
            >
              INDIA&apos;S ESPORTS FUTURE
              <br />
              DESERVES A HOME.
              <br />
              <span className="mt-2 inline-block bg-gradient-to-r from-purple-300 via-purple-400 to-fuchsia-400 bg-clip-text text-transparent">
                WE&apos;RE BUILDING IT.
              </span>
            </motion.h1>

            {/* Clean Subheading */}
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16 }}
              className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-purple-100/75 sm:text-xl"
            >
              EsportsTalks is undergoing a full revamp — stay locked in with our
              community while we build what&apos;s next.
            </motion.p>

            {/* Primary Social & Contact Actions */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24 }}
              className="mt-10 flex flex-wrap items-center justify-center gap-3.5"
            >
              {socials.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={
                      item.primary
                        ? 'inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#9333EA] px-6 py-3.5 text-sm font-bold text-white shadow-[0_0_30px_rgba(124,58,237,0.5)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#7C3AED] hover:to-[#A855F7]'
                        : 'inline-flex items-center gap-2.5 rounded-xl border border-purple-500/30 bg-[#140A2B]/80 px-5 py-3.5 text-sm font-semibold text-purple-100 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-400/60 hover:bg-purple-900/40'
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.handle}</span>
                  </Link>
                )
              })}

              <Link
                href="mailto:esportstalk36@gmail.com"
                className="inline-flex items-center gap-2 rounded-xl border border-purple-500/25 bg-white/[0.03] px-5 py-3.5 text-sm font-semibold text-purple-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-400/50 hover:bg-white/[0.08]"
              >
                <Mail className="h-4 w-4 text-purple-300" />
                <span>Partnerships</span>
              </Link>
            </motion.div>
          </div>
        </main>

        {/* Minimal Footer */}
        <footer className="flex flex-col items-center justify-between gap-3 border-t border-purple-500/15 pt-5 text-xs text-purple-200/60 sm:flex-row">
          <p>
            © {new Date().getFullYear()} EsportsTalks. All rights reserved.
          </p>
          <p className="text-center sm:text-right">
            esportstalks.in · Revamp in Progress
          </p>
        </footer>
      </div>
    </div>
  )
}
