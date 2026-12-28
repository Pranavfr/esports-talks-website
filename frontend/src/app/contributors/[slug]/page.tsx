import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Award, Calendar, FileCheck2, Layers } from 'lucide-react'
import { cachedContributorByHandle } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { formatDateShort } from '@/lib/format'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const contributor = await cachedContributorByHandle(slug)
  if (!contributor) return { title: 'Contributor not found' }

  return {
    title: `@${contributor.handle} — Contributor`,
    description: `${contributor.displayName} has ${contributor.totalEdits} credits on EsportsTalks.`,
  }
}

export default async function ContributorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const contributor = await cachedContributorByHandle(slug)
  if (!contributor) notFound()

  const pagesCount = new Set(contributor.recentActivity.map((a) => a.label)).size

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Moody Purple Esports Arena Background.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: 'Contributors', href: '/contributors' },
            { label: `@${contributor.handle}` },
          ]}
        />
      </div>

      {/* HERO DOSSIER */}
      <section
        aria-label="Contributor profile"
        className="overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-8"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:text-left">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-[#8E5CF6]/60 bg-[#120926] shadow-xl sm:h-28 sm:w-28">
              <Media
                src={null}
                alt={contributor.displayName}
                fallbackText={contributor.displayName}
                className="h-full w-full"
                rounded="none"
              />
            </div>

            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
                <Award className="h-3 w-3" aria-hidden="true" />
                {contributor.roleLabel}
              </span>

              <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                @{contributor.handle}
              </h1>

              <p className="mt-1 text-sm text-white/75">
                {contributor.displayName} · Verified EsportsTalks Contributor
              </p>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:w-[390px] lg:shrink-0">
            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-3.5 text-center">
              <Award className="mx-auto h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              <p className="mt-1.5 font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                Credits
              </p>
              <p className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-white sm:text-2xl">
                {contributor.totalEdits}
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-3.5 text-center">
              <Layers className="mx-auto h-4 w-4 text-emerald-300" aria-hidden="true" />
              <p className="mt-1.5 font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                Pages
              </p>
              <p className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-white sm:text-2xl">
                {pagesCount}
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-3.5 text-center">
              <Calendar className="mx-auto h-4 w-4 text-amber-300" aria-hidden="true" />
              <p className="mt-1.5 font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                Last Active
              </p>
              <p className="mt-1 font-heading text-xs font-bold text-white sm:text-sm">
                {formatDateShort(contributor.lastActiveAt) ?? '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PORTFOLIO */}
      <section
        id="portfolio"
        className="mt-6 scroll-mt-24 rounded-3xl border border-white/15 bg-[#0B0814]/65 p-5 text-white backdrop-blur-xl sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Edit History
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold text-white sm:text-2xl">
              Contribution Portfolio
            </h2>
          </div>
          <Link
            href="/contribute"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#8E5CF6]/50 bg-[#5B2FA3]/25 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#5B2FA3]/50"
          >
            Become a Contributor
          </Link>
        </div>

        {contributor.recentActivity.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center">
            <FileCheck2 className="mx-auto h-8 w-8 text-white/35" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-white">
              No recent edits recorded
            </p>
            <p className="mt-1 text-xs text-white/60">
              Contributions will appear here as pages are updated.
            </p>
            <Link
              href="/contributors"
              className="mt-4 inline-flex items-center rounded-xl bg-[#5B2FA3] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
            >
              All contributors
            </Link>
          </div>
        ) : (
          <>
            {/* Mobile card list */}
            <div className="space-y-2.5 sm:hidden">
              {contributor.recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="rounded-2xl border border-white/12 bg-white/[0.04] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    {act.href ? (
                      <Link
                        href={act.href}
                        className="font-heading text-sm font-bold text-[#C4A8FF] hover:text-white"
                      >
                        {act.label}
                      </Link>
                    ) : (
                      <span className="font-heading text-sm font-bold text-white">
                        {act.label}
                      </span>
                    )}
                    <span className="shrink-0 font-mono text-[11px] text-white/55">
                      {formatDateShort(act.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] capitalize text-white/65">
                    {act.entityType.replace(/_/g, ' ')}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto rounded-2xl border border-white/12 bg-white/[0.03] sm:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Page</th>
                    <th className="px-5 py-3.5">Entity type</th>
                    <th className="px-5 py-3.5 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {contributor.recentActivity.map((act) => (
                    <tr
                      key={act.id}
                      className="transition hover:bg-white/[0.04]"
                    >
                      <td className="px-5 py-3.5 font-semibold text-white">
                        {act.href ? (
                          <Link
                            href={act.href}
                            className="text-[#C4A8FF] hover:text-white hover:underline"
                          >
                            {act.label}
                          </Link>
                        ) : (
                          act.label
                        )}
                      </td>
                      <td className="px-5 py-3.5 capitalize text-white/70">
                        {act.entityType.replace(/_/g, ' ')}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs text-white/60">
                        {formatDateShort(act.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
