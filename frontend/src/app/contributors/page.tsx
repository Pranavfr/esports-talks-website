import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { ArrowRight, Award } from 'lucide-react'
import { cachedContributorsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'

export const revalidate = 300

export const metadata: Metadata = buildPageMetadata({
  title: 'Contributors',
  description: 'Community editors and researchers keeping EsportsTalks up to date.',
  path: '/contributors',
})

export default async function ContributorsPage() {
  const contributors = await cachedContributorsList()

  return (
    <div className="relative z-0 mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/EsportsTalks Admin Studio Dusk.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Contributors' }]} />
      </div>

      {/* HERO */}
      <header className="mb-6 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-2xl sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Community Editors
            </p>
            <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Contributors
            </h1>
            <p className="mt-1 text-sm text-white/75">
              Editors, data researchers, and writers verified on EsportsTalks.
            </p>
          </div>
          <Link
            href="/contribute"
            className="inline-flex min-h-[44px] w-fit items-center gap-1.5 rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Become a contributor
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {contributors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#111115] p-10 text-center text-white">
          <Award className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-white">
            No contributors listed yet
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Want to help build EsportsTalks?
          </p>
          <Link
            href="/contribute"
            className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Become a contributor
          </Link>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 sm:hidden">
            {contributors.map((c, idx) => (
              <Link
                key={c.id}
                href={`/contributors/${encodeURIComponent(c.handle)}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-4 text-white transition hover:border-[#C4B5FD]/30"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-6 shrink-0 font-mono text-xs font-bold tabular-nums text-white/50">
                    #{idx + 1}
                  </span>
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/[0.08] bg-[#120926]">
                    <Media
                      src={c.avatarUrl}
                      alt={c.displayName}
                      fallbackText={c.displayName}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover"
                      rounded="none"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-heading text-sm font-bold text-white">
                      @{c.handle}
                    </p>
                    <p className="truncate text-xs text-white/60">{c.roleLabel}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-lg border border-[#C4B5FD]/30 bg-[#15151A] px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-[#C4A8FF]">
                  {c.totalEdits}
                </span>
              </Link>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111115] text-white sm:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
                <tr>
                  <th className="px-5 py-3.5">#</th>
                  <th className="px-5 py-3.5">Contributor</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5 text-right">Credits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {contributors.map((c, idx) => (
                  <tr key={c.id} className="transition hover:bg-white/[0.04]">
                    <td className="px-5 py-3.5 font-mono font-bold tabular-nums text-white/55">
                      {idx + 1}
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/contributors/${encodeURIComponent(c.handle)}`}
                        className="flex items-center gap-3 font-heading font-bold text-white hover:text-[#C4A8FF]"
                      >
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/[0.08] bg-[#120926]">
                          <Media
                            src={c.avatarUrl}
                            alt={c.displayName}
                            fallbackText={c.displayName}
                            className="h-full w-full"
                            imgClassName="h-full w-full object-cover"
                            rounded="none"
                          />
                        </div>
                        <span>@{c.handle}</span>
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-white/70">{c.roleLabel}</td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold tabular-nums text-[#C4A8FF]">
                      {c.totalEdits}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
