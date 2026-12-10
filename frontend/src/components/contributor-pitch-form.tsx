'use client'

import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import {
  SectionAccessIllustration,
  SectionIdentityIllustration,
  SectionProofIllustration,
  SectionScopeIllustration,
} from '@/components/contribute-illustrations'

interface GameOption {
  id: string
  name: string
  shortName: string
  logoUrl?: string | null
}

const CONTRIBUTION_AREAS = [
  {
    id: 'organizations',
    label: 'Organizations & Rosters',
    tag: 'Wiki Core',
    desc: 'Create/update org profiles, founders, sponsors, regional divisions & lineups',
  },
  {
    id: 'players',
    label: 'Player Profiles & Career Stats',
    tag: 'Wiki Core',
    desc: 'Player bios, past team history, tournament finishes & proof-verified stats',
  },
  {
    id: 'tournaments',
    label: 'Tournaments & Live Scoring',
    tag: 'Events',
    desc: 'Brackets, LAN/circuit tournaments, team placements & live match scorecards',
  },
  {
    id: 'rostermania',
    label: 'Rostermania Transfers',
    tag: 'Live Feed',
    desc: 'Player signings, loans, bench moves & releases backed by official announcements',
  },
  {
    id: 'creators',
    label: 'Content Creators & Talent',
    tag: 'Talent',
    desc: 'Streamers, casters, coaches & org-affiliated gaming creators',
  },
  {
    id: 'news',
    label: 'Esports News & Breakdowns',
    tag: 'Editorial',
    desc: 'Match recaps, patch analysis, interviews & editorial articles',
  },
  {
    id: 'media',
    label: 'Logos & Visual Assets',
    tag: 'Design',
    desc: 'Team logos, player portraits & tournament banners',
  },
] as const

const REQUESTED_ROLES = [
  {
    value: 'contributor',
    label: 'Verified Contributor (Recommended Start)',
    summary:
      'Submit edits across games, orgs, and players into the Review Queue for fast Lead approval.',
    badges: ['Review Queue Verified', 'Great Starting Point'],
  },
  {
    value: 'team_coordinator',
    label: 'Org & Roster Coordinator',
    summary:
      'Manage organizations, multi-game regional divisions, creators, and active team lineups.',
    badges: ['Orgs & Divisions', 'Creators & Lineups'],
  },
  {
    value: 'tournament_scorer',
    label: 'Tournament & Stats Scorer',
    summary:
      'Create tournaments, score live matches, and bulk-update standings and player kills.',
    badges: ['Match Scorer', 'Mass Placements'],
  },
  {
    value: 'rostermania_editor',
    label: 'Rostermania Transfer Editor',
    summary:
      'Verify and execute player org transfers, team tenure history, and live Rostermania updates.',
    badges: ['Transfer Feed', 'Career Tenures'],
  },
  {
    value: 'game_editor',
    label: 'Game Data Editor (Multi-Entity)',
    summary:
      'Comprehensive data editor for orgs, teams, players, creators, and stats within assigned games.',
    badges: ['Multi-Entity', 'Game Scoped'],
  },
  {
    value: 'writer',
    label: 'News Reporter / Writer',
    summary:
      'Draft esports news stories, patch breakdowns, and tournament coverage.',
    badges: ['Newsroom', 'Markdown Articles'],
  },
  {
    value: 'media_curator',
    label: 'Media & Assets Curator',
    summary:
      'Upload and organize clean team logos, player portraits, and tournament posters.',
    badges: ['R2 Media Library', 'Assets QA'],
  },
] as const

const COUNTRY_QUICK_PICKS = [
  'India',
  'Indonesia',
  'Philippines',
  'UAE',
  'Singapore',
  'United Kingdom',
  'United States',
]

const ORG_TARGET_EXAMPLES = [
  'S8UL / GodLike / Revenant',
  'BMPS & BGIS Teams',
  'Valorant Challengers South Asia',
  'APAC & SEA Rosters',
  'MLBB / Free Fire Orgs',
]

const PITCH_PROMPT_TIPS = [
  'Mention the exact games & esports circuits you follow closely',
  'List official sources you check (Liquipedia, X/Twitter, Krafton, Riot)',
  'Share any prior wiki, tournament admin, or community moderation work',
]

