'use client'

import { useMemo, useState } from 'react'
import { z } from 'zod'
import type { GameData } from '@esportstalks/backend'
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Loader2,
  MessageCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react'

const COUNTRIES = [
  'India',
  'Indonesia',
  'Philippines',
  'UAE',
  'Singapore',
  'Malaysia',
  'United Kingdom',
  'United States',
  'Other',
]

const DATA_AREAS = [
  { id: 'Organizations & Rosters', label: 'Orgs & Rosters' },
  { id: 'Player Profiles & Career Stats', label: 'Players & Stats' },
  { id: 'Tournaments & Live Scoring', label: 'Tournaments & Scores' },
  { id: 'Rostermania Transfers', label: 'Transfers' },
  { id: 'Content Creators & Talent', label: 'Creators & Talent' },
  { id: 'Esports News & Breakdowns', label: 'News & Articles' },
  { id: 'Logos & Visual Assets', label: 'Logos & Media' },
] as const

const PINNED_GAME_SLUGS = ['bgmi', 'valorant', 'pubgm', 'pubg', 'cs2', 'mlbb', 'free-fire', 'dota2', 'lol', 'codm']

const EDITORIAL_ROLES = [
  {
    value: 'contributor' as const,
    title: 'Contributor',
    badge: 'Recommended',
    description: 'Edits enter our quick review queue for fast approval.',
  },
  {
    value: 'tournament_scorer' as const,
    title: 'Tournament Scorer',
    badge: 'Matchday',
    description: 'Update live scores, brackets, and match standings.',
  },
  {
    value: 'rostermania_editor' as const,
    title: 'Rostermania Editor',
    badge: 'Transfers',
    description: 'Verify signings, releases, and roster histories.',
  },
  {
    value: 'game_editor' as const,
    title: 'Game Data Editor',
    badge: 'All Entities',
    description: 'Manage orgs, teams, players, and codex for your games.',
  },
  {
    value: 'writer' as const,
    title: 'Newsroom Writer',
    badge: 'Editorial',
    description: 'Write recaps, patch breakdowns, and transfer stories.',
  },
  {
    value: 'media_curator' as const,
    title: 'Media Curator',
    badge: 'Assets',
    description: 'Upload clean logos, player portraits, and banners.',
  },
] as const

const EXPERIENCE_LEVELS = [
  { value: 'beginner' as const, label: 'New to Editing' },
  { value: 'community' as const, label: 'Scene Follower / Mod' },
  { value: 'experienced_liquipedia' as const, label: 'Liquipedia / Wiki Editor' },
  { value: 'tournament_admin' as const, label: 'Tournament / Stats Admin' },
] as const

const WEEKLY_HOURS_OPTIONS = [
  '2–5 hrs / week',
  '5–10 hrs / week',
  '10–20 hrs / week',
  '20+ hrs / week',
]

const ApplicationSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name or handle.'),
  email: z.string().trim().email('Enter a valid email address.'),
  discordHandle: z.string().trim().min(6, 'Enter your WhatsApp number with country code.'),
  country: z.string().trim().min(2),
  socialOrPortfolioUrl: z
    .string()
    .trim()
    .refine((val) => !val || /^https?:\/\/.+/i.test(val), 'URL must start with https:// or http://'),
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
  experienceLevel: z.enum(['beginner', 'community', 'experienced_liquipedia', 'tournament_admin']),
  weeklyHours: z.string().trim(),
  pitchSummary: z.string().trim().min(20, 'Write at least 20 characters about how you want to help.'),
  sampleProofLinks: z.array(z.string()),
})

type FieldErrors = Partial<Record<keyof z.infer<typeof ApplicationSchema>, string>>

