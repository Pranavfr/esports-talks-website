import type { Metadata } from 'next'
import { CheckCircle2, LockKeyhole, ShieldCheck } from 'lucide-react'
import { getPublicShellData } from '@esportstalks/backend'
import { ContributorPitchForm } from '@/components/contributor-pitch-form'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Contribute & Apply for Editorial Access · EsportsTalks',
  description:
    'Pitch to join the EsportsTalks editorial and esports wiki team. Request contributor or game-scoped CMS access for organizations, players, tournaments, and news.',
}

export default async function ContributePage() {
  const shell = await getPublicShellData()

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <section
        className="relative overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6 sm:p-10"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(168,85,247,0.035) 0px, rgba(168,85,247,0.035) 1px, transparent 1px, transparent 10px)',
        }}
      >
        <p className="text-[11px] font-bold uppercase tracking-widest text-purple-400">
          Community &amp; Editorial Program
        </p>
        <h1 className="mt-2 font-display text-3xl font-black uppercase tracking-tight text-white sm:text-5xl">
          Pitch to Become an Editor
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-purple-100/80">
          Help build India &amp; Global Esports&apos; most accurate, proof-verified database.
          Tell us which games, organizations, or tournaments you want to track and what
          kind of editorial access you need.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-purple-500/20 bg-[#130826] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
              <CheckCircle2 className="h-4 w-4 text-purple-400" />
              <span>1. Pitch Your Scope</span>
            </div>
            <p className="mt-1 text-xs text-purple-200/70">
              Pick exact games, orgs, and whether you want Roster, Stats, Tournament, or News access.
            </p>
          </div>
          <div className="rounded-xl border border-purple-500/20 bg-[#130826] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
              <ShieldCheck className="h-4 w-4 text-purple-400" />
              <span>2. Editorial Review</span>
            </div>
            <p className="mt-1 text-xs text-purple-200/70">
              Our leads inspect your pitch &amp; source standards and match the right CMS role.
            </p>
          </div>
          <div className="rounded-xl border border-purple-500/20 bg-[#130826] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
              <LockKeyhole className="h-4 w-4 text-purple-400" />
              <span>3. Get CMS Login</span>
            </div>
            <p className="mt-1 text-xs text-purple-200/70">
              Approved contributors receive a CMS User ID &amp; Password to start submitting updates.
            </p>
          </div>
        </div>
      </section>

      <ContributorPitchForm games={shell.games} />
    </div>
  )
}
