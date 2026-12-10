import type { Metadata } from 'next'
import Link from 'next/link'
import { Award, CheckCircle2, FileCheck2, Layers, Megaphone, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react'
import { getPublicShellData } from '@esportstalks/backend'
import { ContributorPitchForm } from '@/components/contributor-pitch-form'
import { HeroEsportsNetworkIllustration } from '@/components/contribute-illustrations'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Become an EsportsTalks Contributor · Editorial & Wiki Team',
  description:
    'Become an EsportsTalks contributor and help build an esports wiki, live stats desk, and Rostermania hub built to surpass Liquipedia.',
}

export default async function ContributePage() {
  const shell = await getPublicShellData()
  const isRevampOnly = process.env.REVAMP_ONLY_MODE === 'true'

  return (
    <div
      className={
        isRevampOnly
          ? 'min-h-screen bg-[#06030D] px-3 py-4 sm:px-5 sm:py-5 lg:px-7 xl:px-10'
          : ''
      }
    >
      <div className="mx-auto w-full max-w-[1780px] space-y-6 sm:space-y-7">
        {isRevampOnly && (
          <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-500/20 bg-[#0F0720]/80 px-4 py-3 backdrop-blur-xl">
            <Link href="/" className="flex items-center gap-3">
              <img
                src="/esportstalks-mark.jpg"
                alt="EsportsTalks"
                className="h-9 w-9 rounded-xl border border-purple-400/40 object-cover"
              />
              <div>
                <span className="font-display text-base font-extrabold tracking-tight text-white">
                  ESPORTS<span className="text-purple-400">TALKS</span>
                </span>
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-purple-300/75">
                  Editorial &amp; Wiki Desk
                </p>
              </div>
            </Link>

            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-xl border border-purple-500/30 bg-[#150B2B] px-3.5 text-xs font-bold text-purple-200 transition hover:border-purple-400 hover:text-white"
            >
              ← Back
            </Link>
          </header>
        )}

        {/* Full-Width 2-Col Hero with Custom Illustration */}
        <section
          className="relative overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0E071D] p-5 sm:rounded-3xl sm:p-8 lg:p-10"
          style={{
            backgroundImage:
              'repeating-linear-gradient(-45deg, rgba(168,85,247,0.035) 0px, rgba(168,85,247,0.035) 1px, transparent 1px, transparent 10px)',
          }}
        >
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-purple-400">
                EsportsTalks · Community Contributor Program
              </p>

              <h1 className="font-display text-3xl font-black uppercase leading-[1.03] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Become an{' '}
                <span className="text-purple-400">EsportsTalks Contributor</span>
              </h1>

              <p className="max-w-3xl text-base leading-relaxed text-purple-100/85 sm:text-xl">
                Be part of building India &amp; Global esports&apos; deepest live wiki, real-time tournament stats engine, and verified Rostermania tracker — engineered to go beyond Liquipedia. Pick the games, orgs, or match desks you want to help lead.
              </p>

              {/* Supported Games Showcase Pills */}
              {shell.games.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
                    Titles Covered ({shell.games.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {shell.games.slice(0, 16).map((g) => (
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
                    {shell.games.length > 16 && (
                      <span className="rounded-lg border border-purple-500/20 bg-[#130826] px-2.5 py-1 text-[11px] font-semibold text-purple-300">
                        +{shell.games.length - 16} more below
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
              <HeroEsportsNetworkIllustration />
            </div>
          </div>

          {/* 3-Step Visual Workflow Strip */}
          <div className="mt-6 grid grid-cols-1 gap-3 border-t border-purple-500/20 pt-5 sm:mt-8 sm:grid-cols-3 sm:pt-6">
            <div className="rounded-2xl border border-purple-500/20 bg-[#130826] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-purple-400" />
                <span>1. Choose Your Scope</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-purple-200/75">
                Pick the exact sections (Orgs, Players, Tournaments, Rostermania, News) and games you track closely.
              </p>
            </div>
            <div className="rounded-2xl border border-purple-500/20 bg-[#130826] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
                <ShieldCheck className="h-4 w-4 shrink-0 text-purple-400" />
                <span>2. Team Review</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-purple-200/75">
                Our leads review your application, source links, and assign your matching CMS role and game scope.
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-500/25 bg-[#0B1C16] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <MessageCircle className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>3. WhatsApp Login</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/75">
                Approved applicants receive their CMS User ID and Password directly on WhatsApp.
              </p>
            </div>
          </div>
        </section>

        {/* Why Contribute: 3 Core Pillars Built to Surpass Liquipedia */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-purple-400">
                Built for Speed, Credit &amp; Proof
              </p>
              <h2 className="mt-1 font-display text-xl font-black uppercase tracking-tight text-white sm:text-2xl">
                What Every EsportsTalks Contributor Gets
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-[#130826] px-3 py-1 text-[11px] font-semibold text-purple-200">
              <Sparkles className="h-3.5 w-3.5 text-purple-400" />
              <span>Engineered to outperform legacy wikis</span>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-purple-500/25 bg-[#0D061B] p-5 sm:p-6">
              <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-600/20 text-purple-300">
                  <Award className="h-4 w-4" />
                </span>
                <span>Public Portfolio &amp; Wiki Credit</span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-purple-100/80 sm:text-sm">
                Every player, org, and tournament you verify displays your{' '}
                <strong className="text-white">Maintained By</strong> credit, backed by an auto-updated public portfolio of your verified edits and match scorecards to show esports teams and tournament organizers.
              </p>
            </div>

            <div className="rounded-2xl border border-purple-500/25 bg-[#0D061B] p-5 sm:p-6">
              <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-fuchsia-600/20 text-fuchsia-300">
                  <Megaphone className="h-4 w-4" />
                </span>
                <span>Social Shoutouts &amp; Scoop Credit</span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-purple-100/80 sm:text-sm">
                Break verified Rostermania moves or live tournament standings first and earn{' '}
                <strong className="text-white">Desk Credit (@YourHandle)</strong> across EsportsTalks&apos; official X, Instagram, and Discord announcements to grow your own scene reputation.
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-500/25 bg-[#081913] p-5 sm:p-6">
              <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                  <Layers className="h-4 w-4" />
                </span>
                <span>Zero-Code CMS (No Wiki Syntax)</span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-emerald-100/80 sm:text-sm">
                Forget wrestling with Liquipedia <code className="rounded bg-black/40 px-1 py-0.5 font-mono text-[11px] text-emerald-200">{'{{Templates}}'}</code>. Update 16-team BR lobbies in one Mass Desk screen, bulk-import Google Sheets CSVs, and upload logos straight to R2.
              </p>
            </div>
          </div>
        </section>

        {/* Full-Width Application Form + Desktop Summary Sidebar */}
        <ContributorPitchForm games={shell.games} />

        {/* Proof Standard Footer Bar */}
        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-start gap-3">
            <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <h2 className="font-display text-sm font-bold text-white">
                Proof-First Standard
              </h2>
              <p className="mt-0.5 max-w-3xl text-xs text-purple-200/75">
                Career finishes, roster moves, and tournament results always require an official post, broadcast stream, or Liquipedia proof URL. Consistent contributors graduate from Review Queue to direct editor access.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
