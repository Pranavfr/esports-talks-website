import Link from 'next/link'
import { ArrowRight, BookOpenCheck } from 'lucide-react'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'

export interface InformationPageSection {
  title: string
  paragraphs: string[]
  bullets?: string[]
}

export interface InformationPageContent {
  title: string
  eyebrow: string
  description: string
  sections: InformationPageSection[]
  action?: { label: string; href: string }
  secondaryAction?: { label: string; href: string }
}

export function InformationPage({ content }: { content: InformationPageContent }) {
  return (
    <article className="relative z-0 mx-auto max-w-[1080px] space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <PageBackdrop src="/Moody Purple Esports Arena Background.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: content.title }]} />
      </div>

      <header className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-6 text-white shadow-2xl sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
        />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
            <BookOpenCheck className="h-3 w-3" aria-hidden="true" />
            {content.eyebrow}
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {content.title}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-white/75 sm:text-base">
            {content.description}
          </p>
        </div>
      </header>

      <div className="space-y-4">
        {content.sections.map((section, index) => (
          <section
            key={section.title}
            className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-lg sm:p-7"
          >
            <div className="flex items-start gap-3">
              <span className="inline-flex h-7 shrink-0 items-center rounded-lg border border-[#C4B5FD]/30 bg-[#15151A] px-2.5 font-mono text-xs font-extrabold text-[#C4A8FF]">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h2 className="font-heading text-lg font-extrabold text-white sm:text-xl">
                {section.title}
              </h2>
            </div>
            <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-white/80">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.bullets && (
                <ul className="list-disc space-y-1.5 pl-5 marker:text-[#C4A8FF]">
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>

      {content.action && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white sm:flex-row sm:items-center sm:p-6">
          <div>
            <h2 className="font-heading text-base font-extrabold text-white">
              Need a next step?
            </h2>
            <p className="mt-0.5 text-xs text-white/65">
              Contact our team or send the relevant information through the right channel.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={content.action.href}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#5B2FA3] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
            >
              {content.action.label}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            {content.secondaryAction && (
              <Link
                href={content.secondaryAction.href}
                className="inline-flex shrink-0 items-center rounded-xl border border-white/[0.1] bg-white/[0.05] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/[0.1]"
              >
                {content.secondaryAction.label}
              </Link>
            )}
          </div>
        </div>
      )}
    </article>
  )
}
