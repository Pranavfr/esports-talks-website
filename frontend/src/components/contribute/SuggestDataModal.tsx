'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { Edit3, Plus, X, CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react'

export type SubmissionEntityType = 'player' | 'org' | 'tournament' | 'transfer'

interface FieldDef {
  key: string
  label: string
  placeholder: string
  type?: 'text' | 'number'
}

const FIELDS_BY_TYPE: Record<SubmissionEntityType, FieldDef[]> = {
  player: [
    { key: 'realName', label: 'Real Name', placeholder: 'e.g. Jonathan Amaral' },
    { key: 'nationality', label: 'Nationality', placeholder: 'e.g. India' },
    { key: 'role', label: 'In-Game Role', placeholder: 'e.g. IGL / Assaulter' },
    { key: 'bio', label: 'Short Bio', placeholder: 'Short factual bio update' },
    { key: 'device', label: 'Device / Mouse', placeholder: 'e.g. iPhone 16 Pro Max / G Pro X' },
    { key: 'sensitivityCode', label: 'Sensitivity Code', placeholder: 'e.g. 7321-8891-...' },
    { key: 'instagram', label: 'Instagram URL', placeholder: 'https://instagram.com/...' },
    { key: 'youtube', label: 'YouTube URL', placeholder: 'https://youtube.com/...' },
    { key: 'x', label: 'X / Twitter URL', placeholder: 'https://x.com/...' },
  ],
  org: [
    { key: 'country', label: 'Country', placeholder: 'e.g. India' },
    { key: 'region', label: 'Region Code', placeholder: 'e.g. IN, SEA, EMEA' },
    { key: 'foundedYear', label: 'Founded Year', placeholder: 'e.g. 2019', type: 'number' },
    { key: 'headquarters', label: 'Headquarters', placeholder: 'e.g. Mumbai, India' },
    { key: 'ceo', label: 'CEO / Founder', placeholder: 'e.g. Animesh Agarwal' },
    { key: 'bio', label: 'Short Bio', placeholder: 'Short factual bio update' },
    { key: 'websiteUrl', label: 'Official Website', placeholder: 'https://...' },
    { key: 'instagram', label: 'Instagram URL', placeholder: 'https://instagram.com/...' },
    { key: 'youtube', label: 'YouTube URL', placeholder: 'https://youtube.com/...' },
    { key: 'x', label: 'X / Twitter URL', placeholder: 'https://x.com/...' },
  ],
  tournament: [
    { key: 'prizePoolInr', label: 'Prize Pool (INR)', placeholder: 'e.g. 20000000', type: 'number' },
    { key: 'prizePoolUsd', label: 'Prize Pool (USD)', placeholder: 'e.g. 250000', type: 'number' },
    { key: 'formatSummary', label: 'Format Summary', placeholder: 'e.g. 16 Squads · 18 Matches' },
    { key: 'venue', label: 'Venue / City', placeholder: 'e.g. Mumbai Dome Arena' },
    { key: 'organizer', label: 'Organizer', placeholder: 'e.g. KRAFTON / NODWIN' },
    { key: 'sourceUrl', label: 'Official Source URL', placeholder: 'https://...' },
  ],
  transfer: [
    { key: 'fromTeam', label: 'Previous Team / Org', placeholder: 'e.g. Entity Gaming or Free Agent' },
    { key: 'toTeam', label: 'New Team / Org', placeholder: 'e.g. GodLike Esports' },
    { key: 'transferType', label: 'Move Type', placeholder: 'Signed / Loan / Benched / Released' },
    { key: 'summary', label: 'Move Summary', placeholder: 'Short context of the transfer' },
  ],
}

interface SuggestDataButtonProps {
  entityType: SubmissionEntityType
  entityId?: string | null
  entitySlug?: string | null
  entityName: string
  gameSlug?: string | null
  action?: 'update' | 'create' | 'report_error'
  baseSnapshot?: Record<string, unknown>
  locked?: boolean
  buttonLabel?: string
  variant?: 'default' | 'compact'
}

