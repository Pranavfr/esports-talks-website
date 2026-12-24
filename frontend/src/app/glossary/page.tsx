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
    <div className="relative z-0 mx-auto max-w-[780px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Modern Purple Esports Broadcast Backdrop.png" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Glossary' }]} />
      </div>

      <header className="mb-6">
        <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
          Glossary
        </h1>
        <p className="mt-1.5 text-sm text-white/80">
          Every esports term explained in plain English.
        </p>
      </header>

      <GlossaryClient />
    </div>
  )
}
