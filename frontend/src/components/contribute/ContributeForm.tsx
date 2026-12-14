'use client'

import { useState, useMemo } from 'react'
import { z } from 'zod'
import type { GameData } from '@esportstalks/backend'
import {
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Check,
  Plus,
  Sparkles,
  ArrowRight,
  ChevronRight,
} from 'lucide-react'
import { Media } from '@/components/ui/Media'

const COUNTRIES = [
  'India',
  'Indonesia',
  'Philippines',
  'UAE',
  'Singapore',
  'United Kingdom',
  'United States',
]

const DATA_AREAS = [
  {
    id: 'Organizations & Rosters',
    shortLabel: 'Organizations',
    badge: 'WIKI CORE',
    title: 'Organizations & Rosters',
    description: 'Org profiles, divisions & lineups',
  },
  {
    id: 'Player Profiles & Career Stats',
    shortLabel: 'Players',
    badge: 'WIKI CORE',
    title: 'Player Profiles & Career Stats',
    description: 'Bios, team history & stats',
  },
  {
    id: 'Tournaments & Live Scoring',
    shortLabel: 'Tournaments',
    badge: 'EVENTS',
    title: 'Tournaments & Live Scoring',
    description: 'Brackets, placements & live scores',
  },
  {
    id: 'Rostermania Transfers',
    shortLabel: 'Transfers',
    badge: 'LIVE FEED',
    title: 'Rostermania Transfers',
    description: 'Signings, loans & releases',
  },
  {
    id: 'Content Creators & Talent',
    shortLabel: 'Creators',
    badge: 'TALENT',
    title: 'Content Creators & Talent',
    description: 'Streamers, casters & coaches',
  },
  {
    id: 'Esports News & Breakdowns',
    shortLabel: 'News',
    badge: 'EDITORIAL',
    title: 'Esports News & Breakdowns',
    description: 'Recaps, patch notes & articles',
  },
  {
    id: 'Logos & Visual Assets',
    shortLabel: 'Assets',
    badge: 'DESIGN',
    title: 'Logos & Visual Assets',
    description: 'Logos, portraits & banners',
  },
] as const

const QUICK_ADD_ORGS = [
  'S8UL / GodLike / Revenant',
  'BMPS & BGIS Teams',
  'Valorant Challengers South Asia',
  'APAC & SEA Rosters',
  'MLBB / Free Fire Orgs',
]

const EDITORIAL_ROLES = [
  {
    value: 'contributor' as const,
    title: 'Verified Contributor (Recommended)',
    description: 'Edits go to Review Queue for fast Lead approval.',
    tags: ['Review Queue', 'Starter Role'],
    featured: true,
  },
  {
    value: 'team_coordinator' as const,
    title: 'Org & Roster Coordinator',
    description: 'Manage orgs, divisions, creators & lineups.',
    tags: ['Orgs & Lineups'],
    featured: false,
  },
  {
    value: 'tournament_scorer' as const,
    title: 'Tournament & Stats Scorer',
    description: 'Score live matches & bulk standings.',
    tags: ['Match Scorer'],
    featured: false,
  },
  {
    value: 'rostermania_editor' as const,
    title: 'Rostermania Transfer Editor',
    description: 'Verify player transfers & career tenures.',
    tags: ['Transfer Feed'],
    featured: false,
  },
  {
    value: 'game_editor' as const,
    title: 'Game Data Editor',
    description: 'Edit all entities within assigned games.',
    tags: ['Game Scoped'],
    featured: false,
  },
  {
    value: 'writer' as const,
    title: 'News Reporter / Writer',
    description: 'Write news, patch notes & recaps.',
    tags: ['Newsroom'],
    featured: false,
  },
  {
    value: 'media_curator' as const,
    title: 'Media & Assets Curator',
    description: 'Upload clean logos, photos & banners.',
    tags: ['R2 Library'],
    featured: false,
  },
]

const EXPERIENCE_LEVELS = [
  { value: 'beginner' as const, label: 'New to Wiki Editing' },
  { value: 'community' as const, label: 'Scene Follower / Mod' },
  { value: 'experienced_liquipedia' as const, label: 'Liquipedia / Wiki Editor' },
  { value: 'tournament_admin' as const, label: 'Tournament / Stats Admin' },
]

const WEEKLY_HOURS_OPTIONS = [
  '2–5 hrs / week',
  '5–10 hrs / week',
  '10–20 hrs / week',
  '20+ hrs / week',
]

const ApplicationSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name or handle.'),
  email: z.string().trim().email('Enter a valid email.'),
  discordHandle: z
    .string()
    .trim()
    .min(6, 'Enter WhatsApp number with country code.'),
  country: z.string().trim().min(2),
  socialOrPortfolioUrl: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      'URL must start with http:// or https://'
    ),
  contributionFocus: z.array(z.string()).min(1, 'Pick at least one area.'),
  targetGameIds: z.array(z.string()),
  allGamesRequested: z.boolean(),
  targetOrgsNote: z.string().trim().max(500),
  requestedRole: z.enum([
    'contributor',
    'team_coordinator',
    'game_editor',
    'tournament_scorer',
    'rostermania_editor',
    'media_curator',
    'writer',
  ]),
  experienceLevel: z.enum([
    'beginner',
    'community',
    'experienced_liquipedia',
    'tournament_admin',
  ]),
  weeklyHours: z.string().trim(),
  pitchSummary: z
    .string()
    .trim()
    .min(20, 'Minimum 20 characters required.')
    .max(3000),
  sampleProofLinks: z.array(
    z.string().trim().regex(/^https?:\/\/.+/i, 'Links must start with http:// or https://')
  ),
})

type FieldErrors = Partial<Record<keyof z.infer<typeof ApplicationSchema>, string>>

const INPUT_CLASS =
  'mt-1.5 h-11 w-full rounded-xl border border-[#E4DCF4] bg-[#FAF8FE] px-3.5 text-sm text-[#1E1633] transition placeholder:text-[#8E86A4] focus:border-[#5B2FA3] focus:bg-white focus:ring-2 focus:ring-[#5B2FA3]/15 focus:outline-none'

