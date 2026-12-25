import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { GlossaryClient } from '@/components/glossary/GlossaryClient'

export const metadata: Metadata = {
  title: 'Glossary',
  description: 'Plain-language definitions for esports terms like WWCD, IGL, Gyro, and Rostermania.',
}

export default function GlossaryPage() {
  return (
    <div className="relative z-0 mx-auto max-w-[840px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Modern Purple Esports Broadcast Backdrop.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Glossary' }]} />
      </div>

      <header className="mb-6 rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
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
