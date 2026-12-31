'use client'

import { useState } from 'react'
import { Check, CheckCircle2, Gamepad2, Lock, Send, ShieldCheck, Sparkles } from 'lucide-react'

const PERMISSION_META: Record<string, { label: string; desc: string }> = {
  manage_games: { label: 'Games', desc: 'Create & edit game entries' },
  manage_codex: { label: 'Codex & Maps', desc: 'Edit maps, agents, weapons & lore' },
  manage_tiers: { label: 'Tiers', desc: 'Manage tournament tier definitions' },
  manage_orgs: { label: 'Organizations', desc: 'Create & update esports orgs' },
  manage_teams: { label: 'Teams', desc: 'Create & update teams & rosters' },
  manage_players: { label: 'Players & Transfers', desc: 'Edit player profiles & roster moves' },
  manage_creators: { label: 'Creators & Talent', desc: 'Manage streamers, casters & analysts' },
  manage_tournaments: { label: 'Tournaments', desc: 'Create events, stages & schedules' },
  manage_predictions: { label: 'Predictions', desc: 'Manage Pick’Em polls & scoring' },
  manage_player_stats: { label: 'Match Scoring & Stats', desc: 'Enter match scores & player stats' },
  lock_verified: { label: 'Edit Verified Records', desc: 'Edit/transfer verified entities directly' },
  manage_rankings: { label: 'Power Rankings', desc: 'Publish official team rankings' },
  manage_ewc: { label: 'EWC Hub', desc: 'Tag & manage Esports World Cup events' },
  manage_streams: { label: 'Live Streams', desc: 'Add & toggle /live broadcasts' },
  manage_media: { label: 'Media Library', desc: 'Upload logos, banners & portraits' },
  manage_articles: { label: 'Write Articles', desc: 'Draft news & patch breakdowns' },
  publish_articles: { label: 'Publish Articles', desc: 'Publish news live without review' },
  review_queue: { label: 'Approve Submissions', desc: 'Review & approve contributor edits' },
  review_community_edits: { label: 'Community Edits', desc: 'Review public data suggestions' },
}

const REQUESTABLE_PERMISSIONS = Object.keys(PERMISSION_META)

interface PendingRequest {
  id: string
  createdAt: string
  requestedPermissions: string[]
  requestedGameIds: string[]
  allGamesRequested: boolean
  reason: string | null
}

interface GameOption {
  id: string
  name: string
  shortName: string
}

