import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedContributorsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { EmptyState } from '@/components/ui/EmptyState'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Contributors',
  description: 'Community editors and researchers keeping EsportsTalks up to date.',
}

export default async function ContributorsPage() {
  const contributors = await cachedContributorsList()

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/EsportsTalks Admin Studio Dusk.png" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Contributors' }]} />
      </div>

      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
            Contributors
          </h1>
          <p className="mt-1.5 text-sm text-white/80">
            Editors, data researchers, and writers verified on EsportsTalks.
          </p>
        </div>
        <Link
          href="/contribute"
          className="inline-flex min-h-[44px] items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#3B1D6E]"
        >
          Become a contributor
        </Link>
      </header>

      {contributors.length === 0 ? (
        <EmptyState
          title="No contributors listed yet"
          description="Want to help build EsportsTalks?"
          actionLabel="Become a contributor"
          actionHref="/contribute"
        />
      ) : (
        <div className="et-card overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Contributor</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-right">Credits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DCF4]">
              {contributors.map((c, idx) => (
                <tr key={c.id} className="hover:bg-[#F6F3FC]/60">
                  <td className="px-4 py-3 font-bold tabular-nums text-[#5F5875]">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/contributors/${encodeURIComponent(c.handle)}`}
                      className="flex items-center gap-3 font-bold text-[#2A1556] hover:text-[#5B2FA3]"
                    >
                      <Media
                        src={null}
                        alt={c.displayName}
                        fallbackText={c.displayName}
                        className="h-9 w-9 shrink-0"
                        rounded="full"
                      />
                      <span>@{c.handle}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-[#5F5875]">{c.roleLabel}</td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-[#5B2FA3]">
                    {c.totalEdits}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
