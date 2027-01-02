import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { SuggestDataButton } from '@/components/contribute/SuggestDataModal'
import { SubmissionTrackerClient } from '@/components/contribute/SubmissionTrackerClient'

export const metadata: Metadata = buildPageMetadata({
  title: 'Submit Missing Data & Track Edits',
  description: 'Help complete EsportsTalks by submitting missing players, organizations, tournaments, or roster moves with proof.',
  path: '/submit',
})

export default async function SubmitDataPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; name?: string }>
}) {
  const { code, name } = await searchParams
  const prefillName = name?.trim() || ''

  return (
    <div className="relative z-0 mx-auto max-w-[1100px] space-y-8 px-4 py-8 sm:px-6">
      <PageBackdrop src="/EsportsTalks Admin Studio Dusk.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Submit Data' }]} />
      </div>

      {/* HERO */}
      <header className="rounded-2xl border border-white/[0.08] bg-[#111115] p-6 text-white shadow-2xl sm:p-8">
        <span className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
          Open Esports Encyclopedia
        </span>
        <h1 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Submit Missing Data &amp; Track Edits
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
          Spot a missing player, org, tournament, or sensitivity setup? Anyone can submit an update with an official proof link—no admin account needed. Consistent contributors get invited to the CMS and credited on{' '}
          <Link href="/contributors" className="font-semibold text-[#C4A8FF] underline hover:text-white">
            Contributors
          </Link>
          .
        </p>
      </header>

      {/* Quick Submit Missing Entity Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white transition hover:border-[#C4B5FD]/30">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
              Pro Index
            </p>
            <h2 className="mt-1.5 font-heading text-lg font-extrabold text-white">
              Missing Player
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/65">
              Add a pro player, role, device, or sensitivity setup.
            </p>
          </div>
          <div className="mt-5">
            <SuggestDataButton
              entityType="player"
              entityName={prefillName}
              action="create"
              buttonLabel="Add Missing Player"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white transition hover:border-[#C4B5FD]/30">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
              Organizations
            </p>
            <h2 className="mt-1.5 font-heading text-lg font-extrabold text-white">
              Missing Org
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/65">
              Submit an esports club, founders, region, or socials.
            </p>
          </div>
          <div className="mt-5">
            <SuggestDataButton
              entityType="org"
              entityName={prefillName}
              action="create"
              buttonLabel="Add Missing Org"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white transition hover:border-[#C4B5FD]/30">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
              Competitions
            </p>
            <h2 className="mt-1.5 font-heading text-lg font-extrabold text-white">
              Missing Tournament
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/65">
              Report an upcoming or past tournament with prize pool &amp; format.
            </p>
          </div>
          <div className="mt-5">
            <SuggestDataButton
              entityType="tournament"
              entityName={prefillName}
              action="create"
              buttonLabel="Add Tournament"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white transition hover:border-[#C4B5FD]/30">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
              Rostermania
            </p>
            <h2 className="mt-1.5 font-heading text-lg font-extrabold text-white">
              Roster Move
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/65">
              Flag a signing, loan spell, benching, or free agency move.
            </p>
          </div>
          <div className="mt-5">
            <SuggestDataButton
              entityType="transfer"
              entityName="Roster Move"
              action="create"
              buttonLabel="Submit Roster Move"
            />
          </div>
        </div>
      </section>

      {/* Submission Status Tracker */}
      <SubmissionTrackerClient initialCode={code ?? ''} />
    </div>
  )
}
