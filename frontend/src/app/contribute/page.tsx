import type { Metadata } from 'next'
import Link from 'next/link'
import { CheckCircle2, FileCheck2, MessageCircle, ShieldCheck } from 'lucide-react'
import { getPublicShellData } from '@esportstalks/backend'
import { ContributorPitchForm } from '@/components/contributor-pitch-form'
import { HeroEsportsNetworkIllustration } from '@/components/contribute-illustrations'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Contribute & Apply for Editorial Access · EsportsTalks',
  description:
    'Pitch to join the EsportsTalks editorial and esports wiki team. Request contributor or game-scoped CMS access for organizations, players, tournaments, and news.',
}

export default async function ContributePage() {
  const shell = await getPublicShellData()
  const isRevampOnly = process.env.REVAMP_ONLY_MODE === 'true'

  return (
    <div
      className={
        isRevampOnly
          ? 'min-h-screen bg-[#06030D] px-4 py-6 sm:px-6 lg:px-8'
          : ''
      }
    >
      <div className="mx-auto max-w-5xl space-y-10">
        {isRevampOnly && (
          <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-500/20 bg-[#0F0720]/75 px-4 py-3 backdrop-blur-xl">
            <Link href="/" className="flex items-center gap-3">
              <img
                src="/esportstalks-mark.jpg"
                alt="EsportsTalks Logo"
                className="h-9 w-9 rounded-xl border border-purple-400/40 object-cover"
              />
              <div>
                <span className="font-display text-base font-extrabold tracking-tight text-white">
                  ESPORTS<span className="text-purple-400">TALKS</span>
                </span>
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-purple-300/75">
                  Revamp in Progress · Editorial Pitch
                </p>
              </div>
            </Link>

            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-xl border border-purple-500/30 bg-[#150B2B] px-3.5 text-xs font-bold text-purple-200 transition hover:border-purple-400 hover:text-white"
            >
              ← Back to Revamp Page
            </Link>
          </header>
        )}
      {/* Upgraded 2-Col Bento Hero with Custom Illustration */}
      <section
        className="relative overflow-hidden rounded-3xl border border-purple-500/30 bg-[#0E071D] p-6 sm:p-10"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(168,85,247,0.035) 0px, rgba(168,85,247,0.035) 1px, transparent 1px, transparent 10px)',
        }}
      >
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-950/60 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-purple-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Community &amp; Editorial Program</span>
            </div>

            <h1 className="font-display text-3xl font-black uppercase tracking-tight text-white sm:text-5xl">
              Pitch to Become an{' '}
              <span className="bg-gradient-to-r from-purple-300 via-violet-300 to-emerald-300 bg-clip-text text-transparent">
                EsportsTalks Editor
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-purple-100/80">
              Help build India &amp; Global Esports&apos; deepest proof-verified wiki. Tell us which games, organizations, or tournaments you want to track, and what level of CMS access fits you best.
            </p>

            {/* Supported Games Showcase Pills */}
            {shell.games.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
                  Active Games Open for Coverage ({shell.games.length} Titles)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {shell.games.slice(0, 10).map((g) => (
                    <span
                      key={g.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/25 bg-[#130826] px-2.5 py-1 text-[11px] font-semibold text-purple-100"
                    >
                      {g.logoUrl && (
                        <img
                          src={g.logoUrl}
                          alt={g.shortName}
                          className="h-3.5 w-3.5 rounded object-cover"
                        />
                      )}
                      <span>{g.shortName}</span>
                    </span>
                  ))}
                  {shell.games.length > 10 && (
                    <span className="rounded-lg border border-purple-500/20 bg-[#130826] px-2.5 py-1 text-[11px] font-semibold text-purple-300">
                      +{shell.games.length - 10} more inside form
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <HeroEsportsNetworkIllustration />
          </div>
        </div>

        {/* 3-Step Visual Workflow Strip */}
        <div className="mt-8 grid grid-cols-1 gap-3 border-t border-purple-500/20 pt-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-purple-500/20 bg-[#130826] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
              <CheckCircle2 className="h-4 w-4 text-purple-400" />
              <span>1. Pitch Your Scope</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-purple-200/75">
              Choose exact areas (Orgs, Players, Tournaments, Rostermania, News) and the games you follow closely.
            </p>
          </div>
          <div className="rounded-2xl border border-purple-500/20 bg-[#130826] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
              <ShieldCheck className="h-4 w-4 text-purple-400" />
              <span>2. Lead &amp; Proof Check</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-purple-200/75">
              Editorial leads inspect your pitch, preferred verification sources, and match your CMS role &amp; game scope.
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-500/25 bg-[#0B1C16] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <MessageCircle className="h-4 w-4 text-emerald-400" />
              <span>3. WhatsApp Credentials</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/75">
              Once approved, we send your personal CMS User ID &amp; Password straight to your WhatsApp.
            </p>
          </div>
        </div>
      </section>

      {/* Main Optimized Multi-Section Pitch Form */}
      <ContributorPitchForm games={shell.games} />

      {/* Quality & Proof Expectations Footer Note */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6">
        <div className="flex items-start gap-3">
          <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div>
            <h2 className="font-display text-sm font-bold text-white">
              Proof-First Standard (Zero Unverified Rumors)
            </h2>
            <p className="mt-0.5 max-w-2xl text-xs text-purple-200/75">
              Every career kill total, roster signing, and completed tournament placement requires an official post, broadcast VOD, or verified Liquipedia source link. High-accuracy contributors graduate smoothly from Review Queue to direct editor privileges.
            </p>
          </div>
        </div>
        {!isRevampOnly && (
          <Link
            href="/orgs"
            className="inline-flex h-10 shrink-0 items-center rounded-xl border border-purple-500/30 bg-[#150B2B] px-4 text-xs font-bold text-purple-200 transition hover:border-purple-400 hover:text-white"
          >
            Browse Existing Database →
          </Link>
        )}
      </section>
      </div>
    </div>
  )
}
