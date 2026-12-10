'use client'

import { useState } from 'react'
import { CheckCircle2, Send, ShieldCheck, Sparkles, UserCheck } from 'lucide-react'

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
    desc: 'Create/update org profiles, founders, sponsors, regional divisions & team lineups',
  },
  {
    id: 'players',
    label: 'Player Profiles & Career Stats',
    desc: 'Player bios, past team history, tournament finishes & proof-verified stats',
  },
  {
    id: 'tournaments',
    label: 'Tournaments & Live Scoring',
    desc: 'Brackets, LAN/circuit tournaments, team placements & live match scorecards',
  },
  {
    id: 'rostermania',
    label: 'Rostermania Transfers',
    desc: 'Player signings, loans, bench moves & releases backed by official announcements',
  },
  {
    id: 'creators',
    label: 'Content Creators & Talent',
    desc: 'Streamers, casters, coaches & org-affiliated gaming creators',
  },
  {
    id: 'news',
    label: 'Esports News & Breakdowns',
    desc: 'Match recaps, patch analysis, interviews & editorial articles',
  },
  {
    id: 'media',
    label: 'Logos & Visual Assets',
    desc: 'Team logos, player portraits & tournament banners',
  },
] as const

const REQUESTED_ROLES = [
  {
    value: 'contributor',
    label: 'Verified Contributor (Recommended Start)',
    summary: 'Submit edits across games/orgs/players into the Review Queue for fast Lead approval.',
  },
  {
    value: 'team_coordinator',
    label: 'Org & Roster Coordinator',
    summary: 'Manage assigned organizations, multi-game divisions, creators, and player rosters.',
  },
  {
    value: 'tournament_scorer',
    label: 'Tournament & Stats Scorer',
    summary: 'Create tournaments, update match scoreboards, standings, and player finishes.',
  },
  {
    value: 'rostermania_editor',
    label: 'Rostermania Editor',
    summary: 'Verify and execute player org transfers, tenure timelines, and transfer feed logs.',
  },
  {
    value: 'game_editor',
    label: 'Game Data Editor (Multi-Entity)',
    summary: 'Manage orgs, teams, players, creators, and tournament stats for your assigned games.',
  },
  {
    value: 'writer',
    label: 'News Reporter / Writer',
    summary: 'Draft esports news stories, patch notes, and tournament recaps.',
  },
  {
    value: 'media_curator',
    label: 'Media & Assets Curator',
    summary: 'Organize team logos, banners, and clean player portraits.',
  },
] as const