export function SuggestDataButton({
  entityType,
  entityId,
  entitySlug,
  entityName,
  gameSlug,
  action = 'update',
  baseSnapshot = {},
  locked = false,
  buttonLabel,
  variant = 'default',
}: SuggestDataButtonProps) {
  const [open, setOpen] = useState(false)
  const [nameInput, setNameInput] = useState(entityName)
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    for (const f of FIELDS_BY_TYPE[entityType]) {
      const v = baseSnapshot[f.key]
      init[f.key] = v !== undefined && v !== null ? String(v) : ''
    }
    return init
  })
  const [proofUrl, setProofUrl] = useState('')
  const [note, setNote] = useState('')
  const [handle, setHandle] = useState('')
  const [contact, setContact] = useState('')
  const [websiteTrap, setWebsiteTrap] = useState('')
  const [duplicates, setDuplicates] = useState<
    { id: string; slug: string; name: string; subtitle?: string | null }[]
  >([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [trackingCode, setTrackingCode] = useState<string | null>(null)

  const effectiveAction = locked && action === 'update' ? 'report_error' : action
  const fields = FIELDS_BY_TYPE[entityType]

  useEffect(() => {
    if (!open || effectiveAction !== 'create' || entityType === 'transfer') return
    const q = nameInput.trim()
    if (q.length < 2) {
      setDuplicates([])
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/submissions?dupType=${encodeURIComponent(entityType)}&q=${encodeURIComponent(q)}`
        )
        if (res.ok) {
          const data = (await res.json()) as {
            matches?: { id: string; slug: string; name: string; subtitle?: string | null }[]
          }
          setDuplicates(data.matches ?? [])
        }
      } catch {
        // ignore network errors during live check
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [open, effectiveAction, entityType, nameInput])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const proposedChanges: Record<string, unknown> = {}
    for (const f of fields) {
      const nextVal = (values[f.key] ?? '').trim()
      const baseVal =
        baseSnapshot[f.key] !== undefined && baseSnapshot[f.key] !== null
          ? String(baseSnapshot[f.key]).trim()
          : ''
      if (nextVal && nextVal !== baseVal) {
        proposedChanges[f.key] =
          f.type === 'number' && !Number.isNaN(Number(nextVal))
            ? Number(nextVal)
            : nextVal
      }
    }

    if (effectiveAction === 'create' && Object.keys(proposedChanges).length === 0) {
      proposedChanges.requestedEntity = nameInput.trim()
    }

    if (Object.keys(proposedChanges).length === 0 && !note.trim()) {
      setError('Please change at least one field or describe the update in Notes.')
      return
    }

    if (Object.keys(proposedChanges).length === 0 && note.trim()) {
      proposedChanges.correctionNote = note.trim()
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityType,
          entityId: entityId ?? null,
          entitySlug: entitySlug ?? null,
          entityName: nameInput.trim() || entityName,
          gameSlug: gameSlug ?? null,
          action: effectiveAction,
          baseSnapshot,
          proposedChanges,
          proofUrl: proofUrl.trim(),
          note: note.trim() || null,
          submitterHandle: handle.trim(),
          submitterContact: contact.trim() || null,
          websiteTrap,
        }),
      })
      const data = (await res.json()) as {
        error?: string
        submission?: { trackingCode: string }
      }
      if (!res.ok) {
        setError(data.error ?? 'Failed to submit. Please check your inputs.')
        return
      }
      setTrackingCode(data.submission?.trackingCode ?? 'ET-SUBMITTED')
    } catch {
      setError('Network error while submitting. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const label =
    buttonLabel ??
    (effectiveAction === 'create'
      ? `Submit Missing ${entityType}`
      : locked
        ? 'Report Data Error'
        : 'Suggest Edit / Add Missing Info')

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setTrackingCode(null)
          setError(null)
          setOpen(true)
        }}
        className={
          variant === 'compact'
            ? 'inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-[#C4A8FF] transition hover:border-[#8E5CF6] hover:bg-[#5B2FA3] hover:text-white'
            : 'inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.06] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:border-[#8E5CF6] hover:bg-[#15151A]'
        }
      >
        {effectiveAction === 'create' ? (
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{label}</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
          <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#111115] p-6 text-white shadow-2xl backdrop-blur-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <span className="font-mono text-[10px] font-bold tracking-widest text-[#C4A8FF] uppercase">
                  Community Data Submission
                </span>
                <h2 className="mt-0.5 font-heading text-xl font-extrabold text-white">
                  {effectiveAction === 'create'
                    ? `Submit Missing ${entityType}`
                    : locked
                      ? `Report Correction: ${entityName}`
                      : `Suggest Edit: ${entityName}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close modal"
                className="rounded-xl p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {trackingCode ? (
              <div className="space-y-4 py-6 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
                <div>
                  <h3 className="font-heading text-xl font-extrabold text-white">
                    Submission Received!
                  </h3>
                  <p className="mt-1 text-sm text-white/70">
                    Your edit is in the CMS Review Queue. Save your tracking code:
                  </p>
                  <p className="mx-auto mt-3 inline-block rounded-xl border border-[#C4B5FD]/30 bg-[#15151A] px-5 py-2.5 font-mono text-lg font-extrabold text-[#C4A8FF]">
                    {trackingCode}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link
                    href={`/submit?code=${encodeURIComponent(trackingCode)}`}
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B2FA3] px-4 py-2 text-xs font-bold text-white hover:bg-[#6E3BC2]"
                  >
                    Track Status
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.05] px-4 py-2 text-xs font-bold text-white hover:bg-white/10"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="mt-4 space-y-4">
                {effectiveAction === 'create' && (
                  <div>
                    <label className="mb-1 block text-xs font-bold text-white/80">
                      Name / IGN *
                    </label>
                    <input
                      type="text"
                      required
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder={`Enter ${entityType} name`}
                      className="w-full rounded-xl border border-white/[0.08] bg-[#15151A] px-3.5 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
                    />
                    {duplicates.length > 0 && (
                      <div className="mt-2 rounded-xl border border-amber-400/35 bg-amber-500/15 p-3 text-xs text-amber-200">
                        <p className="flex items-center gap-1.5 font-bold">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
                          Possible existing matches found:
                        </p>
                        <ul className="mt-1 space-y-1">
                          {duplicates.map((d) => (
                            <li key={d.id}>
                              • <strong>{d.name}</strong>{' '}
                              {d.subtitle ? `(${d.subtitle})` : ''}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {fields.map((f) => (
                    <div key={f.key}>
                      <label className="mb-1 block text-xs font-bold text-white/80">
                        {f.label}
                      </label>
                      <input
                        type={f.type ?? 'text'}
                        value={values[f.key] ?? ''}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [f.key]: e.target.value }))
                        }
                        placeholder={f.placeholder}
                        className="w-full rounded-xl border border-white/[0.08] bg-[#15151A] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-white/80">
                    Official Proof URL (https://) *
                  </label>
                  <input
                    type="url"
                    required
                    value={proofUrl}
                    onChange={(e) => setProofUrl(e.target.value)}
                    placeholder="https://youtube.com/... or https://instagram.com/..."
                    className="w-full rounded-xl border border-white/[0.08] bg-[#15151A] px-3.5 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-white/55">
                    Required to prevent spam. Link an official post, Liquipedia page, or stream.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-white/80">
                      Your Handle / Name (for credit) *
                    </label>
                    <input
                      type="text"
                      required
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="@yourhandle"
                      className="w-full rounded-xl border border-white/[0.08] bg-[#15151A] px-3.5 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-white/80">
                      WhatsApp or Email (optional, private)
                    </label>
                    <input
                      type="text"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="For CMS editor invite"
                      className="w-full rounded-xl border border-white/[0.08] bg-[#15151A] px-3.5 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-white/80">
                    Notes / Context (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Anything reviewers should know..."
                    className="w-full rounded-xl border border-white/[0.08] bg-[#15151A] px-3.5 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
                  />
                </div>

                {/* Honeypot */}
                <input
                  type="text"
                  name="websiteTrap"
                  value={websiteTrap}
                  onChange={(e) => setWebsiteTrap(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  className="hidden"
                />

                {error && (
                  <p className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.05] px-4 py-2 text-xs font-bold text-white/75 hover:bg-white/10 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#6E3BC2] disabled:opacity-60"
                  >
                    {submitting ? 'Submitting...' : 'Submit for Review'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>,
          document.body
        )}
    </>
  )
}
