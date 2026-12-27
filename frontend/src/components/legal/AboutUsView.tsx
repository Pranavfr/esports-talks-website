import Link from 'next/link'
import {
  BookOpen,
  CheckCircle2,
  Database,
  Globe2,
  Shield,
  Sparkles,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'

const PILLARS = [
  {
    icon: Trophy,
    title: 'Tournaments & Live Brackets',
    body: 'Track BGMI, mobile, PC, and global circuits with structured matchdays, standings, and verified champions.',
    href: '/tournaments',
  },
  {
    icon: Shield,
    title: 'Verified Orgs & Player Index',
    body: 'Complete club dossiers, active lineups, founders, sponsors, player career histories, and gear setups.',
    href: '/orgs',
  },
  {
    icon: TrendingUp,
    title: 'Power Rankings & Rostermania',
    body: 'Snapshot-based team and player rankings alongside confirmed signings, loans, and transfer wire updates.',
    href: '/rankings',
  },
  {
    icon: BookOpen,
    title: 'Game Codex & Newsroom',
    body: 'Plain-language breakdowns of weapons, maps, rules, and fast editorial reporting built for esports fans.',
    href: '/codex',
  },
] as const

export function AboutUsView() {
  return (
    <div className="relative z-0 mx-auto max-w-[1140px] space-y-6 px-4 pt-8 pb-12 sm:px-6 sm:pt-12">
      <PageBackdrop src="/Moody Purple Esports Arena Background.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'About Us' }]} />
      </div>

      {/* HERO */}
      <header className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 p-6 text-white shadow-2xl backdrop-blur-xl sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
        />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
            <Globe2 className="h-3 w-3" aria-hidden="true" />
            About EsportsTalks
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            The Home for Verified Esports Intelligence
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-white/75 sm:text-base">
            EsportsTalks is built to give players, fans, analysts, and brands one clean, fast, and reliable hub for competitive esports—covering tournaments, organizations, pro rosters, power rankings, and breaking news without clutter.
          </p>
        </div>

        <div className="relative mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
              <Database className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              Structured Records
            </div>
            <p className="mt-1 text-xs leading-relaxed text-white/65">
              Every team, player, creator, and tournament is organized into connected profiles rather than scattered social posts.
            </p>
          </div>
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              Editor-Reviewed Accuracy
            </div>
            <p className="mt-1 text-xs leading-relaxed text-white/65">
              Community suggestions and roster updates pass through our CMS review queue before going live.
            </p>
          </div>
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
              <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" />
              Built for Fans &amp; Brands
            </div>
            <p className="mt-1 text-xs leading-relaxed text-white/65">
              Designed for instant mobile &amp; desktop discovery—and ready for high-impact tournament and brand sponsorships.
            </p>
          </div>
        </div>
      </header>

      {/* WHAT WE BUILD */}
      <section aria-label="What EsportsTalks covers" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {PILLARS.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.title}
              href={item.href}
              className="group rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white shadow-lg backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-[#8E5CF6] hover:bg-[#120926]/90 sm:p-6"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#8E5CF6]/40 bg-[#5B2FA3]/30 text-[#C4A8FF]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-3.5 font-heading text-lg font-extrabold text-white group-hover:text-[#C4A8FF]">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-white/70">
                {item.body}
              </p>
            </Link>
          )
        })}
      </section>

      {/* CTA */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white backdrop-blur-xl sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 className="font-heading text-base font-extrabold text-white">
            Want to partner, sponsor, or contribute?
          </h2>
          <p className="mt-0.5 text-xs text-white/65">
            Connect with our partnerships desk or join as a verified contributor.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/contact"
            className="inline-flex items-center rounded-xl bg-[#5B2FA3] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Partnerships &amp; Contact →
          </Link>
          <Link
            href="/contribute"
            className="inline-flex items-center rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-white transition hover:border-white/30 hover:bg-white/10"
          >
            Become a Contributor
          </Link>
        </div>
      </div>
    </div>
  )
}
