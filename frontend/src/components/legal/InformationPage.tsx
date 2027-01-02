import Link from 'next/link'
import { ArrowRight, BookOpenCheck, Scale } from 'lucide-react'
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

const RELATED_POLICY_LINKS = [
  { label: 'Terms of Service', href: '/terms' },
  { label: 'Privacy & Data Policy', href: '/privacy' },
  { label: 'Third-Party Disclaimer', href: '/third-party-disclaimer' },
  { label: 'Data Methodology', href: '/data-methodology' },
  { label: 'Contact & Partnerships', href: '/contact' },
]

export function InformationPage({ content }: { content: InformationPageContent }) {
  return (
    <article className="relative z-0 mx-auto max-w-[1600px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageBackdrop src="/Moody Purple Esports Arena Background.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: content.title }]} />
      </div>

      <header className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-2xl sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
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
          <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#16161C] px-3.5 py-2 font-mono text-xs font-semibold text-[#C4A8FF]">
            <span>{content.sections.length} Sections</span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Main Editorial Document */}
        <div className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white shadow-xl lg:col-span-8">
          {content.sections.map((section, index) => (
            <section
              key={section.title}
              id={`section-${index + 1}`}
              className="scroll-mt-24 p-5 sm:p-7"
            >
              <div className="flex items-start gap-3">
                <span className="inline-flex h-7 shrink-0 items-center rounded-lg border border-[#C4B5FD]/30 bg-[#16161C] px-2.5 font-mono text-xs font-extrabold text-[#C4A8FF] tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h2 className="font-heading text-lg font-extrabold tracking-tight text-white sm:text-xl">
                  {section.title}
                </h2>
              </div>
              <div className="mt-3.5 max-w-3xl space-y-3 pl-0 text-sm leading-relaxed text-white/80 sm:pl-10">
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

        {/* Sticky Sidebar: Table of Contents + Related Links + Action */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
          <nav
            aria-label="On this page"
            className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white"
          >
            <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
              On This Page
            </p>
            <ul className="mt-3 space-y-1.5">
              {content.sections.map((section, index) => (
                <li key={section.title}>
                  <a
                    href={`#section-${index + 1}`}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white/75 transition hover:bg-white/[0.05] hover:text-white"
                  >
                    <span className="font-mono text-[11px] font-bold text-[#C4A8FF] tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate">{section.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {content.action && (
            <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white">
              <h2 className="font-heading text-sm font-extrabold text-white">
                Need a next step?
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
                Contact our team or review the related policy notice below.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={content.action.href}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B2FA3] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
                >
                  {content.action.label}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                {content.secondaryAction && (
                  <Link
                    href={content.secondaryAction.href}
                    className="inline-flex items-center rounded-xl border border-white/[0.1] bg-white/[0.05] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/[0.1]"
                  >
                    {content.secondaryAction.label}
                  </Link>
                )}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white">
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Policies &amp; Info
              </p>
            </div>
            <ul className="mt-3 space-y-1">
              {RELATED_POLICY_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-white/75 transition hover:bg-white/[0.05] hover:text-white"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-3 w-3 text-white/40" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </article>
  )
}