const INPUT_CLASS =
  'mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#120926] px-3.5 text-sm text-white placeholder:text-white/35 transition focus:border-[#8E5CF6] focus:ring-2 focus:ring-[#8E5CF6]/20 focus:outline-none'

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
  const [gameQuery, setGameQuery] = useState('')
  const [showAllGamesMenu, setShowAllGamesMenu] = useState(false)
  const [targetOrgsNote, setTargetOrgsNote] = useState('')

  const [requestedRole, setRequestedRole] =
    useState<(typeof EDITORIAL_ROLES)[number]['value']>('contributor')
  const [experienceLevel, setExperienceLevel] =
    useState<(typeof EXPERIENCE_LEVELS)[number]['value']>('community')
  const [weeklyHours, setWeeklyHours] = useState('5–10 hrs / week')
  const [pitchSummary, setPitchSummary] = useState('')
  const [sampleProofRaw, setSampleProofRaw] = useState('')

  const [honeypot, setHoneypot] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const displayedGames = useMemo(() => {
    const q = gameQuery.trim().toLowerCase()
    if (q) {
      return games
        .filter(
          (g) =>
            g.name.toLowerCase().includes(q) ||
            (g.shortName ?? '').toLowerCase().includes(q) ||
            g.slug.toLowerCase().includes(q)
        )
        .slice(0, 18)
    }
    const bySlug = new Map(games.map((g) => [g.slug, g]))
    const list: GameData[] = []
    const seen = new Set<string>()
    for (const s of PINNED_GAME_SLUGS) {
      const g = bySlug.get(s)
      if (g && !seen.has(g.id)) {
        seen.add(g.id)
        list.push(g)
      }
    }
    for (const g of games) {
      if (targetGameIds.includes(g.id) && !seen.has(g.id)) {
        seen.add(g.id)
        list.push(g)
      }
    }
    return list
  }, [games, gameQuery, targetGameIds])

  const sortedAllGames = useMemo(
    () => [...games].sort((a, b) => a.name.localeCompare(b.name)),
    [games]
  )

  const dropdownGames = useMemo(() => {
    const q = gameQuery.trim().toLowerCase()
    if (!q) return sortedAllGames
    return sortedAllGames.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.shortName ?? '').toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q)
    )
  }, [sortedAllGames, gameQuery])

  const selectedGames = useMemo(
    () => games.filter((g) => targetGameIds.includes(g.id)),
    [games, targetGameIds]
  )

  const selectedRoleMeta =
    EDITORIAL_ROLES.find((r) => r.value === requestedRole) ?? EDITORIAL_ROLES[0]

  const checks = [
    { label: 'Name / handle', ok: fullName.trim().length >= 2 },
    { label: 'Valid email', ok: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) },
    { label: 'WhatsApp number', ok: whatsappNumber.trim().length >= 6 },
    { label: 'At least 1 focus area', ok: contributionFocus.length > 0 },
    { label: 'Game(s) selected', ok: allGamesRequested || targetGameIds.length > 0 },
    { label: 'Short intro (20+ chars)', ok: pitchSummary.trim().length >= 20 },
  ]
  const completionPct = Math.round(
    (checks.filter((c) => c.ok).length / checks.length) * 100
  )

  function toggleArea(areaId: string) {
    setContributionFocus((prev) =>
      prev.includes(areaId) ? prev.filter((id) => id !== areaId) : [...prev, areaId]
    )
  }

  function toggleGame(gameId: string) {
    setAllGamesRequested(false)
    setTargetGameIds((prev) =>
      prev.includes(gameId) ? prev.filter((id) => id !== gameId) : [...prev, gameId]
    )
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

    if (!allGamesRequested && targetGameIds.length === 0) {
      setErrors({ targetGameIds: 'Select at least one game or toggle All Games.' })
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
        throw new Error(data.error || 'Could not submit application. Please try again.')
      }
      setSubmitted(true)
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <section className="rounded-3xl border border-emerald-400/35 bg-[#0B0814]/88 p-8 text-center text-white shadow-2xl backdrop-blur-xl sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/20 text-emerald-300">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h2 className="mt-5 font-heading text-2xl font-extrabold text-white sm:text-3xl">
          Application Received!
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-white/70">
          Thanks <strong className="text-white">{fullName}</strong>! Our leads review applications daily and will send your CMS credentials straight to your WhatsApp (<span className="text-emerald-300">{whatsappNumber}</span>) or email.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href="/"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#5B2FA3] px-5 text-sm font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Back to EsportsTalks
          </a>
          <a
            href="/contributors"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 text-sm font-semibold text-white/85 hover:bg-white/10"
          >
            View Contributors
          </a>
        </div>
      </section>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_350px] lg:items-start"
    >
      {/* Hidden anti-spam honeypot */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      {/* Left: Clean 3-Section Form */}
      <div className="space-y-5">
        {/* Section 1: About You */}
        <section className="rounded-3xl border border-white/15 bg-[#0B0814]/82 p-5 text-white backdrop-blur-xl sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-3.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5B2FA3] font-mono text-xs font-extrabold text-white">
              1
            </span>
            <div>
              <h2 className="font-heading text-base font-extrabold text-white sm:text-lg">
                About You
              </h2>
              <p className="text-xs text-white/55">Where should we send your contributor access?</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-white/85">
                Name or Handle <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aryan / @aryan_bgmi"
                className={INPUT_CLASS}
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-rose-400">{errors.fullName}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-white/85">
                Email Address <span className="text-rose-400">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={INPUT_CLASS}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-400">{errors.email}</p>
              )}
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-white/85">
                <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                WhatsApp Number <span className="text-rose-400">*</span>
              </label>
              <input
                type="tel"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+91 98765 43210"
                className={INPUT_CLASS}
              />
              {errors.discordHandle && (
                <p className="mt-1 text-xs text-rose-400">{errors.discordHandle}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-white/85">Country</label>
              <select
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

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-white/85">
                Main Social / Portfolio Link{' '}
                <span className="font-normal text-white/45">(optional)</span>
              </label>
              <input
                type="url"
                value={socialOrPortfolioUrl}
                onChange={(e) => setSocialOrPortfolioUrl(e.target.value)}
                placeholder="https://x.com/yourhandle or https://instagram.com/..."
                className={INPUT_CLASS}
              />
              {errors.socialOrPortfolioUrl && (
                <p className="mt-1 text-xs text-rose-400">{errors.socialOrPortfolioUrl}</p>
              )}
            </div>
          </div>
        </section>

        {/* Section 2: Games & What You Track */}
        <section className="rounded-3xl border border-white/15 bg-[#0B0814]/82 p-5 text-white backdrop-blur-xl sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-3.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5B2FA3] font-mono text-xs font-extrabold text-white">
              2
            </span>
            <div>
              <h2 className="font-heading text-base font-extrabold text-white sm:text-lg">
                Games &amp; Focus Areas
              </h2>
              <p className="text-xs text-white/55">Pick the titles and sections you know best.</p>
            </div>
          </div>

          {/* Searchable Compact Game Picker */}
          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-white/85">
                Which games do you follow? <span className="text-rose-400">*</span>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAllGamesMenu((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase transition ${
                    showAllGamesMenu
                      ? 'border-[#8E5CF6] bg-[#5B2FA3]/40 text-white'
                      : 'border-white/15 bg-white/[0.04] text-white/75 hover:border-white/30 hover:text-white'
                  }`}
                >
                  <span>
                    {showAllGamesMenu ? 'Hide All Games' : `See All Games (${games.length})`}
                  </span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform ${showAllGamesMenu ? 'rotate-180' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAllGamesRequested((v) => !v)
                    setTargetGameIds([])
                  }}
                  className={`rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase transition ${
                    allGamesRequested
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/15 bg-white/[0.04] text-white/70 hover:text-white'
                  }`}
                >
                  {allGamesRequested ? '✓ All Games Selected' : 'Apply for All Games'}
                </button>
              </div>
            </div>

            <div className="relative mt-2">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                type="search"
                value={gameQuery}
                onChange={(e) => setGameQuery(e.target.value)}
                onFocus={() => setShowAllGamesMenu(true)}
                placeholder="Search any game (BGMI, Valorant, CS2, Delta Force, MLBB, Free Fire…)"
                className="h-10 w-full rounded-xl border border-white/15 bg-[#120926] pr-9 pl-10 text-xs text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
              />
              {gameQuery && (
                <button
                  type="button"
                  onClick={() => setGameQuery('')}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-white/45 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Full Expandable All-Games Dropdown Menu */}
            {showAllGamesMenu && (
              <div className="mt-2 overflow-hidden rounded-2xl border border-[#8E5CF6]/40 bg-[#120926] shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 px-3 py-2 text-[11px] text-white/65">
                  <span>
                    Showing <strong className="text-white">{dropdownGames.length}</strong> of{' '}
                    {games.length} games
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAllGamesMenu(false)}
                    className="rounded px-1.5 py-0.5 font-semibold text-[#C4A8FF] hover:bg-white/10 hover:text-white"
                  >
                    Done
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto p-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAllGamesRequested((v) => !v)
                      setTargetGameIds([])
                    }}
                    className={`mb-1.5 flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                      allGamesRequested
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/[0.04] text-white hover:border-[#8E5CF6]/60'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                      All Games (Apply for full catalog access)
                    </span>
                    {allGamesRequested && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 md:grid-cols-3">
                    {dropdownGames.map((g) => {
                      const active = !allGamesRequested && targetGameIds.includes(g.id)
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => toggleGame(g.id)}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
                            active
                              ? 'border-[#8E5CF6] bg-[#5B2FA3]/55 text-white'
                              : 'border-transparent bg-white/[0.03] text-white/80 hover:border-white/20 hover:bg-white/[0.07] hover:text-white'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            {g.logoUrl && (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={g.logoUrl}
                                alt=""
                                className="h-4 w-4 shrink-0 rounded-xs object-contain"
                              />
                            )}
                            <span className="truncate">{g.name}</span>
                          </span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#C4A8FF]" />}
                        </button>
                      )
                    })}
                  </div>
                  {dropdownGames.length === 0 && (
                    <p className="py-6 text-center text-xs text-white/50">
                      No games match &ldquo;{gameQuery}&rdquo;.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="mt-2.5 flex flex-wrap gap-2">
              {displayedGames.map((g) => {
                const active = targetGameIds.includes(g.id)
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleGame(g.id)}
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow'
                        : 'border-white/12 bg-white/[0.04] text-white/80 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {g.logoUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={g.logoUrl} alt="" className="h-4 w-4 rounded-xs object-contain" />
                    )}
                    <span>{g.shortName || g.name}</span>
                    {active && <Check className="h-3.5 w-3.5" />}
                  </button>
                )
              })}
            </div>
            {errors.targetGameIds && (
              <p className="mt-1.5 text-xs text-rose-400">{errors.targetGameIds}</p>
            )}
          </div>

          {/* Focus Area Pills */}
          <div className="mt-5">
            <label className="text-xs font-semibold text-white/85">
              What would you like to update? <span className="text-rose-400">*</span>
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {DATA_AREAS.map((area) => {
                const active = contributionFocus.includes(area.id)
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => toggleArea(area.id)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-[#8E5CF6]/80 bg-[#5B2FA3]/55 text-white'
                        : 'border-white/12 bg-white/[0.03] text-white/75 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5 text-[#C4A8FF]" />}
                    {area.label}
                  </button>
                )
              })}
            </div>
            {errors.contributionFocus && (
              <p className="mt-1.5 text-xs text-rose-400">{errors.contributionFocus}</p>
            )}
          </div>

          <div className="mt-4">
            <label className="text-xs font-semibold text-white/85">
              Specific teams, leagues, or regions{' '}
              <span className="font-normal text-white/45">(optional)</span>
            </label>
            <input
              type="text"
              value={targetOrgsNote}
              onChange={(e) => setTargetOrgsNote(e.target.value)}
              placeholder="e.g. BMPS / BGIS teams, VCL South Asia, MPL ID…"
              className={INPUT_CLASS}
            />
          </div>
        </section>

        {/* Section 3: Role & Short Intro */}
        <section className="rounded-3xl border border-white/15 bg-[#0B0814]/82 p-5 text-white backdrop-blur-xl sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-3.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5B2FA3] font-mono text-xs font-extrabold text-white">
              3
            </span>
            <div>
              <h2 className="font-heading text-base font-extrabold text-white sm:text-lg">
                Preferred Role &amp; Pitch
              </h2>
              <p className="text-xs text-white/55">Takes less than 30 seconds.</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {EDITORIAL_ROLES.map((r) => {
              const active = requestedRole === r.value
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRequestedRole(r.value)}
                  className={`flex flex-col rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-[#8E5CF6] bg-[#5B2FA3]/30 shadow-md'
                      : 'border-white/12 bg-white/[0.03] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-xs font-bold text-white">{r.title}</span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#C4A8FF] uppercase">
                      {r.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-white/60">{r.description}</p>
                </button>
              )
            })}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-white/85">Experience Level</label>
              <select
                value={experienceLevel}
                onChange={(e) =>
                  setExperienceLevel(e.target.value as (typeof EXPERIENCE_LEVELS)[number]['value'])
                }
                className={INPUT_CLASS}
              >
                {EXPERIENCE_LEVELS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-white/85">Weekly Availability</label>
              <select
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

          <div className="mt-4">
            <label className="text-xs font-semibold text-white/85">
              Quick Intro — Why do you want to contribute? <span className="text-rose-400">*</span>
            </label>
            <textarea
              rows={3}
              value={pitchSummary}
              onChange={(e) => setPitchSummary(e.target.value)}
              placeholder="Tell us which scene you follow, any past wiki/tournament work, or how you'd like to help…"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#120926] p-3.5 text-sm text-white placeholder:text-white/35 focus:border-[#8E5CF6] focus:ring-2 focus:ring-[#8E5CF6]/20 focus:outline-none"
            />
            <div className="mt-1 flex items-center justify-between text-[11px]">
              {errors.pitchSummary ? (
                <span className="text-rose-400">{errors.pitchSummary}</span>
              ) : (
                <span className="text-white/40">Min 20 characters</span>
              )}
              <span className="font-mono text-white/45">{pitchSummary.trim().length} chars</span>
            </div>
          </div>

          <div className="mt-3">
            <label className="text-xs font-semibold text-white/85">
              Sample Links{' '}
              <span className="font-normal text-white/45">(optional, one per line)</span>
            </label>
            <textarea
              rows={2}
              value={sampleProofRaw}
              onChange={(e) => setSampleProofRaw(e.target.value)}
              placeholder="https://liquipedia.net/..."
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#120926] p-3 text-xs text-white placeholder:text-white/35 focus:border-[#8E5CF6] focus:outline-none"
            />
          </div>
        </section>
      </div>

      {/* Right: Sticky Live Checklist & Submit Card */}
      <aside className="rounded-3xl border border-white/15 bg-[#0B0814]/88 p-5 text-white shadow-2xl backdrop-blur-xl lg:sticky lg:top-20">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Ready to Apply
          </span>
          <span className="font-mono text-sm font-extrabold text-white">{completionPct}%</span>
        </div>

        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#8E5CF6] to-emerald-400 transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>

        <ul className="mt-4 space-y-2 text-xs">
          {checks.map((c) => (
            <li key={c.label} className="flex items-center gap-2">
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  c.ok
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                    : 'border-white/20 text-transparent'
                }`}
              >
                <Check className="h-2.5 w-2.5" />
              </span>
              <span className={c.ok ? 'text-white/90' : 'text-white/45'}>{c.label}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 space-y-1.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-white/50">Role</span>
            <span className="font-bold text-white">{selectedRoleMeta.title}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-white/50">Games</span>
            <span className="truncate font-semibold text-[#C4A8FF]">
              {allGamesRequested
                ? 'All Games'
                : selectedGames.length > 0
                  ? selectedGames.map((g) => g.shortName || g.name).join(', ')
                  : 'None yet'}
            </span>
          </div>
        </div>

        {serverError && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6B2CD9] to-[#8E5CF6] px-4 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Submitting…
            </>
          ) : (
            <>
              Submit Application
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-white/45">
          No coding or wiki syntax required. Credentials are sent directly on WhatsApp after approval.
        </p>
      </aside>
    </form>
  )
}