export function MyPermissionsPanel({
  roleLabel,
  roleSummary,
  effectivePermissions,
  assignedGames,
  allGamesAccess,
  isGameScoped,
  requireApproval,
  canPublishDirectly,
  allGames,
  initialPendingRequests,
}: {
  roleLabel: string
  roleSummary: string
  effectivePermissions: string[]
  assignedGames: GameOption[]
  allGamesAccess: boolean
  isGameScoped: boolean
  requireApproval: boolean
  canPublishDirectly: boolean
  allGames: GameOption[]
  initialPendingRequests: PendingRequest[]
}) {
  const [reqOpen, setReqOpen] = useState(false)
  const [selectedPerms, setSelectedPerms] = useState<string[]>([])
  const [selectedGames, setSelectedGames] = useState<string[]>([])
  const [wantAllGames, setWantAllGames] = useState(false)
  const [reason, setReason] = useState('')
  const [gameFilter, setGameFilter] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, setPending] = useState<PendingRequest[]>(initialPendingRequests)

  const effectiveSet = new Set(effectivePermissions)
  const assignedSet = new Set(assignedGames.map((g) => g.id))

  const visibleGames = gameFilter.trim()
    ? allGames.filter(
        (g) =>
          g.name.toLowerCase().includes(gameFilter.trim().toLowerCase()) ||
          g.shortName.toLowerCase().includes(gameFilter.trim().toLowerCase())
      )
    : allGames

  const gameNameMap = new Map(allGames.map((g) => [g.id, g.shortName || g.name]))

  function togglePerm(p: string) {
    setSelectedPerms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]))
  }

  function toggleGame(id: string) {
    setWantAllGames(false)
    setSelectedGames((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function submitRequest(e: React.FormEvent) {
    e.preventDefault()
    if (selectedPerms.length === 0 && selectedGames.length === 0 && !wantAllGames) {
      setFeedback({ ok: false, text: 'Pick at least one permission or game to request.' })
      return
    }
    setSubmitting(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/profile/request-permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestedPermissions: selectedPerms,
          requestedGameIds: wantAllGames ? [] : selectedGames,
          allGamesRequested: wantAllGames,
          reason,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        error?: string
        request?: PendingRequest
      }
      if (!res.ok || !data.ok) {
        setFeedback({ ok: false, text: data.error || 'Could not submit request.' })
        return
      }
      if (data.request) {
        setPending((prev) => [data.request!, ...prev])
      }
      setSelectedPerms([])
      setSelectedGames([])
      setWantAllGames(false)
      setReason('')
      setReqOpen(false)
      setFeedback({ ok: true, text: 'Request sent! An admin will review it shortly.' })
    } catch {
      setFeedback({ ok: false, text: 'Network error while sending request.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="rounded-xl border border-[#3B315E] bg-[#130F21] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2B2348] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#A78BFA]" />
            <h2 className="font-display text-lg font-bold text-[#F4F1FA]">
              My Permissions &amp; Access
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#A79EC2]">{roleSummary}</p>
        </div>

        <button
          type="button"
          onClick={() => setReqOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#7D41E6]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {reqOpen ? 'Close Request Form' : 'Request Permissions / Games'}
        </button>
      </div>

      {/* Role & Mode Summary */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[#2B2348] bg-[#0B0816] p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#A79EC2]">Role</p>
          <p className="mt-1 text-sm font-bold text-[#F4F1FA]">{roleLabel}</p>
        </div>
        <div className="rounded-lg border border-[#2B2348] bg-[#0B0816] p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#A79EC2]">
            Publishing Mode
          </p>
          <p
            className={`mt-1 text-sm font-bold ${
              !requireApproval && canPublishDirectly ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            {!requireApproval && canPublishDirectly
              ? 'Direct Edits (No Review)'
              : 'Review Queue Required'}
          </p>
        </div>
        <div className="rounded-lg border border-[#2B2348] bg-[#0B0816] p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#A79EC2]">
            Verified Records
          </p>
          <p
            className={`mt-1 text-sm font-bold ${
              effectiveSet.has('lock_verified') ? 'text-emerald-300' : 'text-[#A79EC2]'
            }`}
          >
            {effectiveSet.has('lock_verified')
              ? 'Can edit verified directly'
              : 'Verified edits go to review'}
          </p>
        </div>
      </div>

      {/* Assigned Games */}
      <div className="mt-4">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A79EC2]">
          <Gamepad2 className="h-3.5 w-3.5" />
          Assigned Games
        </p>
        <div className="flex flex-wrap gap-1.5">
          {allGamesAccess || !isGameScoped ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              All Games Access
            </span>
          ) : assignedGames.length > 0 ? (
            assignedGames.map((g) => (
              <span
                key={g.id}
                className="rounded-md border border-[#6B2CD9]/50 bg-[#6B2CD9]/20 px-2.5 py-1 text-xs font-semibold text-[#E8DEFF]"
              >
                {g.name}
              </span>
            ))
          ) : (
            <span className="text-xs text-amber-300">
              No games assigned yet — request your games below.
            </span>
          )}
        </div>
      </div>

      {/* Effective Permissions */}
      <div className="mt-5">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A79EC2]">
          <Lock className="h-3.5 w-3.5" />
          What You Can Do ({effectivePermissions.length})
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {effectivePermissions.map((perm) => {
            const meta = PERMISSION_META[perm]
            return (
              <div
                key={perm}
                className="flex items-start gap-2 rounded-lg border border-[#2B2348] bg-[#18122B] px-3 py-2"
              >
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#F4F1FA]">
                    {meta?.label ?? perm.replace(/_/g, ' ')}
                  </p>
                  {meta?.desc && (
                    <p className="truncate text-[11px] text-[#A79EC2]">{meta.desc}</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {feedback && (
        <div
          className={`mt-4 rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
            feedback.ok
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Request Form */}
      {reqOpen && (
        <form
          onSubmit={submitRequest}
          className="mt-5 space-y-4 rounded-xl border border-[#6B2CD9]/50 bg-[#0B0816] p-4"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#C4A8FF]">
              Request Extra Permissions
            </p>
            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {REQUESTABLE_PERMISSIONS.filter((p) => !effectiveSet.has(p)).map((p) => {
                const active = selectedPerms.includes(p)
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePerm(p)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                      active
                        ? 'border-[#8E5CF6] bg-[#6B2CD9]/35 text-white'
                        : 'border-[#2B2348] bg-[#130F21] text-[#C8C0DE] hover:border-[#4C4075]'
                    }`}
                  >
                    <Check
                      className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#C4A8FF]' : 'text-transparent'}`}
                    />
                    <span className="truncate font-semibold">{PERMISSION_META[p]?.label ?? p}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#C4A8FF]">
                Request Additional Games
              </p>
              <button
                type="button"
                onClick={() => {
                  setWantAllGames((v) => !v)
                  setSelectedGames([])
                }}
                className={`rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase transition ${
                  wantAllGames
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-[#3B315E] bg-[#130F21] text-[#A79EC2] hover:text-white'
                }`}
              >
                {wantAllGames ? '✓ Requesting All Games' : 'Request All Games'}
              </button>
            </div>

            <input
              type="search"
              value={gameFilter}
              onChange={(e) => setGameFilter(e.target.value)}
              placeholder="Filter games (BGMI, Valorant, LoL, CS2, Delta Force…)"
              className="mt-2 h-9 w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 text-xs text-white placeholder:text-[#7D7499] focus:border-[#8E5CF6] focus:outline-none"
            />

            <div className="mt-2 grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
              {visibleGames.map((g) => {
                const already = assignedSet.has(g.id)
                const active = !wantAllGames && selectedGames.includes(g.id)
                return (
                  <button
                    key={g.id}
                    type="button"
                    disabled={already}
                    onClick={() => toggleGame(g.id)}
                    className={`truncate rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                      already
                        ? 'cursor-not-allowed border-[#2B2348] bg-[#130F21]/50 text-[#6F668A]'
                        : active
                          ? 'border-[#8E5CF6] bg-[#6B2CD9]/40 text-white'
                          : 'border-[#2B2348] bg-[#130F21] text-[#C8C0DE] hover:border-[#4C4075]'
                    }`}
                  >
                    {already ? `✓ ${g.shortName || g.name}` : g.shortName || g.name}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[#C4A8FF]">
              Short Reason (Optional)
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Helping update LoL LCK rosters and verified players this week."
              className="mt-1.5 w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-white placeholder:text-[#7D7499] focus:border-[#8E5CF6] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? 'Submitting…' : 'Submit Request to Admins'}
          </button>
        </form>
      )}

      {/* Pending Requests List */}
      {pending.length > 0 && (
        <div className="mt-5 border-t border-[#2B2348] pt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
            Your Pending Requests ({pending.length})
          </p>
          <div className="space-y-2">
            {pending.map((r) => (
              <div
                key={r.id}
                className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-[#F4F1FA]"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-amber-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200 uppercase">
                    Pending
                  </span>
                  {r.allGamesRequested && (
                    <span className="rounded bg-white/10 px-1.5 py-0.5 font-semibold">
                      All Games
                    </span>
                  )}
                  {r.requestedGameIds.map((gid) => (
                    <span key={gid} className="rounded bg-white/10 px-1.5 py-0.5 font-semibold">
                      {gameNameMap.get(gid) ?? gid}
                    </span>
                  ))}
                  {r.requestedPermissions.map((p) => (
                    <span
                      key={p}
                      className="rounded bg-[#6B2CD9]/35 px-1.5 py-0.5 font-semibold text-[#E8DEFF]"
                    >
                      {PERMISSION_META[p]?.label ?? p}
                    </span>
                  ))}
                </div>
                {r.reason && <p className="mt-1 text-[11px] text-[#C8C0DE]">&ldquo;{r.reason}&rdquo;</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
