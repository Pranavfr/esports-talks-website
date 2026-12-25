import type { Metadata } from 'next'
import Link from 'next/link'
import { Award, Megaphone, Zap, ChevronRight } from 'lucide-react'
import { cachedShellData } from '@/lib/cache'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { ContributeForm } from '@/components/contribute/ContributeForm'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Contribute',
  description: 'Apply for EsportsTalks contributor access.',
}

export default async function ContributePage() {
  const shell = await cachedShellData()

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/EsportsTalks Admin Studio Dusk.png" />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-white/70 sm:text-sm">
          <li>
            <Link
              href="/"
              className="rounded px-1 py-0.5 font-medium text-[#C4A8FF] hover:text-white"
            >
              Home
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/45" aria-hidden="true" />
            <span aria-current="page" className="font-semibold text-white/90">
              Contribute
            </span>
          </li>
        </ol>
      </nav>

      {/* Hero Banner */}
      <section className="rounded-3xl border border-white/15 bg-[#0B0814]/70 p-6 text-white shadow-2xl backdrop-blur-xl sm:p-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center rounded-full border border-[#8E5CF6]/45 bg-[#5B2FA3]/30 px-3 py-1 font-mono text-[11px] font-bold tracking-wider text-[#C4A8FF] uppercase">
            Contributor Program
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Become a Contributor
          </h1>
          <p className="mt-2 text-sm text-white/75 sm:text-base">
            Help build the most accurate esports database. Keep rosters, scores, and breaking news updated — credentials sent directly on WhatsApp.
          </p>
        </div>

        {/* 3 Value Cards */}
        <div
          aria-label="Contributor benefits"
          className="mt-6 grid grid-cols-1 gap-3.5 md:grid-cols-3"
        >
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4 transition hover:border-[#8E5CF6]/50">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#8E5CF6]/40 bg-[#5B2FA3]/30 text-[#C4A8FF]">
                <Award className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-heading text-sm font-bold text-white">
                  Wiki Credit
                </h2>
                <p className="mt-0.5 text-xs text-white/65">
                  Auto-updated portfolio on every page you edit.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4 transition hover:border-amber-400/40">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
                <Megaphone className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-heading text-sm font-bold text-white">
                  Scoop Shoutouts
                </h2>
                <p className="mt-0.5 text-xs text-white/65">
                  @YourHandle credited on X, Instagram &amp; Discord.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4 transition hover:border-emerald-400/40">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
                <Zap className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-heading text-sm font-bold text-white">
                  Zero-Code CMS
                </h2>
                <p className="mt-0.5 text-xs text-white/65">
                  No wiki syntax — mass desk, CSV import &amp; R2 uploads.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6">
        <ContributeForm games={shell.games} />
      </div>
    </div>
  )
}
