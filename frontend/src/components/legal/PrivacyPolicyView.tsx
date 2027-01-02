import Link from 'next/link'
import {
  ArrowRight,
  Ban,
  Database,
  FileWarning,
  Lock,
  Scale,
  ServerCrash,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'

const DATA_PROTECTION_PILLARS = [
  {
    icon: Ban,
    title: 'No Public API Provided',
    body: 'EsportsTalks does not expose a public API for third-party apps, bots, or external databases. This does not prevent us from using external game APIs when their providers authorize it.',
    accent: 'text-rose-300 border-rose-400/30 bg-rose-500/10',
  },
  {
    icon: ServerCrash,
    title: 'Zero Scraping & Crawling',
    body: 'Automated scraping, bulk harvesting, headless browser extraction, or continuous high-frequency requests are strictly prohibited and actively blocked.',
    accent: 'text-amber-300 border-amber-400/30 bg-amber-500/10',
  },
  {
    icon: Database,
    title: 'No Direct Data Reuse',
    body: 'Tournament tables, player profiles, org rosters, power rankings, codex entries, and editorial articles may not be copied, mirrored, or redistributed.',
    accent: 'text-[#C4A8FF] border-[#C4B5FD]/30 bg-[#15151A]',
  },
  {
    icon: Scale,
    title: 'Enforcement & Legal Action',
    body: 'Violators face immediate IP and network blocks, formal takedown notices, and civil or legal action for unauthorized extraction or commercial misuse.',
    accent: 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10',
  },
] as const

const POLICY_SECTIONS = [
  {
    number: '01',
    title: 'Strict Data Ownership, No-API & Anti-Scraping Rules',
    paragraphs: [
      'All structured esports data, match logs, player statistics, organization profiles, power rankings, rostermania timelines, game codex entries, graphics, and editorial articles published on EsportsTalks are proprietary compiled works owned or licensed by EsportsTalks.',
      'We do NOT provide any public API. You may not use our data directly in third-party websites, mobile apps, Discord bots, AI training datasets, betting feeds, or commercial products without prior written authorization from EsportsTalks.',
      'These restrictions govern access to EsportsTalks itself. They are separate from our use of external publisher, platform, or organizer APIs, which happens only when access is authorized and the provider terms permit the intended use.',
      'Automated scraping, crawling, data mining, spidering, or sending continuous automated requests to any EsportsTalks route or endpoint is strictly prohibited. Our infrastructure enforces automated bot detection and rate limiting; circumvention attempts are logged and may result in permanent blocks and legal action.',
    ],
  },
  {
    number: '02',
    title: 'Information We Collect',
    paragraphs: [
      'When you browse EsportsTalks, we collect minimal technical request metadata (such as IP address for security rate-limiting, browser user-agent, and basic error diagnostics) to keep the platform fast and protected against abuse.',
      'If you voluntarily submit a data correction, missing profile, or contributor application, we store only the details you provide (such as your handle, contact email, and submission notes) so our editorial team can review and credit your contribution.',
    ],
  },
  {
    number: '03',
    title: 'How We Use Information',
    paragraphs: [
      'Technical logs are used strictly for site reliability, DDoS mitigation, anti-scraping enforcement, and performance monitoring.',
      'Submitted contact, sponsorship, or contributor details are used solely to respond to your inquiry, verify submitted esports records, or coordinate brand partnerships.',
    ],
  },
  {
    number: '04',
    title: 'Cookies & Local Preferences',
    paragraphs: [
      'EsportsTalks uses minimal essential browser storage to remember UI preferences and keep the site responsive. We do not sell personal browsing profiles to third-party data brokers.',
    ],
  },
  {
    number: '05',
    title: 'Data Requests, Corrections & Contact',
    paragraphs: [
      'Players, organizations, and community members can request corrections or updates to public competitive records at any time through our Suggest Data portal or by reaching out on our Contact page.',
      'For privacy inquiries, DMCA notices, or licensing/partnership requests, contact our team directly via the Contact & Partnerships page.',
    ],
  },
] as const

export function PrivacyPolicyView() {
  return (
    <div className="relative z-0 mx-auto max-w-[1600px] space-y-6 px-4 pt-8 pb-12 sm:px-6 lg:px-8">
      <PageBackdrop src="/Moody Purple Esports Arena Background.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Privacy & Data Policy' }]} />
      </div>

      {/* HERO */}
      <header className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-6 text-white shadow-2xl sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Privacy &amp; Data Protection
            </span>
            <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Privacy Policy &amp; Data Usage Rules
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/75 sm:text-base">
              How EsportsTalks protects user privacy, enforces strict anti-scraping rules, and governs access to our proprietary esports database.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.05] px-3.5 py-2 font-mono text-xs font-bold text-[#C4A8FF]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Enforced Sitewide
          </div>
        </div>
      </header>

      {/* 12-COLUMN RESPONSIVE BODY */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-8">
          {/* STRICT ANTI-SCRAPING & NO-API ALERT BANNER */}
          <section
            aria-label="Anti-scraping and data usage restrictions"
            className="rounded-2xl border border-rose-400/35 bg-gradient-to-br from-rose-500/15 via-[#0B0814]/90 to-[#0B0B10]/95 p-5 text-white shadow-xl sm:p-7"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-400/40 bg-rose-500/20 text-rose-300">
                  <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-rose-300 uppercase">
                    Mandatory Notice
                  </p>
                  <h2 className="font-heading text-lg font-extrabold text-white sm:text-xl">
                    Restricted Data Access · No Public API · No Scraping
                  </h2>
                </div>
              </div>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 px-3 py-1 font-mono text-[10px] font-bold text-rose-200 uppercase">
                <FileWarning className="h-3 w-3" aria-hidden="true" />
                Zero Tolerance
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {DATA_PROTECTION_PILLARS.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-4"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${item.accent}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h3 className="font-heading text-sm font-extrabold text-white">
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-white/75">
                      {item.body}
                    </p>
                  </div>
                )
              })}
            </div>
          </section>

          {/* NUMBERED POLICY SECTIONS IN UNIFIED DOCUMENT CARD */}
          <div className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white shadow-xl">
            {POLICY_SECTIONS.map((sec) => (
              <section
                key={sec.number}
                id={`policy-${sec.number}`}
                className="scroll-mt-24 p-5 sm:p-7"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-7 shrink-0 items-center rounded-lg border border-[#C4B5FD]/30 bg-[#16161C] px-2.5 font-mono text-xs font-extrabold text-[#C4A8FF] tabular-nums">
                    {sec.number}
                  </span>
                  <h2 className="font-heading text-lg font-extrabold tracking-tight text-white sm:text-xl">
                    {sec.title}
                  </h2>
                </div>
                <div className="mt-3.5 max-w-3xl space-y-3 pl-0 text-sm leading-relaxed text-white/80 sm:pl-10">
                  {sec.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>

        {/* STICKY SIDEBAR */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
          <nav
            aria-label="Policy sections"
            className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white"
          >
            <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
              On This Page
            </p>
            <ul className="mt-3 space-y-1.5">
              {POLICY_SECTIONS.map((sec) => (
                <li key={sec.number}>
                  <a
                    href={`#policy-${sec.number}`}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white/75 transition hover:bg-white/[0.05] hover:text-white"
                  >
                    <span className="font-mono text-[11px] font-bold text-[#C4A8FF] tabular-nums">
                      {sec.number}
                    </span>
                    <span className="truncate">{sec.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white">
            <h2 className="font-heading text-sm font-extrabold text-white">
              Questions about data usage or partnerships?
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
              Reach out to our team for official licensing, sponsorships, or privacy inquiries.
            </p>
            <Link
              href="/contact"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#5B2FA3] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
            >
              Contact EsportsTalks
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white">
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                Related Policies
              </p>
            </div>
            <ul className="mt-3 space-y-1">
              {[
                { label: 'Terms of Service', href: '/terms' },
                { label: 'Third-Party Disclaimer', href: '/third-party-disclaimer' },
                { label: 'Data Methodology', href: '/data-methodology' },
                { label: 'Data Requests', href: '/data-requests' },
              ].map((item) => (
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
    </div>
  )
}
