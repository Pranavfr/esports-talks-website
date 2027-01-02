import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { GlossaryClient } from '@/components/glossary/GlossaryClient'

export const metadata: Metadata = buildPageMetadata({
  title: 'Glossary',
  description: 'Plain-language definitions for esports terms like WWCD, IGL, Gyro, and Rostermania.',
  path: '/glossary',
})

export default function GlossaryPage() {
  return (
    <div className="relative z-0 mx-auto max-w-[840px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Modern Purple Esports Broadcast Backdrop.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Glossary' }]} />
      </div>

      <header className="mb-6 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-2xl sm:p-7">
        <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
          Esports Dictionary
        </p>
        <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Glossary
        </h1>
        <p className="mt-1.5 text-sm text-white/75">
          Every competitive gaming term explained in plain English.
        </p>
      </header>

      <GlossaryClient />
    </div>
  )
}