export function ContributorPitchForm({ games }: { games: GameOption[] }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [country, setCountry] = useState('India')
  const [socialOrPortfolioUrl, setSocialOrPortfolioUrl] = useState('')

  const [requestedRole, setRequestedRole] = useState('contributor')
  const [contributionFocus, setContributionFocus] = useState<string[]>([
    'organizations',
    'players',
  ])
  const [allGamesRequested, setAllGamesRequested] = useState(false)
  const [targetGameIds, setTargetGameIds] = useState<string[]>([])
  const [gameSearch, setGameSearch] = useState('')
  const [targetOrgsNote, setTargetOrgsNote] = useState('')

  const [experienceLevel, setExperienceLevel] = useState('community')
  const [weeklyHours, setWeeklyHours] = useState('5-10 hrs/week')
  const [pitchSummary, setPitchSummary] = useState('')
  const [sampleProofLinksText, setSampleProofLinksText] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [submittedAppId, setSubmittedAppId] = useState<string | null>(null)

  const filteredGames = useMemo(() => {
    const q = gameSearch.trim().toLowerCase()
    if (!q) return games
    return games.filter(
      (g) =>
        g.shortName.toLowerCase().includes(q) ||
        g.name.toLowerCase().includes(q)
    )
  }, [games, gameSearch])

  const readinessPercent = useMemo(() => {
    let score = 0
    if (fullName.trim().length >= 2) score += 15
    if (email.includes('@') && email.includes('.')) score += 15
    if (whatsappNumber.trim().length >= 7) score += 20
    if (contributionFocus.length > 0) score += 15
    if (allGamesRequested || targetGameIds.length > 0) score += 15
    if (pitchSummary.trim().length >= 20) score += 20
    return score
  }, [
    fullName,
    email,
    whatsappNumber,
    contributionFocus.length,
    allGamesRequested,
    targetGameIds.length,
    pitchSummary,
  ])

  function toggleFocus(id: string) {
    setContributionFocus((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  function toggleGame(id: string) {
    setAllGamesRequested(false)
    setTargetGameIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  function appendOrgExample(example: string) {
    setTargetOrgsNote((prev) => {
      const clean = prev.trim()
      if (!clean) return example
      if (clean.toLowerCase().includes(example.toLowerCase())) return prev
      return `${clean}, ${example}`
    })
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg(null)

    if (whatsappNumber.trim().length < 7) {
      setErrorMsg('Please enter a valid WhatsApp number with country code so we can reach you.')
      return
    }
    if (contributionFocus.length === 0) {
      setErrorMsg('Select at least one contribution area.')
      return
    }

    const sampleProofLinks = sampleProofLinksText
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)

    setSubmitting(true)
    try {
      const res = await fetch('/api/contribute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          discordHandle: whatsappNumber.trim(),
          socialOrPortfolioUrl: socialOrPortfolioUrl.trim() || null,
          country,
          requestedRole,
          contributionFocus,
          allGamesRequested,
          targetGameIds: allGamesRequested ? [] : targetGameIds,
          targetOrgsNote: targetOrgsNote.trim() || null,
          experienceLevel,
          weeklyHours: weeklyHours.trim() || null,
          pitchSummary,
          sampleProofLinks,
        }),
      })
      const data = (await res.json()) as { id?: string; error?: string }
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Failed to submit application.')
        return
      }
      setSubmittedAppId(data.id ?? 'submitted')
    } finally {
      setSubmitting(false)
    }
  }

  if (submittedAppId) {
    const selectedRoleLabel =
      REQUESTED_ROLES.find((r) => r.value === requestedRole)?.label ??
      requestedRole
    const selectedGameNames = allGamesRequested
      ? 'All Games'
      : games
          .filter((g) => targetGameIds.includes(g.id))
          .map((g) => g.shortName)
          .join(', ') || 'General'

    return (
      <div className="space-y-6 rounded-3xl border border-emerald-500/40 bg-[#0A1914] p-8 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" />
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-black text-white sm:text-3xl">
            Pitch Received — Thank You, {fullName}!
          </h2>
          <p className="mx-auto max-w-xl text-sm text-emerald-100/80">
            Our editorial leads will review your application, game scope, and proof plan. If approved, we will send your CMS User ID and Password directly to your{' '}
            <strong className="text-white">WhatsApp ({whatsappNumber})</strong> and email.
          </p>
        </div>

        <div className="mx-auto grid max-w-2xl grid-cols-1 gap-3 rounded-2xl border border-emerald-500/25 bg-black/30 p-4 text-left text-xs sm:grid-cols-3">
          <div>
            <p className="text-[10px] font-bold uppercase text-emerald-300/70">
              CMS User ID (Email)
            </p>
            <p className="mt-1 truncate font-mono font-bold text-white">{email}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-emerald-300/70">
              Access Requested
            </p>
            <p className="mt-1 font-semibold text-white">{selectedRoleLabel}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-emerald-300/70">
              Games Coverage
            </p>
            <p className="mt-1 font-semibold text-white">{selectedGameNames}</p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-black/35 px-4 py-2 font-mono text-xs text-emerald-300">
          <span>Application ID: {submittedAppId}</span>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      {/* Live Sticky Progress & Scope Strip */}
      <div className="sticky top-20 z-20 rounded-2xl border border-purple-500/30 bg-[#0B0419]/95 p-4 backdrop-blur-xl shadow-lg shadow-purple-950/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <a
              href="#pitch-identity"
              className="rounded-lg border border-purple-500/25 bg-[#14092B] px-2.5 py-1 font-semibold text-purple-200 hover:border-purple-400 hover:text-white"
            >
              1. WhatsApp &amp; Info
            </a>
            <a
              href="#pitch-scope"
              className="rounded-lg border border-purple-500/25 bg-[#14092B] px-2.5 py-1 font-semibold text-purple-200 hover:border-purple-400 hover:text-white"
            >
              2. Scope ({contributionFocus.length} areas)
            </a>
            <a
              href="#pitch-access"
              className="rounded-lg border border-purple-500/25 bg-[#14092B] px-2.5 py-1 font-semibold text-purple-200 hover:border-purple-400 hover:text-white"
            >
              3. Access Role
            </a>
            <a
              href="#pitch-details"
              className="rounded-lg border border-purple-500/25 bg-[#14092B] px-2.5 py-1 font-semibold text-purple-200 hover:border-purple-400 hover:text-white"
            >
              4. Pitch &amp; Proof
            </a>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-2 w-28 overflow-hidden rounded-full bg-purple-950">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${readinessPercent}%` }}
              />
            </div>
            <span className="font-mono text-xs font-bold text-purple-200">
              {readinessPercent}% ready
            </span>
          </div>
        </div>
      </div>

      {/* Section 1: Identity & WhatsApp Contact */}
      <section
        id="pitch-identity"
        className="space-y-5 rounded-3xl border border-purple-500/20 bg-[#0D061B] p-6 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-purple-500/15 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600/20 text-purple-400">
              <UserCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                1. Your Details &amp; WhatsApp Contact
              </h2>
              <p className="text-xs text-purple-200/70">
                Your email becomes your CMS User ID; we message approved credentials via WhatsApp.
              </p>
            </div>
          </div>
          <SectionIdentityIllustration />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              Full Name / Known Handle *
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              className="h-11 w-full rounded-xl border border-purple-500/25 bg-[#080312] px-3.5 text-sm text-white placeholder-purple-300/40 focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-purple-200/80">
              <span>Email Address (Future CMS User ID) *</span>
              {email && (
                <span className="font-mono text-[10px] lowercase text-emerald-300">
                  ID ready
                </span>
              )}
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="h-11 w-full rounded-xl border border-purple-500/25 bg-[#080312] px-3.5 text-sm text-white placeholder-purple-300/40 focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <MessageCircle className="h-3.5 w-3.5" />
              <span>WhatsApp Number (with country code) *</span>
            </label>
            <input
              required
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="+91 98765 43210"
              className="h-11 w-full rounded-xl border border-emerald-500/35 bg-[#06130F] px-3.5 font-mono text-sm text-white placeholder-emerald-200/35 focus:border-emerald-400 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-purple-300/65">
              Used strictly by editorial leads to share your login ID &amp; password and onboard you.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              Country *
            </label>
            <input
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="India"
              className="h-11 w-full rounded-xl border border-purple-500/25 bg-[#080312] px-3.5 text-sm text-white placeholder-purple-300/40 focus:border-purple-400 focus:outline-none"
            />
            <div className="mt-1.5 flex flex-wrap gap-1">
              {COUNTRY_QUICK_PICKS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCountry(c)}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                    country === c
                      ? 'bg-purple-600 text-white'
                      : 'border border-purple-500/20 bg-[#080312] text-purple-300/80 hover:text-white'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              X (Twitter) / Liquipedia / YouTube / Portfolio URL
            </label>
            <input
              type="url"
              value={socialOrPortfolioUrl}
              onChange={(e) => setSocialOrPortfolioUrl(e.target.value)}
              placeholder="https://x.com/... or https://liquipedia.net/..."
              className="h-11 w-full rounded-xl border border-purple-500/25 bg-[#080312] px-3.5 text-sm text-white placeholder-purple-300/40 focus:border-purple-400 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Section 2: What They Want to Edit */}
      <section
        id="pitch-scope"
        className="space-y-5 rounded-3xl border border-purple-500/20 bg-[#0D061B] p-6 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-purple-500/15 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600/20 text-purple-400">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                2. What You Want to Contribute &amp; Edit
              </h2>
              <p className="text-xs text-purple-200/70">
                Select exact CMS sections, target games, and organizations or tournaments you want to own.
              </p>
            </div>
          </div>
          <SectionScopeIllustration />
        </div>

        <div>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              Data Areas You Want to Edit *
            </label>
            <button
              type="button"
              onClick={() =>
                setContributionFocus((prev) =>
                  prev.length === CONTRIBUTION_AREAS.length
                    ? ['organizations', 'players']
                    : CONTRIBUTION_AREAS.map((a) => a.id)
                )
              }
              className="text-[11px] font-bold text-purple-300 hover:text-white"
            >
              {contributionFocus.length === CONTRIBUTION_AREAS.length
                ? 'Reset to Core Only'
                : 'Select All Areas'}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {CONTRIBUTION_AREAS.map((area) => {
              const active = contributionFocus.includes(area.id)
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => toggleFocus(area.id)}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-purple-400 bg-purple-900/35 text-white shadow-sm shadow-purple-950/50'
                      : 'border-purple-500/20 bg-[#080312] text-purple-200/80 hover:border-purple-400/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold">{area.label}</p>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        active
                          ? 'bg-purple-500/40 text-purple-100'
                          : 'bg-white/5 text-purple-300/60'
                      }`}
                    >
                      {area.tag}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-purple-200/65">{area.desc}</p>
                </button>
              )
            })}
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-purple-500/15 bg-[#080312] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              Games You Want to Cover ({allGamesRequested ? 'All Games' : `${targetGameIds.length} selected`})
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {games.length > 6 && (
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-purple-300/60" />
                  <input
                    type="search"
                    value={gameSearch}
                    onChange={(e) => setGameSearch(e.target.value)}
                    placeholder="Filter games..."
                    className="h-8 w-40 rounded-lg border border-purple-500/25 bg-[#0D061B] pl-8 pr-2.5 text-xs text-white placeholder-purple-300/40"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setAllGamesRequested((v) => !v)
                  setTargetGameIds([])
                }}
                className={`h-8 rounded-lg border px-3 text-xs font-bold transition ${
                  allGamesRequested
                    ? 'border-purple-400 bg-purple-600 text-white'
                    : 'border-purple-500/25 bg-[#0D061B] text-purple-200 hover:border-purple-400'
                }`}
              >
                {allGamesRequested ? '✓ All Games Selected' : 'Cover All Games'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {filteredGames.map((g) => {
              const selected = !allGamesRequested && targetGameIds.includes(g.id)
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGame(g.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                    selected
                      ? 'border-purple-400 bg-purple-900/45 text-white'
                      : 'border-purple-500/20 bg-[#0D061B] text-purple-200/80 hover:border-purple-400/50'
                  }`}
                >
                  {g.logoUrl && (
                    <img
                      src={g.logoUrl}
                      alt={g.shortName}
                      className="h-5 w-5 shrink-0 rounded object-cover"
                    />
                  )}
                  <span className="truncate">{g.shortName}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
            Specific Orgs / Teams / Tournaments You Want to Handle
          </label>
          <input
            value={targetOrgsNote}
            onChange={(e) => setTargetOrgsNote(e.target.value)}
            placeholder="e.g. S8UL, GodLike, Team Liquid APAC, BMPS 2026 & Challengers South Asia"
            className="h-11 w-full rounded-xl border border-purple-500/25 bg-[#080312] px-3.5 text-sm text-white placeholder-purple-300/40 focus:border-purple-400 focus:outline-none"
          />
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-purple-300/60">
              Quick Add Examples:
            </span>
            {ORG_TARGET_EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => appendOrgExample(ex)}
                className="rounded-md border border-purple-500/20 bg-[#080312] px-2 py-0.5 text-[11px] font-medium text-purple-200/80 hover:border-purple-400 hover:text-white"
              >
                + {ex}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Requested Editorial Access */}
      <section
        id="pitch-access"
        className="space-y-5 rounded-3xl border border-purple-500/20 bg-[#0D061B] p-6 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-purple-500/15 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600/20 text-purple-400">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                3. Editorial Access Level Requested
              </h2>
              <p className="text-xs text-purple-200/70">
                New members start in verified Review Queue mode unless approved for coordinator or scorer scope.
              </p>
            </div>
          </div>
          <SectionAccessIllustration />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {REQUESTED_ROLES.map((roleOpt) => {
            const active = requestedRole === roleOpt.value
            return (
              <button
                key={roleOpt.value}
                type="button"
                onClick={() => setRequestedRole(roleOpt.value)}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                  active
                    ? 'border-purple-400 bg-purple-900/35 text-white shadow-sm shadow-purple-950/50'
                    : 'border-purple-500/20 bg-[#080312] text-purple-200/80 hover:border-purple-400/50'
                }`}
              >
                <div>
                  <p className="text-sm font-bold">{roleOpt.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-purple-200/65">
                    {roleOpt.summary}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {roleOpt.badges.map((b) => (
                    <span
                      key={b}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        active
                          ? 'bg-purple-500/35 text-purple-100'
                          : 'bg-white/5 text-purple-300/70'
                      }`}
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Section 4: Pitch & Proof */}
      <section
        id="pitch-details"
        className="space-y-5 rounded-3xl border border-purple-500/20 bg-[#0D061B] p-6 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-purple-500/15 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              4. Your Pitch &amp; Verification Proof
            </h2>
            <p className="text-xs text-purple-200/70">
              Show us how you verify player stats, org moves, and official tournament results.
            </p>
          </div>
          <SectionProofIllustration />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              Experience Level
            </label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="h-11 w-full rounded-xl border border-purple-500/25 bg-[#080312] px-3.5 text-sm text-white focus:border-purple-400 focus:outline-none"
            >
              <option value="beginner">New to Esports Wiki Editing (Willing to learn)</option>
              <option value="community">Active Scene Follower / Community Moderator</option>
              <option value="experienced_liquipedia">Liquipedia / Wiki Editor</option>
              <option value="tournament_admin">Tournament Organizer / Stats Admin</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              Weekly Availability
            </label>
            <input
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
              placeholder="e.g. 5-10 hrs/week"
              className="h-11 w-full rounded-xl border border-purple-500/25 bg-[#080312] px-3.5 text-sm text-white placeholder-purple-300/40 focus:border-purple-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              Pitch: Why Should We Grant You Access? *
            </label>
            <span
              className={`font-mono text-[11px] font-semibold ${
                pitchSummary.trim().length >= 20
                  ? 'text-emerald-400'
                  : 'text-purple-300/60'
              }`}
            >
              {pitchSummary.trim().length} / 20+ chars
            </span>
          </div>
          <textarea
            required
            rows={5}
            minLength={20}
            value={pitchSummary}
            onChange={(e) => setPitchSummary(e.target.value)}
            placeholder="Tell us what scenes/games you follow closely, which orgs or tournaments you can keep up to date, and what official sources you use for verification..."
            className="w-full rounded-xl border border-purple-500/25 bg-[#080312] p-3.5 text-sm text-white placeholder-purple-300/40 focus:border-purple-400 focus:outline-none"
          />
          <ul className="mt-2 grid grid-cols-1 gap-1.5 text-[11px] text-purple-200/70 sm:grid-cols-3">
            {PITCH_PROMPT_TIPS.map((tip) => (
              <li
                key={tip}
                className="rounded-lg border border-purple-500/15 bg-[#080312] px-2.5 py-1.5"
              >
                • {tip}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
            Sample Proof / Past Work URLs (optional, one per line)
          </label>
          <textarea
            rows={3}
            value={sampleProofLinksText}
            onChange={(e) => setSampleProofLinksText(e.target.value)}
            placeholder={'https://liquipedia.net/...\nhttps://x.com/...'}
            className="w-full rounded-xl border border-purple-500/25 bg-[#080312] p-3.5 font-mono text-xs text-white placeholder-purple-300/40 focus:border-purple-400 focus:outline-none"
          />
        </div>

        {errorMsg && (
          <p className="rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-xs font-semibold text-red-200">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-purple-500/15 pt-4">
          <p className="text-xs text-purple-200/70">
            Ready to submit? We review pitches regularly and reach out on{' '}
            <strong className="text-emerald-300">WhatsApp</strong>.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 px-6 text-sm font-bold text-white shadow-lg shadow-purple-950/50 transition hover:from-purple-500 hover:to-violet-500 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? 'Submitting Pitch...' : 'Submit Editorial Pitch'}</span>
          </button>
        </div>
      </section>
    </form>
  )
}