export function ContributeForm({ games }: { games: GameData[] }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [country, setCountry] = useState('India')
  const [socialOrPortfolioUrl, setSocialOrPortfolioUrl] = useState('')

  const [contributionFocus, setContributionFocus] = useState<string[]>([
    'Organizations & Rosters',
    'Player Profiles & Career Stats',
  ])
  const [allGamesRequested, setAllGamesRequested] = useState(false)
  const [targetGameIds, setTargetGameIds] = useState<string[]>([])
  const [targetOrgsNote, setTargetOrgsNote] = useState('')

  const [requestedRole, setRequestedRole] = useState<
    (typeof EDITORIAL_ROLES)[number]['value']
  >('contributor')

  const [experienceLevel, setExperienceLevel] = useState<
    (typeof EXPERIENCE_LEVELS)[number]['value']
  >('community')
  const [weeklyHours, setWeeklyHours] = useState('5–10 hrs / week')
  const [pitchSummary, setPitchSummary] = useState('')
  const [sampleProofRaw, setSampleProofRaw] = useState('')

  const [honeypot, setHoneypot] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const selectedRoleMeta =
    EDITORIAL_ROLES.find((r) => r.value === requestedRole) ?? EDITORIAL_ROLES[0]

  const selectedGames = useMemo(
    () => games.filter((g) => targetGameIds.includes(g.id)),
    [games, targetGameIds]
  )

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const whatsappValid = whatsappNumber.trim().length >= 6
  const gamesValid = allGamesRequested || targetGameIds.length > 0
  const pitchValid = pitchSummary.trim().length >= 20

  const readinessPercent = useMemo(() => {
    let score = 15
    if (fullName.trim().length >= 2) score += 15
    if (emailValid) score += 15
    if (whatsappValid) score += 15
    if (gamesValid) score += 15
    if (pitchValid) score += 25
    return Math.min(100, score)
  }, [fullName, emailValid, whatsappValid, gamesValid, pitchValid])

  function toggleArea(areaId: string) {
    setContributionFocus((prev) =>
      prev.includes(areaId) ? prev.filter((id) => id !== areaId) : [...prev, areaId]
    )
  }

  function toggleAllAreas() {
    if (contributionFocus.length === DATA_AREAS.length) {
      setContributionFocus([])
    } else {
      setContributionFocus(DATA_AREAS.map((a) => a.id))
    }
  }

  function toggleGame(gameId: string) {
    setAllGamesRequested(false)
    setTargetGameIds((prev) =>
      prev.includes(gameId) ? prev.filter((id) => id !== gameId) : [...prev, gameId]
    )
  }

  function toggleAllGames() {
    setAllGamesRequested((prev) => {
      const next = !prev
      if (next) setTargetGameIds([])
      return next
    })
  }

  function addQuickOrgChip(text: string) {
    setTargetOrgsNote((prev) => {
      const clean = prev.trim()
      if (!clean) return text
      if (clean.includes(text)) return clean
      return `${clean}, ${text}`
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setServerError(null)

    const sampleProofLinks = sampleProofRaw
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)

    const parsed = ApplicationSchema.safeParse({
      fullName,
      email,
      discordHandle: whatsappNumber,
      country,
      socialOrPortfolioUrl,
      contributionFocus,
      targetGameIds: allGamesRequested ? [] : targetGameIds,
      allGamesRequested,
      targetOrgsNote,
      requestedRole,
      experienceLevel,
      weeklyHours,
      pitchSummary,
      sampleProofLinks,
    })

    if (!parsed.success) {
      const nextErrors: FieldErrors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FieldErrors
        if (key && !nextErrors[key]) nextErrors[key] = issue.message
      }
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setSubmitting(true)

    try {
      const res = await fetch('/api/contribute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...parsed.data,
          socialOrPortfolioUrl: parsed.data.socialOrPortfolioUrl || null,
          targetOrgsNote: parsed.data.targetOrgsNote || null,
          weeklyHours: parsed.data.weeklyHours || null,
          website: honeypot,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setServerError(data.error || 'Submission failed. Please try again.')
        return
      }
      setSubmitted(true)
    } catch {
      setServerError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="et-card mx-auto max-w-xl p-8 text-center shadow-md">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#166534]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-extrabold text-[#2A1556]">
          Application submitted!
        </h2>
        <p className="mt-2 text-sm text-[#5F5875]">
          We&apos;ll review and reply on WhatsApp ({whatsappNumber}) for{' '}
          <strong className="text-[#2A1556]">{email}</strong>.
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      {/* Mobile/Tablet Quick Jump Rail */}
      <nav
        aria-label="Application steps"
        className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden"
      >
        {[
          { href: '#pitch-identity', label: '1. Details' },
          { href: '#pitch-scope', label: '2. Scope' },
          { href: '#pitch-access', label: '3. Role' },
          { href: '#pitch-details', label: '4. Proof' },
        ].map((step) => (
          <a
            key={step.href}
            href={step.href}
            className="inline-flex min-h-[40px] shrink-0 items-center rounded-full border border-[#E4DCF4] bg-white px-3.5 py-1.5 text-xs font-bold whitespace-nowrap text-[#2A1556] hover:border-[#5B2FA3] hover:text-[#5B2FA3]"
          >
            {step.label}
          </a>
        ))}
      </nav>

      <form onSubmit={handleSubmit} noValidate className="min-w-0 space-y-6">
        {serverError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-2xl border border-[#FCA5A5] bg-[#FEE2E2] p-4 text-sm text-[#991B1B]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="shrink-0 font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Honeypot */}
        <div aria-hidden="true" className="hidden">
          <label htmlFor="website">Website</label>
          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        {/* 1. Your Details & WhatsApp Contact */}
        <section id="pitch-identity" className="et-card scroll-mt-24 space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4DCF4] pb-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#5B2FA3] text-xs font-extrabold text-white">
                1
              </span>
              <h2 className="text-base font-extrabold text-[#2A1556] sm:text-lg">
                Details &amp; WhatsApp
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#86EFAC] bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#166534]">
              <MessageCircle className="h-3 w-3" aria-hidden="true" />
              WhatsApp Login
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="fullName" className="block text-xs font-bold uppercase tracking-wider text-[#2A1556]">
                Name / Handle *
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                placeholder="Aarav / @AaravStats"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={INPUT_CLASS}
              />
              {errors.fullName && (
                <p className="mt-1 text-xs font-medium text-[#991B1B]">{errors.fullName}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-[#2A1556]">
                Email (CMS User ID) *
              </label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT_CLASS}
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-[#991B1B]">{errors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="whatsappNumber" className="block text-xs font-bold uppercase tracking-wider text-[#2A1556]">
                WhatsApp Number *
              </label>
              <input
                id="whatsappNumber"
                name="whatsappNumber"
                type="tel"
                placeholder="+91 98765 43210"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className={INPUT_CLASS}
              />
              {errors.discordHandle && (
                <p className="mt-1 text-xs font-medium text-[#991B1B]">{errors.discordHandle}</p>
              )}
            </div>

            <div>
              <label htmlFor="country" className="block text-xs font-bold uppercase tracking-wider text-[#2A1556]">
                Country *
              </label>
              <select
                id="country"
                name="country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className={INPUT_CLASS}
              >
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="socialOrPortfolioUrl" className="block text-xs font-bold uppercase tracking-wider text-[#2A1556]">
              X / Instagram / Portfolio URL
            </label>
            <input
              id="socialOrPortfolioUrl"
              name="socialOrPortfolioUrl"
              type="url"
              placeholder="https://x.com/yourhandle"
              value={socialOrPortfolioUrl}
              onChange={(e) => setSocialOrPortfolioUrl(e.target.value)}
              className={INPUT_CLASS}
            />
            {errors.socialOrPortfolioUrl && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">{errors.socialOrPortfolioUrl}</p>
            )}
          </div>
        </section>

        {/* 2. Scope & Games */}
        <section id="pitch-scope" className="et-card scroll-mt-24 space-y-5 p-5 sm:p-6">
          <div className="flex items-center gap-3 border-b border-[#E4DCF4] pb-3.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#5B2FA3] text-xs font-extrabold text-white">
              2
            </span>
            <h2 className="text-base font-extrabold text-[#2A1556] sm:text-lg">
              Scope &amp; Games
            </h2>
          </div>

          {/* Data Areas */}
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2A1556]">
                Edit Areas *
              </span>
              <button
                type="button"
                onClick={toggleAllAreas}
                className="rounded-lg bg-[#F3EDFC] px-2.5 py-1 text-xs font-bold text-[#5B2FA3] hover:bg-[#EDE6FA]"
              >
                {contributionFocus.length === DATA_AREAS.length ? 'Clear All' : 'Select All'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {DATA_AREAS.map((area) => {
                const selected = contributionFocus.includes(area.id)
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => toggleArea(area.id)}
                    aria-pressed={selected}
                    className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-[#5B2FA3] bg-[#F7F3FE] ring-2 ring-[#5B2FA3]/15'
                        : 'border-[#E4DCF4] bg-white hover:border-[#5B2FA3]/60'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="rounded-full bg-[#EDE6FA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#5B2FA3]">
                        {area.badge}
                      </span>
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
                            : 'border-[#D1C6EA] bg-white'
                        }`}
                      >
                        {selected && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
                      </span>
                    </div>
                    <span className="mt-2 text-sm font-bold text-[#2A1556]">
                      {area.title}
                    </span>
                    <span className="mt-0.5 text-xs text-[#5F5875]">
                      {area.description}
                    </span>
                  </button>
                )
              })}
            </div>
            {errors.contributionFocus && (
              <p className="mt-1.5 text-xs font-medium text-[#991B1B]">
                {errors.contributionFocus}
              </p>
            )}
          </div>

          {/* Games Coverage */}
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2A1556]">
                Games ({allGamesRequested ? 'All' : targetGameIds.length})
              </span>
              <button
                type="button"
                onClick={toggleAllGames}
                className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                  allGamesRequested
                    ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
                    : 'border-[#E4DCF4] bg-white text-[#5B2FA3] hover:border-[#5B2FA3]'
                }`}
              >
                {allGamesRequested ? '✓ All Games' : 'Cover All Games'}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {games.map((g) => {
                const selected = allGamesRequested || targetGameIds.includes(g.id)
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleGame(g.id)}
                    aria-pressed={selected}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition ${
                      selected
                        ? 'border-[#5B2FA3] bg-[#F7F3FE] text-[#2A1556] ring-1 ring-[#5B2FA3]/25'
                        : 'border-[#E4DCF4] bg-white text-[#5F5875] hover:border-[#5B2FA3]/60'
                    }`}
                  >
                    <Media
                      src={g.logoUrl}
                      alt={g.name}
                      fallbackText={g.shortName || g.name}
                      className="h-4 w-4 shrink-0"
                      rounded="md"
                    />
                    <span>{g.shortName || g.name}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Specific Orgs */}
          <div>
            <label htmlFor="targetOrgsNote" className="block text-xs font-bold uppercase tracking-wider text-[#2A1556]">
              Orgs / Teams / Events (Optional)
            </label>
            <input
              id="targetOrgsNote"
              name="targetOrgsNote"
              type="text"
              placeholder="S8UL, GodLike, BGIS 2026..."
              value={targetOrgsNote}
              onChange={(e) => setTargetOrgsNote(e.target.value)}
              className={INPUT_CLASS}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_ADD_ORGS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => addQuickOrgChip(item)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#E4DCF4] bg-[#F6F3FC] px-2.5 py-1 text-[11px] font-semibold text-[#5B2FA3] hover:border-[#5B2FA3]"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  {item}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Access Level */}
        <section id="pitch-access" className="et-card scroll-mt-24 space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-3 border-b border-[#E4DCF4] pb-3.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#5B2FA3] text-xs font-extrabold text-white">
              3
            </span>
            <h2 className="text-base font-extrabold text-[#2A1556] sm:text-lg">
              Editorial Access Level
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {EDITORIAL_ROLES.map((role) => {
              const selected = requestedRole === role.value
              return (
                <button
                  key={role.value}
                  type="button"
                  onClick={() => setRequestedRole(role.value)}
                  aria-pressed={selected}
                  className={`flex flex-col items-start justify-between rounded-xl border p-3.5 text-left transition ${
                    role.featured ? 'sm:col-span-2' : ''
                  } ${
                    selected
                      ? 'border-[#5B2FA3] bg-[#F7F3FE] ring-2 ring-[#5B2FA3]/15'
                      : 'border-[#E4DCF4] bg-white hover:border-[#5B2FA3]/60'
                  }`}
                >
                  <div className="w-full">
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#2A1556]">
                        {role.title}
                      </span>
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
                            : 'border-[#D1C6EA] bg-white'
                        }`}
                      >
                        {selected && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5F5875]">
                      {role.description}
                    </p>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {role.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#EDE6FA] px-2 py-0.5 text-[10px] font-semibold text-[#3B1D6E]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* 4. Background & Verification Proof */}
        <section id="pitch-details" className="et-card scroll-mt-24 space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-3 border-b border-[#E4DCF4] pb-3.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#5B2FA3] text-xs font-extrabold text-white">
              4
            </span>
            <h2 className="text-base font-extrabold text-[#2A1556] sm:text-lg">
              Background &amp; Proof
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="experienceLevel" className="block text-xs font-bold uppercase tracking-wider text-[#2A1556]">
                Experience
              </label>
              <select
                id="experienceLevel"
                name="experienceLevel"
                value={experienceLevel}
                onChange={(e) =>
                  setExperienceLevel(
                    e.target.value as (typeof EXPERIENCE_LEVELS)[number]['value']
                  )
                }
                className={INPUT_CLASS}
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl.value} value={lvl.value}>
                    {lvl.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="weeklyHours" className="block text-xs font-bold uppercase tracking-wider text-[#2A1556]">
                Weekly Availability
              </label>
              <select
                id="weeklyHours"
                name="weeklyHours"
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(e.target.value)}
                className={INPUT_CLASS}
              >
                {WEEKLY_HOURS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="pitchSummary" className="block text-xs font-bold uppercase tracking-wider text-[#2A1556]">
                Why do you want to contribute? *
              </label>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                  pitchValid
                    ? 'bg-[#DCFCE7] text-[#166534]'
                    : 'bg-[#F3EDFC] text-[#5F5875]'
                }`}
              >
                {pitchSummary.trim().length} / 20+
              </span>
            </div>
            <textarea
              id="pitchSummary"
              name="pitchSummary"
              rows={3}
              value={pitchSummary}
              onChange={(e) => setPitchSummary(e.target.value)}
              placeholder="Games/circuits you follow, official sources you check (Liquipedia, X, Krafton, Riot), and past experience..."
              className="mt-1.5 w-full rounded-xl border border-[#E4DCF4] bg-[#FAF8FE] p-3.5 text-sm text-[#1E1633] transition focus:border-[#5B2FA3] focus:bg-white focus:ring-2 focus:ring-[#5B2FA3]/15 focus:outline-none"
            />
            {errors.pitchSummary && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {errors.pitchSummary}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="sampleProofRaw" className="block text-xs font-bold uppercase tracking-wider text-[#2A1556]">
              Sample URLs (Optional, one per line)
            </label>
            <textarea
              id="sampleProofRaw"
              name="sampleProofRaw"
              rows={2}
              value={sampleProofRaw}
              onChange={(e) => setSampleProofRaw(e.target.value)}
              placeholder={'https://liquipedia.net/...\nhttps://x.com/...'}
              className="mt-1.5 w-full rounded-xl border border-[#E4DCF4] bg-[#FAF8FE] p-3.5 text-sm text-[#1E1633] transition focus:border-[#5B2FA3] focus:bg-white focus:ring-2 focus:ring-[#5B2FA3]/15 focus:outline-none"
            />
            {errors.sampleProofLinks && (
              <p className="mt-1 text-xs font-medium text-[#991B1B]">
                {errors.sampleProofLinks}
              </p>
            )}
          </div>

          <div className="flex flex-col items-start justify-between gap-3 border-t border-[#E4DCF4] pt-4 sm:flex-row sm:items-center">
            <p className="text-xs text-[#5F5875]">
              Replies sent on WhatsApp after review.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#5B2FA3] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#3B1D6E] disabled:opacity-60 sm:w-auto"
            >
              <span>{submitting ? 'Submitting…' : 'Become a Contributor'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </form>

      {/* Right Sticky Summary Sidebar */}
      <aside className="space-y-4 lg:sticky lg:top-20">
        <div className="et-card overflow-hidden shadow-sm">
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#5B2FA3] to-[#3B1D6E] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-white" aria-hidden="true" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                Summary
              </h2>
            </div>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold tabular-nums text-white">
              {readinessPercent}% ready
            </span>
          </div>

          <div className="p-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EDE6FA]">
              <div
                className="h-full rounded-full bg-[#5B2FA3] transition-all duration-300"
                style={{ width: `${readinessPercent}%` }}
              />
            </div>

            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E4DCF4] bg-[#FAF8FE] px-3 py-2">
                <div className="min-w-0">
                  <dt className="text-[10px] font-bold uppercase text-[#5F5875]">
                    CMS Login
                  </dt>
                  <dd className="truncate font-semibold text-[#1E1633]">
                    {email.trim() || 'Step 1'}
                  </dd>
                </div>
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    emailValid ? 'bg-[#16A34A]' : 'bg-[#D1C6EA]'
                  }`}
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E4DCF4] bg-[#FAF8FE] px-3 py-2">
                <div className="min-w-0">
                  <dt className="text-[10px] font-bold uppercase text-[#5F5875]">
                    WhatsApp
                  </dt>
                  <dd className="truncate font-semibold text-[#1E1633]">
                    {whatsappNumber.trim() || 'Step 1'}
                  </dd>
                </div>
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    whatsappValid ? 'bg-[#16A34A]' : 'bg-[#D1C6EA]'
                  }`}
                />
              </div>

              <div className="pt-1">
                <dt className="text-[10px] font-bold uppercase text-[#5F5875]">
                  Role
                </dt>
                <dd className="font-bold text-[#2A1556]">
                  {selectedRoleMeta.title}
                </dd>
              </div>

              <div>
                <dt className="text-[10px] font-bold uppercase text-[#5F5875]">
                  Games
                </dt>
                <dd className="font-semibold text-[#1E1633]">
                  {allGamesRequested
                    ? 'All Games'
                    : selectedGames.length > 0
                      ? selectedGames.map((g) => g.shortName || g.name).join(', ')
                      : 'None'}
                </dd>
              </div>

              <div>
                <dt className="text-[10px] font-bold uppercase text-[#5F5875]">
                  Areas ({contributionFocus.length})
                </dt>
                <dd className="mt-1 flex flex-wrap gap-1">
                  {contributionFocus.length === 0 ? (
                    <span className="text-[#5F5875]">None</span>
                  ) : (
                    contributionFocus.map((id) => {
                      const meta = DATA_AREAS.find((a) => a.id === id)
                      return (
                        <span
                          key={id}
                          className="rounded-full bg-[#EDE6FA] px-2 py-0.5 text-[10px] font-semibold text-[#3B1D6E]"
                        >
                          {meta?.shortLabel ?? id}
                        </span>
                      )
                    })
                  )}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <nav aria-label="Jump to section" className="et-card p-3">
          <ul className="space-y-0.5 text-xs">
            {[
              { href: '#pitch-identity', num: '1', label: 'Details & WhatsApp' },
              { href: '#pitch-scope', num: '2', label: 'Scope & Games' },
              { href: '#pitch-access', num: '3', label: 'Access Level' },
              { href: '#pitch-details', num: '4', label: 'Background & Proof' },
            ].map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 font-semibold text-[#5F5875] transition hover:bg-[#F6F3FC] hover:text-[#5B2FA3]"
                >
                  <span className="flex items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#EDE6FA] text-[10px] font-extrabold text-[#5B2FA3]">
                      {item.num}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[#5F5875]/60" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </div>
  )
}
