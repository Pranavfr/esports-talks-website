import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { GlossaryClient } from '@/components/glossary/GlossaryClient'

export const metadata: Metadata = {
  title: 'Glossary',
  description: 'Plain-language definitions for esports terms like WWCD, IGL, Gyro, and Rostermania.',
}

export default function GlossaryPage() {
  return (
    <div className="mx-auto max-w-[780px] px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: 'Glossary' }]} />

      <header className="mb-6">
        <h1 className="text-3xl font-extrabold text-[#2A1556] sm:text-4xl">
          Glossary
        </h1>
        <p className="mt-1.5 text-sm text-[#5F5875]">
          Every esports term explained in plain English.
        </p>
      </header>

      <GlossaryClient />
    </div>
  )
}
