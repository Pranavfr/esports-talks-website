import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { Award, ChevronRight, Globe2, Megaphone, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { cachedShellData } from '@/lib/cache'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { ContributeForm } from '@/components/contribute/ContributeForm'

export const revalidate = 3600

export const metadata: Metadata = buildPageMetadata({
  title: 'Become a Contributor — EsportsTalks',
  description: 'Join EsportsTalks as a founding contributor. Get your own public profile page, direct social links, edit credits on every tournament and player page, and a zero-code CMS.',
  path: '/contribute',
})

const RANK_TIERS = [
  { lvl: 'LV.1', label: 'Newcomer', color: 'text-slate-300 border-white/[0.08] bg-white/[0.04]' },
  { lvl: 'LV.3', label: 'Verified', color: 'text-emerald-300 border-emerald-400/35 bg-emerald-500/12' },
  { lvl: 'LV.5', label: 'Elite', color: 'text-[#C4A8FF] border-[#C4B5FD]/30 bg-[#15151A]' },
  { lvl: 'LV.6', label: 'Mythic', color: 'text-amber-300 border-amber-400/40 bg-amber-500/15' },
]

export default async function ContributePage() {
  const shell = await cachedShellData()

  return (
    <div className="relative z-0 w-full space-y-5 px-3 pt-4 pb-12 sm:px-5 lg:px-6 xl:px-8">
      <PageBackdrop src="/Triumphant Purple Esports Arena.webp" />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-white/65">
          <li>
            <Link href="/" className="font-medium text-[#C4A8FF] hover:text-white">
              Home
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-white/40" aria-hidden="true" />
            <span aria-current="page" className="font-semibold text-white/90">
              Contribute
            </span>
          </li>
        </ol>
      </nav>

      {/* Editorial Hero */}
      <header className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-2xl sm:p-7">
        <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C4B5FD]/30 bg-[#15151A] px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Founding Contributor Program
            </span>
            <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.1]">
              Get Credited for Every Score, Roster &amp; Stat You Track
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
              Unlike traditional wikis where editors stay invisible, every EsportsTalks contributor gets a dedicated profile page with direct social links and automatic credits across player, tournament, and codex pages.
            </p>

            {/* Clean Rank Progression Strip */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {RANK_TIERS.map((r) => (
                <span
                  key={r.lvl}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold ${r.color}`}
                >
                  <span>{r.lvl}</span>
                  <span className="text-white/85">{r.label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* 4 Compact Benefits Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3.5">
              <Award className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              <p className="mt-2 font-heading text-xs font-bold text-white">Public Profile</p>
              <p className="mt-0.5 text-[11px] text-white/55">Custom banner, avatar &amp; bio</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3.5">
              <Megaphone className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <p className="mt-2 font-heading text-xs font-bold text-white">Direct Socials</p>
              <p className="mt-0.5 text-[11px] text-white/55">X, IG, YouTube &amp; Discord</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3.5">
              <Zap className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              <p className="mt-2 font-heading text-xs font-bold text-white">Zero-Code CMS</p>
              <p className="mt-0.5 text-[11px] text-white/55">Forms + AI MCP connectors</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3.5">
              <Globe2 className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <p className="mt-2 font-heading text-xs font-bold text-white">Live Credits</p>
              <p className="mt-0.5 text-[11px] text-white/55">Shown on every page you edit</p>
            </div>
          </div>
        </div>
      </header>

      {/* Application Form */}
      <ContributeForm games={shell.games} />

      {/* Subtle footer trust line */}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-white/50">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          Reviewed personally by EsportsTalks Leads
        </span>
        <Link href="/contributors" className="text-[#C4A8FF] hover:text-white hover:underline">
          Meet our current contributors →
        </Link>
      </div>
    </div>
  )
}
