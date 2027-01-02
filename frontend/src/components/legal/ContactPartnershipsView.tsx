import Link from 'next/link'
import {
  ArrowUpRight,
  Award,
  Handshake,
  Mail,
  Megaphone,
  Newspaper,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'

const SPONSOR_PLACEMENTS = [
  {
    icon: Trophy,
    title: 'Tournament Hub Takeovers',
    tag: 'High Visibility',
    body: 'Co-brand live tournament pages, matchday scoreboards, and championship brackets with clickable sponsor badges.',
  },
  {
    icon: TrendingUp,
    title: 'Power Rankings & Rostermania',
    tag: 'Weekly Reach',
    body: 'Sponsor the weekly Power Index snapshots and Rostermania transfer wire followed by core esports fans.',
  },
  {
    icon: Users,
    title: 'Player, Org & Gear Spotlights',
    tag: 'Native Engagement',
    body: 'Feature your peripherals, devices, or brand partner badges directly across pro player and org profile hubs.',
  },
  {
    icon: Megaphone,
    title: 'Custom Campaigns & Drops',
    tag: 'Interactive',
    body: 'Launch dedicated editorial spotlights, tournament watch-along promos, and community activations.',
  },
] as const

function SponsorshipStageIllustration() {
  return (
    <svg
      viewBox="0 0 420 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full"
      role="img"
      aria-label="EsportsTalks sponsor engagement preview illustration"
    >
      <defs>
        <linearGradient id="sp-bg" x1="0" y1="0" x2="420" y2="260" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2A1254" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#0B0814" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="sp-accent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
      </defs>

      <rect x="4" y="4" width="412" height="252" rx="22" fill="url(#sp-bg)" stroke="#8E5CF6" strokeOpacity="0.35" strokeWidth="1.5" />

      {/* Top Broadcast Header */}
      <rect x="22" y="20" width="376" height="44" rx="12" fill="#FFFFFF" fillOpacity="0.05" stroke="#FFFFFF" strokeOpacity="0.12" />
      <circle cx="44" cy="42" r="7" fill="#34D399" />
      <rect x="60" y="34" width="118" height="7" rx="3.5" fill="#FFFFFF" fillOpacity="0.85" />
      <rect x="60" y="45" width="76" height="5" rx="2.5" fill="#C4A8FF" fillOpacity="0.65" />
      <rect x="284" y="30" width="102" height="24" rx="8" fill="#5B2FA3" stroke="#C4A8FF" strokeOpacity="0.5" />
      <text x="335" y="46" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="monospace">
        PRESENTED BY YOU
      </text>

      {/* Center Stage Cards */}
      <rect x="22" y="78" width="180" height="106" rx="16" fill="#FFFFFF" fillOpacity="0.04" stroke="#A855F7" strokeOpacity="0.4" />
      <rect x="36" y="92" width="68" height="16" rx="6" fill="#34D399" fillOpacity="0.18" />
      <text x="70" y="103" textAnchor="middle" fill="#6EE7B7" fontSize="8.5" fontWeight="700" fontFamily="monospace">
        LIVE HUB
      </text>
      <rect x="36" y="118" width="142" height="10" rx="4" fill="#FFFFFF" fillOpacity="0.85" />
      <rect x="36" y="135" width="106" height="7" rx="3.5" fill="#FFFFFF" fillOpacity="0.45" />
      <rect x="36" y="154" width="150" height="16" rx="6" fill="#5B2FA3" fillOpacity="0.55" />

      <rect x="218" y="78" width="180" height="106" rx="16" fill="#FFFFFF" fillOpacity="0.04" stroke="#FFFFFF" strokeOpacity="0.14" />
      <rect x="232" y="92" width="84" height="16" rx="6" fill="#FBBF24" fillOpacity="0.18" />
      <text x="274" y="103" textAnchor="middle" fill="#FDE68A" fontSize="8.5" fontWeight="700" fontFamily="monospace">
        BRAND SPOTLIGHT
      </text>
      {/* Engagement bars */}
      <rect x="232" y="122" width="152" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.1" />
      <rect x="232" y="122" width="126" height="8" rx="4" fill="url(#sp-accent)" />
      <rect x="232" y="140" width="152" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.1" />
      <rect x="232" y="140" width="102" height="8" rx="4" fill="#A855F7" />
      <rect x="232" y="158" width="152" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.1" />
      <rect x="232" y="158" width="138" height="8" rx="4" fill="#34D399" />

      {/* Bottom Engagement Strip */}
      <rect x="22" y="198" width="376" height="40" rx="12" fill="#FFFFFF" fillOpacity="0.04" stroke="#FFFFFF" strokeOpacity="0.1" />
      <text x="40" y="222" fill="#C4A8FF" fontSize="10" fontWeight="700" fontFamily="monospace">
        SPONSOR ENGAGEMENT · TOURNAMENTS · RANKINGS · PRO PROFILES
      </text>
    </svg>
  )
}

export function ContactPartnershipsView() {
  return (
    <div className="relative z-0 mx-auto max-w-[1140px] space-y-6 px-4 pt-24 pb-12 sm:px-6">
      <PageBackdrop src="/Moody Purple Esports Arena Background.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Contact & Partnerships' }]} />
      </div>

      {/* HERO WITH SPONSOR ILLUSTRATION */}
      <header
        id="partnerships"
        className="relative scroll-mt-24 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-6 text-white shadow-2xl sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
        />
        <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
              <Handshake className="h-3 w-3" aria-hidden="true" />
              Open for Sponsorships &amp; Partnerships
            </span>
            <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Partner With EsportsTalks
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-white/75 sm:text-base">
              We are open for brand sponsorships, tournament partnerships, and custom sponsor engagement across EsportsTalks. Reach dedicated esports fans right where they follow live brackets, rankings, and pro players.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href="mailto:esportstalkks@gmail.com?subject=Sponsorship%20%26%20Partnership%20Inquiry"
                className="inline-flex items-center gap-2 rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-[#6E3BC2]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                esportstalkks@gmail.com
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="mailto:esportstalkks@gmail.com?subject=EsportsTalks%20General%20Inquiry"
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-white transition hover:border-white/30 hover:bg-white/10"
              >
                General &amp; Press Inquiries
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/30 p-2 shadow-xl">
            <SponsorshipStageIllustration />
          </div>
        </div>
      </header>

      {/* SPONSOR ENGAGEMENT FORMATS */}
      <section aria-label="Sponsor engagement opportunities" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Sponsor Engagement
            </p>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-white">
              How Brands Engage on EsportsTalks
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Custom Packages Available
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SPONSOR_PLACEMENTS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-lg sm:p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C4B5FD]/30 bg-[#15151A] text-[#C4A8FF]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full border border-white/[0.08] bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                    {item.tag}
                  </span>
                </div>
                <h3 className="mt-3.5 font-heading text-lg font-extrabold text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-white/70">
                  {item.body}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* OTHER CONTACT DESKS */}
      <section aria-label="Direct contact channels" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div
          id="business-inquiries"
          className="scroll-mt-24 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white"
        >
          <Award className="h-5 w-5 text-amber-300" aria-hidden="true" />
          <h3 className="mt-3 font-heading text-base font-extrabold text-white">
            Sponsorships &amp; Ads
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-white/65">
            For tournament sponsorships, brand integrations, and campaign decks.
          </p>
          <a
            href="mailto:esportstalkks@gmail.com?subject=Sponsorship%20%26%20Partnership%20Inquiry"
            className="mt-3 inline-block font-mono text-xs font-bold text-[#C4A8FF] hover:underline"
          >
            esportstalkks@gmail.com
          </a>
        </div>

        <div
          id="media-inquiries"
          className="scroll-mt-24 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white"
        >
          <Newspaper className="h-5 w-5 text-[#C4A8FF]" aria-hidden="true" />
          <h3 className="mt-3 font-heading text-base font-extrabold text-white">
            Editorial &amp; Press Releases
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-white/65">
            Send tournament announcements, roster press releases, and media kits.
          </p>
          <a
            href="mailto:esportstalkks@gmail.com?subject=Editorial%20%26%20Press%20Release"
            className="mt-3 inline-block font-mono text-xs font-bold text-[#C4A8FF] hover:underline"
          >
            esportstalkks@gmail.com
          </a>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white">
          <Users className="h-5 w-5 text-emerald-300" aria-hidden="true" />
          <h3 className="mt-3 font-heading text-base font-extrabold text-white">
            Data Corrections &amp; Contributors
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-white/65">
            Report missing players, org updates, or apply to join our contributor team.
          </p>
          <div className="mt-3 flex flex-wrap gap-3 font-mono text-xs font-bold">
            <Link href="/submit" className="text-emerald-300 hover:underline">
              Submit Data →
            </Link>
            <Link href="/contribute" className="text-[#C4A8FF] hover:underline">
              Apply →
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
