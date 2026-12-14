import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cachedContributorByHandle } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { WikiLayout } from '@/components/wiki/WikiLayout'
import { InShort } from '@/components/wiki/InShort'
import { Media } from '@/components/ui/Media'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateShort } from '@/lib/format'

export const revalidate = 60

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

  const toc = [{ id: 'portfolio', label: 'Portfolio' }]

  const infobox = (
    <div className="et-card overflow-hidden">
      <div className="border-b border-[#E4DCF4] bg-[#F6F3FC] px-5 py-3">
        <h2 className="text-sm font-bold text-[#2A1556]">Quick facts</h2>
      </div>
      <div className="p-5">
        <Media
          src={null}
          alt={contributor.displayName}
          fallbackText={contributor.displayName}
          className="mx-auto h-28 w-28 border border-[#E4DCF4]"
          rounded="full"
        />
        <dl className="mt-5 divide-y divide-[#E4DCF4] text-sm">
          <div className="flex justify-between gap-3 py-2.5">
            <dt className="text-[#5F5875]">Role</dt>
            <dd className="font-semibold text-[#2A1556]">
              {contributor.roleLabel}
            </dd>
          </div>
          <div className="flex justify-between gap-3 py-2.5">
            <dt className="text-[#5F5875]">Credits</dt>
            <dd className="font-bold tabular-nums text-[#5B2FA3]">
              {contributor.totalEdits}
            </dd>
          </div>
          <div className="flex justify-between gap-3 py-2.5">
            <dt className="text-[#5F5875]">Last active</dt>
            <dd className="font-medium text-[#1E1633]">
              {formatDateShort(contributor.lastActiveAt) ?? '—'}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[
          { label: 'Contributors', href: '/contributors' },
          { label: `@${contributor.handle}` },
        ]}
      />

      <header className="mb-6">
        <h1 className="text-3xl font-extrabold text-[#2A1556] sm:text-4xl">
          @{contributor.handle}
        </h1>
        <p className="mt-1 text-sm text-[#5F5875]">
          {contributor.displayName} · {contributor.roleLabel}
        </p>
      </header>

      <WikiLayout
        toc={toc}
        infobox={infobox}
        inShort={
          <InShort
            clauses={[
              `@${contributor.handle} has ${contributor.totalEdits} credits across ${pagesCount} pages.`,
            ]}
          />
        }
      >
        <section id="portfolio" className="scroll-mt-24 space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">Portfolio</h2>
          {contributor.recentActivity.length === 0 ? (
            <EmptyState
              title="No recent edits recorded"
              description="Contributions will appear here as pages are updated."
              actionLabel="All contributors"
              actionHref="/contributors"
            />
          ) : (
            <div className="et-card overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
                  <tr>
                    <th className="px-4 py-3">Page</th>
                    <th className="px-4 py-3">Entity type</th>
                    <th className="px-4 py-3 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DCF4]">
                  {contributor.recentActivity.map((act) => (
                    <tr key={act.id} className="hover:bg-[#F6F3FC]/60">
                      <td className="px-4 py-3 font-semibold text-[#2A1556]">
                        {act.href ? (
                          <Link
                            href={act.href}
                            className="text-[#5B2FA3] hover:underline"
                          >
                            {act.label}
                          </Link>
                        ) : (
                          act.label
                        )}
                      </td>
                      <td className="px-4 py-3 capitalize text-[#5F5875]">
                        {act.entityType.replace(/_/g, ' ')}
                      </td>
                      <td className="px-4 py-3 text-right text-[#5F5875]">
                        {formatDateShort(act.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </WikiLayout>
    </div>
  )
}
