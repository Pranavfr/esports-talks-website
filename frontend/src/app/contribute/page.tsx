import type { Metadata } from 'next'
import Link from 'next/link'
import { Award, Megaphone, Zap, ChevronRight } from 'lucide-react'
import { cachedShellData } from '@/lib/cache'
import { ContributeForm } from '@/components/contribute/ContributeForm'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Contribute',
  description: 'Apply for EsportsTalks contributor access.',
}

export default async function ContributePage() {
  const shell = await cachedShellData()

  return (
    <div>
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-[#5B2FA3] to-[#3B1D6E] pt-7 pb-14 text-white sm:pt-9 sm:pb-16">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="mb-3">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs text-white/80 sm:text-sm">
              <li>
                <Link href="/" className="rounded px-1 py-0.5 font-medium hover:text-white">
                  Home
                </Link>
              </li>
              <li className="flex items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/60" aria-hidden="true" />
                <span aria-current="page" className="font-semibold text-white">
                  Contribute
                </span>
              </li>
            </ol>
          </nav>

          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              Contributor Program
            </span>
            <h1 className="mt-2.5 font-heading text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              Become a Contributor
            </h1>
            <p className="mt-1.5 text-sm text-white/85 sm:text-base">
              Keep rosters, scores, and news accurate. Credentials sent on WhatsApp.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-4 pb-12 sm:px-6">
        {/* 3 Value Cards */}
        <section
          aria-label="Contributor benefits"
          className="relative z-10 -mt-8 mb-8 grid grid-cols-1 gap-4 md:grid-cols-3"
        >
          <div className="et-card bg-white p-4 shadow-md">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EDE6FA] text-[#5B2FA3]">
                <Award className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#2A1556]">
                  Wiki Credit
                </h2>
                <p className="text-xs text-[#5F5875]">
                  Auto-updated portfolio on every page you edit.
                </p>
              </div>
            </div>
          </div>

          <div className="et-card bg-white p-4 shadow-md">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E]">
                <Megaphone className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#2A1556]">
                  Scoop Shoutouts
                </h2>
                <p className="text-xs text-[#5F5875]">
                  @YourHandle credited on X, Instagram &amp; Discord.
                </p>
              </div>
            </div>
          </div>

          <div className="et-card bg-white p-4 shadow-md">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534]">
                <Zap className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#2A1556]">
                  Zero-Code CMS
                </h2>
                <p className="text-xs text-[#5F5875]">
                  No wiki syntax — mass desk, CSV import &amp; R2 uploads.
                </p>
              </div>
            </div>
          </div>
        </section>

        <ContributeForm games={shell.games} />
      </div>
    </div>
  )
}