export function ContributorPitchForm({ games }: { games: GameOption[] }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [discordHandle, setDiscordHandle] = useState('')
  const [country, setCountry] = useState('India')
  const [socialOrPortfolioUrl, setSocialOrPortfolioUrl] = useState('')

  const [requestedRole, setRequestedRole] = useState('contributor')
  const [contributionFocus, setContributionFocus] = useState<string[]>([
    'organizations',
    'players',
  ])
  const [allGamesRequested, setAllGamesRequested] = useState(false)
  const [targetGameIds, setTargetGameIds] = useState<string[]>([])
  const [targetOrgsNote, setTargetOrgsNote] = useState('')

  const [experienceLevel, setExperienceLevel] = useState('community')
  const [weeklyHours, setWeeklyHours] = useState('5-10 hrs/week')
  const [pitchSummary, setPitchSummary] = useState('')
  const [sampleProofLinksText, setSampleProofLinksText] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [submittedAppId, setSubmittedAppId] = useState<string | null>(null)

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

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg(null)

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
          discordHandle: discordHandle.trim() || null,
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
    return (
      <div className="rounded-2xl border border-emerald-500/40 bg-[#0D1A15] p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
        <h2 className="mt-4 font-display text-2xl font-black text-white">
          Pitch Submitted Successfully
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-emerald-100/80">
          Thank you, <strong>{fullName}</strong>! Our editorial leads will review your pitch,
          the games/orgs you want to cover, and your proof sources. If approved, we&apos;ll send your CMS User ID and Password via email or Discord.
        </p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-black/30 px-4 py-2 font-mono text-xs text-emerald-300">
          <span>Application Ref: {submittedAppId}</span>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      {/* Section 1: Identity & Contact */}
      <section className="space-y-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6">
        <div className="flex items-center gap-2.5 border-b border-purple-500/15 pb-3">
          <UserCheck className="h-5 w-5 text-purple-400" />
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              1. Your Details &amp; Contact
            </h2>
            <p className="text-xs text-purple-200/70">
              Your email becomes your CMS User ID if your pitch is approved.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              Full Name / Handle *
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Aarav Sharma (or known handle)"
              className="h-11 w-full rounded-xl border border-purple-500/25 bg-[#080312] px-3.5 text-sm text-white placeholder-purple-300/40 focus:border-purple-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              Email Address (Future CMS User ID) *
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
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              Discord / WhatsApp Contact
            </label>
            <input
              value={discordHandle}
              onChange={(e) => setDiscordHandle(e.target.value)}
              placeholder="e.g. discord_username or WhatsApp"
              className="h-11 w-full rounded-xl border border-purple-500/25 bg-[#080312] px-3.5 text-sm text-white placeholder-purple-300/40 focus:border-purple-400 focus:outline-none"
            />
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
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              X / Liquipedia / YouTube / Portfolio URL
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
      <section className="space-y-5 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6">
        <div className="flex items-center gap-2.5 border-b border-purple-500/15 pb-3">
          <Sparkles className="h-5 w-5 text-purple-400" />
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              2. What You Want to Contribute &amp; Edit
            </h2>
            <p className="text-xs text-purple-200/70">
              Select the exact sections, games, and organizations you want to build or maintain.
            </p>
          </div>
        </div>

        <div>
          <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
            Data Areas You Want to Edit *
          </label>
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
                      ? 'border-purple-400 bg-purple-900/35 text-white'
                      : 'border-purple-500/20 bg-[#080312] text-purple-200/80 hover:border-purple-400/50'
                  }`}
                >
                  <p className="text-sm font-bold">{area.label}</p>
                  <p className="mt-0.5 text-xs text-purple-200/65">{area.desc}</p>
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-purple-200/80">
              Games You Want to Cover
            </label>
            <button
              type="button"
              onClick={() => {
                setAllGamesRequested((v) => !v)
                setTargetGameIds([])
              }}
              className={`rounded-lg border px-3 py-1 text-xs font-bold transition ${
                allGamesRequested
                  ? 'border-purple-400 bg-purple-600 text-white'
                  : 'border-purple-500/25 bg-[#080312] text-purple-200 hover:border-purple-400'
              }`}
            >
              {allGamesRequested ? '✓ All Games Selected' : 'Cover All Games'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {games.map((g) => {
              const selected = !allGamesRequested && targetGameIds.includes(g.id)
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGame(g.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                    selected
                      ? 'border-purple-400 bg-purple-900/45 text-white'
                      : 'border-purple-500/20 bg-[#080312] text-purple-200/80 hover:border-purple-400/50'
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
        </div>
      </section>

      {/* Section 3: Requested Editorial Access */}
      <section className="space-y-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6">
        <div className="flex items-center gap-2.5 border-b border-purple-500/15 pb-3">
          <ShieldCheck className="h-5 w-5 text-purple-400" />
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              3. Editorial Access Level Requested
            </h2>
            <p className="text-xs text-purple-200/70">
              All new contributors start in our verified review workflow unless granted direct coordinator access.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {REQUESTED_ROLES.map((roleOpt) => {
            const active = requestedRole === roleOpt.value
            return (
              <button
                key={roleOpt.value}
                type="button"
                onClick={() => setRequestedRole(roleOpt.value)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-purple-400 bg-purple-900/35 text-white'
                    : 'border-purple-500/20 bg-[#080312] text-purple-200/80 hover:border-purple-400/50'
                }`}
              >
                <p className="text-sm font-bold">{roleOpt.label}</p>
                <p className="mt-0.5 text-xs text-purple-200/65">{roleOpt.summary}</p>
              </button>
            )
          })}
        </div>
      </section>

      {/* Section 4: Pitch & Proof */}
      <section className="space-y-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6">
        <h2 className="border-b border-purple-500/15 pb-3 font-display text-lg font-bold text-white">
          4. Your Pitch &amp; Proof Sources
        </h2>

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
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200/80">
            Pitch: Why Should We Grant You Access? How Do You Verify Data? *
          </label>
          <textarea
            required
            rows={4}
            minLength={20}
            value={pitchSummary}
            onChange={(e) => setPitchSummary(e.target.value)}
            placeholder="Tell us what scenes/games you follow closely, which orgs or tournaments you can keep up to date, and what official sources you use for verification..."
            className="w-full rounded-xl border border-purple-500/25 bg-[#080312] p-3.5 text-sm text-white placeholder-purple-300/40 focus:border-purple-400 focus:outline-none"
          />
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

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 px-6 text-sm font-bold text-white shadow-lg shadow-purple-950/50 transition hover:from-purple-500 hover:to-violet-500 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          <span>{submitting ? 'Submitting Pitch...' : 'Submit Editorial Pitch'}</span>
        </button>
      </section>
    </form>
  )
}
