import Link from 'next/link'
import { Mail, Sparkles } from 'lucide-react'
import { SocialPlatformIcon } from '@/components/social-pills'

const socials = [
  {
    label: 'Discord Server',
    handle: 'Join Discord',
    href: 'https://discord.gg/Z8Amfxe7f4',
    platform: 'discord',
  },
  {
    label: 'X Community',
    handle: 'X Community',
    href: 'https://x.com/i/communities/1647207932642353152',
    platform: 'x',
  },
  {
    label: 'Instagram',
    handle: '@wetalkkesports',
    href: 'https://www.instagram.com/wetalkkesports',
    platform: 'instagram',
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

      {/* Topographic Contour Lines Pattern */}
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
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1600px] flex-col justify-between px-4 py-6 sm:px-6 lg:px-10">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-4 rounded-2xl border border-purple-500/20 bg-[#0F0720]/70 px-4 py-3 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <img
              src="/esportstalks-mark.jpg"
              alt="EsportsTalks Logo"
              className="h-10 w-10 rounded-xl border border-purple-400/40 object-cover shadow-[0_0_20px_rgba(124,58,237,0.45)]"
            />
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
        </header>

        {/* Hero Centerpiece */}
        <main className="my-auto py-12 sm:py-16">
          <div className="mx-auto max-w-7xl text-center">
            <h1 className="font-display text-4xl font-black uppercase leading-[1.01] tracking-tight text-white sm:text-6xl md:text-7xl lg:text-[88px]">
              INDIA&apos;S ESPORTS FUTURE
              <br />
              DESERVES A HOME.
              <br />
              <span className="mt-2 inline-block bg-gradient-to-r from-purple-300 via-purple-400 to-fuchsia-400 bg-clip-text text-transparent">
                WE&apos;RE BUILDING IT.
              </span>
            </h1>

            <p className="mx-auto mt-7 max-w-3xl text-lg leading-relaxed text-purple-100/85 sm:text-2xl">
              EsportsTalks is undergoing a full revamp — become part of building an esports wiki, live tournament desk, and stats hub designed to surpass Liquipedia.
            </p>

            {/* Primary Social, Contributor Application & Contact Actions */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/contribute"
                className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#9333EA] px-7 py-4 text-base font-bold text-white shadow-[0_0_30px_rgba(124,58,237,0.5)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#7C3AED] hover:to-[#A855F7]"
              >
                <Sparkles className="h-5 w-5" />
                <span>Become an EsportsTalks Contributor</span>
              </Link>

              {socials.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 rounded-xl border border-purple-500/30 bg-[#140A2B]/80 px-5 py-3.5 text-sm font-semibold text-purple-100 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-400/60 hover:bg-purple-900/40"
                >
                  <SocialPlatformIcon platform={item.platform} className="h-4 w-4" />
                  <span>{item.handle}</span>
                </Link>
              ))}

              <Link
                href="mailto:esportstalk36@gmail.com"
                className="inline-flex items-center gap-2 rounded-xl border border-purple-500/25 bg-white/[0.03] px-5 py-3.5 text-sm font-semibold text-purple-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-400/50 hover:bg-white/[0.08]"
              >
                <Mail className="h-4 w-4 text-purple-300" />
                <span>Partnerships</span>
              </Link>
            </div>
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
