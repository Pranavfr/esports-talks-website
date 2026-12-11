'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeftRight,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { ReturnedTaskBanner } from '@/components/returned-task-banner'
import { formatIstDate } from '@/lib/date-format'
import {
  clearReturnedReviewQueryParam,
  fetchReturnedTaskForPage,
  resubmitReturnedTask,
  type ReturnedReviewTask,
} from '@/lib/returned-task'

interface TransferItem {
  id: string
  gameSlug: string
  gameName: string
  playerId: string
  playerIgn: string
  fromLabel: string
  toLabel: string
  transferType: string
  credibility: string
  summary: string
  sourceUrl: string | null
  announcedAt: string
}

interface PlayerOption {
  id: string
  ign: string
  realName: string | null
  gameId: string
  gameName: string
  currentOrgId: string | null
  orgName: string | null
  role: string
}

interface OrgOption {
  id: string
  name: string
  shortCode: string
  region: string
  teams: { id: string; gameId: string; name: string; tag: string }[]
}

interface GameOption {
  id: string
  shortName: string
  rolesSchema: string[]
}

export function TransfersManager({
  initialTransfers,
  players,
  orgs,
  games,
  canDelete = false,
}: {
  initialTransfers: TransferItem[]
  players: PlayerOption[]
  orgs: OrgOption[]
  games: GameOption[]
  canDelete?: boolean
}) {
  const [transfers, setTransfers] = useState(initialTransfers)
  const [feedSearch, setFeedSearch] = useState('')
  const [openModal, setOpenModal] = useState(false)

  // Modal search & selection state
  const [playerSearch, setPlayerSearch] = useState('')
  const [selectedPlayerId, setSelectedPlayerId] = useState(players[0]?.id ?? '')
  const [orgSearch, setOrgSearch] = useState('')
  const [selectedOrgId, setSelectedOrgId] = useState<string>('')
  const [role, setRole] = useState(players[0]?.role ?? 'Assaulter')
  const [tenureType, setTenureType] = useState<
    'permanent' | 'loan' | 'stand_in' | 'trial'
  >('permanent')
  const [moveMode, setMoveMode] = useState<
    'replace' | 'loan_out' | 'benched_secondary' | 'return_to_parent'
  >('replace')
  const [credibility, setCredibility] = useState<
    'official' | 'confirmed' | 'rumor'
  >('official')
  const [effectiveDate, setEffectiveDate] = useState(
    new Date().toISOString().slice(0, 10)
  )
  const [sourceUrl, setSourceUrl] = useState('')
  const [summary, setSummary] = useState('')
  const [postToTransfers, setPostToTransfers] = useState(true)
  const [uploadingProof, setUploadingProof] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [returnedTask, setReturnedTask] = useState<ReturnedReviewTask | null>(null)
  const [resubmitNote, setResubmitNote] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const task = await fetchReturnedTaskForPage(['transfer'])
      if (!active || !task) return
      const p = task.payload ?? {}
      const pId =
        (typeof p.playerId === 'string' && p.playerId) || task.entityId || ''
      if (pId) setSelectedPlayerId(pId)
      setSelectedOrgId(typeof p.toOrgId === 'string' ? p.toOrgId : '')
      if (typeof p.role === 'string') setRole(p.role)
      if (
        p.tenureType === 'permanent' ||
        p.tenureType === 'loan' ||
        p.tenureType === 'stand_in' ||
        p.tenureType === 'trial'
      ) {
        setTenureType(p.tenureType)
      }
      if (
        p.moveMode === 'replace' ||
        p.moveMode === 'loan_out' ||
        p.moveMode === 'benched_secondary' ||
        p.moveMode === 'return_to_parent'
      ) {
        setMoveMode(p.moveMode)
      }
      if (
        p.credibility === 'official' ||
        p.credibility === 'confirmed' ||
        p.credibility === 'rumor'
      ) {
        setCredibility(p.credibility)
      }
      if (typeof p.effectiveDate === 'string') setEffectiveDate(p.effectiveDate)
      setSourceUrl(
        typeof p.sourceUrl === 'string'
          ? p.sourceUrl
          : (task.sourceUrl ?? '')
      )
      setSummary(typeof p.summary === 'string' ? p.summary : '')
      if (typeof p.postToTransfers === 'boolean') {
        setPostToTransfers(p.postToTransfers)
      }
      setReturnedTask(task)
      setResubmitNote('')
      setErrorMsg(null)
      setOpenModal(true)
    })()
    return () => {
      active = false
    }
  }, [])

  const selectedPlayer = players.find((p) => p.id === selectedPlayerId) ?? null
  const playerGame = selectedPlayer
    ? games.find((g) => g.id === selectedPlayer.gameId)
    : null
  const rawGameRoles = (playerGame?.rolesSchema ?? []).filter(Boolean)
  const gameRoles = rawGameRoles.length > 0 ? rawGameRoles : ['Player']

  const filteredPlayers = players.filter((p) => {
    const q = playerSearch.trim().toLowerCase()
    if (!q) return true
    return (
      p.ign.toLowerCase().includes(q) ||
      (p.realName ?? '').toLowerCase().includes(q) ||
      (p.orgName ?? 'free agent').toLowerCase().includes(q) ||
      p.gameName.toLowerCase().includes(q)
    )
  })

  const filteredOrgs = orgs.filter((o) => {
    const q = orgSearch.trim().toLowerCase()
    if (!q) return true
    return (
      o.name.toLowerCase().includes(q) ||
      o.shortCode.toLowerCase().includes(q) ||
      o.region.toLowerCase().includes(q)
    )
  })

  const selectedOrg = orgs.find((o) => o.id === selectedOrgId) ?? null
  const matchingOrgTeam =
    selectedOrg && selectedPlayer
      ? selectedOrg.teams.find((t) => t.gameId === selectedPlayer.gameId) ??
        null
      : null

  function openMoveDialog() {
    setErrorMsg(null)
    setSuccessMsg(null)
    if (!selectedPlayerId && players[0]) {
      setSelectedPlayerId(players[0].id)
      setRole(players[0].role)
    }
    setOpenModal(true)
  }

  async function onUploadProofImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingProof(true)
    setErrorMsg(null)
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('folder', 'banners')
      const res = await fetch('/api/media', { method: 'POST', body: form })
      const data = (await res.json()) as {
        error?: string
        asset?: { url: string }
      }
      if (!res.ok || !data.asset) {
        setErrorMsg(data.error ?? 'Failed to upload proof screenshot')
        return
      }
      setSourceUrl(data.asset.url)
    } finally {
      setUploadingProof(false)
    }
  }

  async function onExecuteMove(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedPlayer) {
      setErrorMsg('Select a player first')
      return
    }
    setSubmitting(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      const payloadBody = {
        playerId: selectedPlayer.id,
        toOrgId: moveMode === 'return_to_parent' ? null : selectedOrgId || null,
        toTeamId: moveMode === 'return_to_parent' ? null : matchingOrgTeam?.id ?? null,
        role: role.trim() || selectedPlayer.role,
        tenureType,
        moveMode,
        credibility,
        effectiveDate,
        summary: summary.trim(),
        sourceUrl: sourceUrl.trim() || null,
        postToTransfers,
      }

      if (returnedTask) {
        const res = await resubmitReturnedTask({
          id: returnedTask.id,
          payload: payloadBody,
          sourceUrl: payloadBody.sourceUrl,
          resubmitNote,
        })
        if (!res.ok) {
          setErrorMsg(res.error ?? 'Failed to resubmit roster move')
          return
        }
        setReturnedTask(null)
        setResubmitNote('')
        clearReturnedReviewQueryParam()
        setSuccessMsg('Roster move revised & resubmitted to Review Queue!')
        setOpenModal(false)
        return
      }

      const res = await fetch('/api/players/switch-org', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      })
      const data = (await res.json()) as {
        error?: string
        queued?: boolean
        message?: string
      }
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Failed to execute roster move')
        return
      }
      if (data.queued) {
        setSuccessMsg(
          data.message ??
            `Roster move for ${selectedPlayer.ign} submitted to Review Queue for Lead Approval!`
        )
        setSummary('')
        setSourceUrl('')
        setOpenModal(false)
        return
      }

      if (postToTransfers) {
        setTransfers((prev) => [
          {
            id: `temp-${Date.now()}`,
            gameSlug: selectedPlayer.gameName.toLowerCase(),
            gameName: selectedPlayer.gameName,
            playerId: selectedPlayer.id,
            playerIgn: selectedPlayer.ign,
            fromLabel: selectedPlayer.orgName ?? 'Free Agent',
            toLabel: selectedOrg ? selectedOrg.name : 'Free Agent',
            transferType: selectedOrg ? 'signed' : 'released',
            credibility,
            summary: summary.trim(),
            sourceUrl: sourceUrl.trim() || null,
            announcedAt: new Date().toISOString(),
          },
          ...prev,
        ])
      }

      setSuccessMsg(
        `Roster move executed for ${selectedPlayer.ign} → ${
          selectedOrg ? selectedOrg.name : 'Free Agent'
        }!`
      )
      setSummary('')
      setSourceUrl('')
      setOpenModal(false)
    } finally {
      setSubmitting(false)
    }
  }

  const visibleTransfers = transfers.filter((tr) => {
    const q = feedSearch.trim().toLowerCase()
    if (!q) return true
    return (
      tr.playerIgn.toLowerCase().includes(q) ||
      tr.fromLabel.toLowerCase().includes(q) ||
      tr.toLabel.toLowerCase().includes(q) ||
      tr.summary.toLowerCase().includes(q) ||
      tr.gameName.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F4F1FA]">
            Rostermania &amp; Transfers Wire
          </h1>
          <p className="mt-1 text-xs text-[#A79EC2]">
            All verified signings, releases, loans, and rumors with proof URLs
            and automatic career history updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/players"
            className="rounded-lg border border-[#3B315E] bg-[#1A142D] px-3.5 py-2 text-xs font-semibold text-[#F4F1FA] transition hover:bg-[#231B3B]"
          >
            All Players
          </Link>
          <button
            type="button"
            onClick={openMoveDialog}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B2CD9] bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#5A22BD]"
          >
            <Plus className="h-3.5 w-3.5" />
            Execute Roster Move
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="rounded-xl border border-[#123828] bg-[#123828] px-4 py-3 text-xs font-semibold text-[#6EE7B7]">
          {successMsg}
        </div>
      )}

      {/* Search bar */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2]" />
        <input
          value={feedSearch}
          onChange={(e) => setFeedSearch(e.target.value)}
          placeholder="Search transfers by player, org, game, or note..."
          className="h-10 w-full rounded-lg border border-[#3B305E] bg-[#130F21] pl-9 pr-3 text-xs text-[#F4F1FA] placeholder-[#8B82A8]"
        />
      </div>

      {/* Transfers List */}
      <div className="space-y-3">
        {visibleTransfers.length === 0 ? (
          <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-6 text-xs text-[#A79EC2]">
            No transfers found. Click <strong>Execute Roster Move</strong> above
            to log a signing, release, loan, or rumor with proof.
          </div>
        ) : (
          visibleTransfers.map((tr) => (
            <div
              key={tr.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5 text-xs transition hover:border-[#6B2CD9]"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-[#6B2CD9] bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                    {tr.gameName} · {tr.credibility}
                  </span>
                  <span className="rounded bg-[#231B3B] px-2 py-0.5 text-[10px] font-bold uppercase text-[#C4B5FD]">
                    {tr.transferType}
                  </span>
                  <Link
                    href={`/players/${tr.playerId}`}
                    className="font-display text-sm font-bold text-[#F4F1FA] hover:text-[#C4B5FD]"
                  >
                    {tr.playerIgn}
                  </Link>
                </div>
                <p className="text-[#A79EC2]">
                  {tr.fromLabel} →{' '}
                  <span className="font-bold text-[#F4F1FA]">{tr.toLabel}</span>
                </p>
                <p className="text-[#F4F1FA]">{tr.summary}</p>
                {tr.sourceUrl && (
                  <a
                    href={tr.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C4B5FD] hover:underline"
                  >
                    View Proof Post <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-[#3B315E] bg-[#1A142D] px-2.5 py-1 font-mono text-[11px] text-[#A79EC2]">
                  {formatIstDate(tr.announcedAt)}
                </span>
                {canDelete && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm(`Permanently delete transfer record for "${tr.playerIgn}"?`)) return
                      const res = await fetch(`/api/roster/transfer?id=${encodeURIComponent(tr.id)}`, { method: 'DELETE' })
                      if (res.ok) {
                        setTransfers((prev) => prev.filter((item) => item.id !== tr.id))
                      } else {
                        const data = (await res.json().catch(() => ({}))) as { error?: string }
                        alert(data.error ?? 'Failed to delete transfer')
                      }
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-2.5 text-[11px] font-semibold text-[#FCA5A5] transition hover:bg-[#5B1A29]"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Execute Roster Move Dialog Box */}
      <ModalDialog
        open={openModal}
        onClose={() => {
          setOpenModal(false)
          setReturnedTask(null)
          clearReturnedReviewQueryParam()
        }}
        title="Execute Roster Move"
        subtitle="Search for a player and destination organization, attach official post proof, and add a comment for Rostermania."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={onExecuteMove} className="space-y-5">
          <ReturnedTaskBanner
            task={returnedTask}
            resubmitNote={resubmitNote}
            onResubmitNoteChange={setResubmitNote}
          />
          {/* 1. Search & Select Player */}
          <div className="space-y-2 rounded-xl border border-[#3B315E] bg-[#1A142D] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#C4B5FD]">
                1. Player Moving
              </label>
              {selectedPlayer && (
                <span className="text-xs text-[#F4F1FA]">
                  Selected: <strong>{selectedPlayer.ign}</strong> (
                  {selectedPlayer.gameName} ·{' '}
                  {selectedPlayer.orgName ?? 'Free Agent'})
                </span>
              )}
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A79EC2]" />
              <input
                type="text"
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                placeholder="Search player IGN, real name, game, or current org..."
                className="w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] py-2 pl-9 pr-3 text-xs text-[#F4F1FA] placeholder-[#8B82A8]"
              />
            </div>
            <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
              {filteredPlayers.slice(0, 40).map((p) => {
                const active = p.id === selectedPlayerId
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedPlayerId(p.id)
                      const pRoles = (
                        games.find((g) => g.id === p.gameId)?.rolesSchema ?? []
                      ).filter(Boolean)
                      setRole(
                        pRoles.length === 0 || pRoles.includes(p.role)
                          ? p.role
                          : pRoles[0]
                      )
                    }}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                      active
                        ? 'border-[#6B2CD9] bg-[#6B2CD9] text-white'
                        : 'border-[#3B315E] bg-[#130F21] text-[#F4F1FA] hover:border-[#6B2CD9]'
                    }`}
                  >
                    <span>
                      <strong>{p.ign}</strong>
                      {p.realName ? ` (${p.realName})` : ''}
                    </span>
                    <span className="text-[11px] opacity-85">
                      {p.gameName} · {p.orgName ?? 'Free Agent'}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 2. Search & Select Destination Org */}
          <div className="space-y-2 rounded-xl border border-[#3B315E] bg-[#1A142D] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#C4B5FD]">
                2. Destination Organization
              </label>
              <span className="text-xs text-[#F4F1FA]">
                {selectedOrg ? (
                  <>
                    Moving to: <strong>{selectedOrg.name}</strong> [
                    {selectedOrg.shortCode}]
                    {matchingOrgTeam
                      ? ` · Auto-links team ${matchingOrgTeam.name}`
                      : ''}
                  </>
                ) : (
                  <strong>Release to Free Agency / LFT</strong>
                )}
              </span>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A79EC2]" />
              <input
                type="text"
                value={orgSearch}
                onChange={(e) => setOrgSearch(e.target.value)}
                placeholder="Search organization by name, tag (e.g. SOUL, GE, S8UL), or region..."
                className="w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] py-2 pl-9 pr-3 text-xs text-[#F4F1FA] placeholder-[#8B82A8]"
              />
            </div>
            <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => setSelectedOrgId('')}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                  selectedOrgId === ''
                    ? 'border-[#6B2CD9] bg-[#6B2CD9] text-white'
                    : 'border-[#3B315E] bg-[#130F21] text-[#F4F1FA] hover:border-[#6B2CD9]'
                }`}
              >
                <strong>Release to Free Agency / Unsigned</strong>
                <span className="text-[11px] opacity-85">No Org</span>
              </button>
              {filteredOrgs.map((o) => {
                const active = o.id === selectedOrgId
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setSelectedOrgId(o.id)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                      active
                        ? 'border-[#6B2CD9] bg-[#6B2CD9] text-white'
                        : 'border-[#3B315E] bg-[#130F21] text-[#F4F1FA] hover:border-[#6B2CD9]'
                    }`}
                  >
                    <span>
                      <strong>{o.name}</strong> [{o.shortCode}]
                    </span>
                    <span className="text-[11px] opacity-85">{o.region}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 3. Role, Tenure Type, Credibility & Effective Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#A79EC2]">
                Role in Organization ({playerGame?.shortName ?? 'Game'})
              </label>
              <select
                required
                value={gameRoles.includes(role) ? role : gameRoles[0]}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                {gameRoles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#A79EC2]">
                Contract / Move Mode
              </label>
              <select
                value={moveMode}
                onChange={(e) => {
                  const nextMode = e.target.value as
                    | 'replace'
                    | 'loan_out'
                    | 'benched_secondary'
                    | 'return_to_parent'
                  setMoveMode(nextMode)
                  if (
                    nextMode === 'loan_out' &&
                    tenureType !== 'loan' &&
                    tenureType !== 'stand_in'
                  ) {
                    setTenureType('loan')
                  }
                }}
                className="w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                <option value="replace">Standard Transfer (Closes Previous Org)</option>
                <option value="loan_out">
                  Loan / Stand-In Out (Keep Parent Org Loaned Out)
                </option>
                <option value="benched_secondary">
                  Bench Dual-Org (Benched Previous + Active New)
                </option>
                <option value="return_to_parent">
                  End Loan &amp; Return to Parent Org
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#A79EC2]">
                Tenure / Contract Type
              </label>
              <select
                value={tenureType}
                onChange={(e) => {
                  const nextType = e.target.value as
                    | 'permanent'
                    | 'loan'
                    | 'stand_in'
                    | 'trial'
                  setTenureType(nextType)
                  if (
                    (nextType === 'loan' || nextType === 'stand_in') &&
                    moveMode === 'replace' &&
                    selectedPlayer?.currentOrgId
                  ) {
                    setMoveMode('loan_out')
                  }
                }}
                className="w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                <option value="permanent">Permanent Signing</option>
                <option value="loan">Loan</option>
                <option value="stand_in">Stand-in / Substitute</option>
                <option value="trial">Trial</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#A79EC2]">
                Verification / Credibility
              </label>
              <select
                value={credibility}
                onChange={(e) =>
                  setCredibility(
                    e.target.value as 'official' | 'confirmed' | 'rumor'
                  )
                }
                className="w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                <option value="official">
                  Official (Updates Roster &amp; Career History)
                </option>
                <option value="confirmed">
                  Confirmed Report (Updates Roster &amp; Career History)
                </option>
                <option value="rumor">
                  Rumor (Posts to Wire Only — Does Not Change Roster)
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#A79EC2]">
                Effective Date
              </label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs text-[#F4F1FA]"
              />
            </div>
          </div>

          {/* 4. Proof URL / Post Upload & Comment */}
          <div className="space-y-3 rounded-xl border border-[#3B315E] bg-[#1A142D] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#C4B5FD]">
                3. Proof Post &amp; Announcement Comment
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#3B305E] bg-[#130F21] px-2.5 py-1 text-[11px] font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]">
                <Upload className="h-3 w-3" />
                {uploadingProof
                  ? 'Uploading screenshot...'
                  : 'Upload Post Screenshot'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={onUploadProofImage}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <input
                type="url"
                required={credibility !== 'rumor'}
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder={
                  credibility === 'rumor'
                    ? 'Source / Leak Post URL (optional for Rumors)'
                    : 'Official Announcement Post URL (https://x.com/..., Instagram, or uploaded proof) — REQUIRED'
                }
                className="w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs text-[#F4F1FA] placeholder-[#8B82A8]"
              />
            </div>

            <div>
              <textarea
                required
                minLength={5}
                maxLength={300}
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Write a comment / summary note (e.g. 'Signed ahead of BGIS 2026 Finals replacing ...')"
                className="w-full rounded-lg border border-[#3B305E] bg-[#0D0A18] px-3 py-2 text-xs text-[#F4F1FA] placeholder-[#8B82A8]"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#F4F1FA]">
              <input
                type="checkbox"
                checked={postToTransfers}
                onChange={(e) => setPostToTransfers(e.target.checked)}
              />
              Publish this move on the public Rostermania &amp; Transfers feed
            </label>
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#3B315E] pt-4">
            <button
              type="button"
              onClick={() => setOpenModal(false)}
              className="rounded-lg border border-[#3B315E] bg-[#1A142D] px-4 py-2 text-xs font-semibold text-[#F4F1FA] hover:bg-[#231B3B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedPlayer}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-5 py-2 text-xs font-bold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              {submitting ? 'Executing Move...' : 'Execute Roster Move'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  )
}
