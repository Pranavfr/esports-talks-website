import Link from 'next/link'
import type { Metadata } from 'next'
import { Award, ExternalLink, Gamepad2, ShieldCheck, Sparkles } from 'lucide-react'
import { getPublicContributorsList } from '@esportstalks/backend'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Contributors & Editorial Crew · EsportsTalks',
  description:
    'Meet the verified esports editors, stats leads, tournament scorers, and Rostermania trackers powering EsportsTalks.',
}

export default async function ContributorsDirectoryPage() {
  const contributors = await getPublicContributorsList()

  return (
    <div className="space-y-6">
      <section
        className="relative overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6 sm:p-8"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(168,85,247,0.035) 0px, rgba(168,85,247,0.035) 1px, transparent 1px, transparent 10px)',
        }}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-purple-400">
              Verified Wiki Crew &amp; Proof-of-Work Portfolios
            </p>
            <h1 className="font-display text-4xl font-black uppercase tracking-tight text-white sm:text-5xl">
              Contributors
            </h1>
            <p className="max-w-2xl text-sm text-purple-200/80">
              Every verified player profile, org division, live tournament scorecard, and Rostermania move is tracked and attributed here.
            </p>
          </div>

          <Link
            href="/contribute"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#9333EA] px-5 text-xs font-bold text-white shadow-lg shadow-purple-950/50 transition hover:from-[#7C3AED] hover:to-[#A855F7]"
          >
            <Sparkles className="h-4 w-4" />
            <span>Become a Contributor</span>
          </Link>
        </div>
      </section>

      {contributors.length === 0 ? (
        <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-10 text-center text-sm text-purple-200/70">
          Contributor portfolios will appear here as verified edits are logged.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {contributors.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:border-purple-400/50"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/contributors/${c.handle}`}
                      className="block truncate font-display text-lg font-extrabold text-white transition hover:text-purple-300"
                    >
                      {c.displayName}
                    </Link>
                    <p className="mt-0.5 text-xs font-semibold text-purple-300/80">
                      {c.roleLabel}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {c.totalEdits} edits
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl border border-purple-500/15 bg-[#080312] p-2.5 text-center text-[11px]">
                  <div>
                    <p className="font-mono text-sm font-black text-white">
                      {c.breakdown.orgs + c.breakdown.players}
                    </p>
                    <p className="text-purple-300/70">Orgs/Players</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-black text-white">
                      {c.breakdown.tournaments}
                    </p>
                    <p className="text-purple-300/70">Tournaments</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-black text-white">
                      {c.breakdown.transfers + c.breakdown.codex}
                    </p>
                    <p className="text-purple-300/70">Moves/Codex</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Gamepad2 className="h-3.5 w-3.5 text-purple-400" />
                  {c.allGamesAccess ? (
                    <span className="rounded bg-purple-600/25 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                      All Games
                    </span>
                  ) : c.games.length > 0 ? (
                    c.games.slice(0, 4).map((g) => (
                      <span
                        key={g.id}
                        className="rounded bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-purple-200"
                      >
                        {g.shortName}
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] text-purple-300/65">
                      General Desk
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-purple-500/15 pt-3 text-xs">
                <Link
                  href={`/contributors/${c.handle}`}
                  className="inline-flex items-center gap-1.5 font-bold text-purple-300 hover:text-white"
                >
                  <Award className="h-3.5 w-3.5" />
                  <span>View Portfolio →</span>
                </Link>
                {c.socialOrPortfolioUrl && (
                  <a
                    href={c.socialOrPortfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-purple-300/80 hover:text-white"
                  >
                    <span>Social</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
