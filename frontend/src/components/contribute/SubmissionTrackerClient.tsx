'use client'

import { useState } from 'react'
import { Search, CheckCircle2, Clock, XCircle, ExternalLink } from 'lucide-react'

interface TrackedSubmission {
  trackingCode: string
  entityType: string
  entityName: string
  action: string
  status: string
  reviewNote: string | null
  proofUrl: string
  submitterHandle: string
  createdAt: string
  reviewedAt: string | null
}

export function SubmissionTrackerClient({
  initialCode = '',
}: {
  initialCode?: string
}) {
  const [code, setCode] = useState(initialCode)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<TrackedSubmission | null>(null)

  async function onLookup(e: React.FormEvent) {
    e.preventDefault()
    const clean = code.trim()
    if (!clean) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const res = await fetch(`/api/submissions?code=${encodeURIComponent(clean)}`)
      const data = (await res.json()) as {
        error?: string
        submission?: TrackedSubmission
      }
      if (!res.ok || !data.submission) {
        setError(data.error ?? 'Tracking code not found.')
        return
      }
      setResult(data.submission)
    } catch {
      setError('Could not look up submission. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white shadow-xl backdrop-blur-xl sm:p-6">
      <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
        Live Review Queue
      </p>
      <h2 className="mt-1 font-heading text-xl font-extrabold text-white">
        Track Submission Status
      </h2>
      <p className="mt-1 text-sm text-white/70">
        Enter your tracking code (e.g.{' '}
        <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono font-bold text-[#C4A8FF]">
          ET-482913
        </code>
        ) to see if your edit was merged.
      </p>

      <form onSubmit={onLookup} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="ET-123456"
          className="h-11 flex-1 rounded-xl border border-white/15 bg-[#120926]/85 px-4 font-mono text-sm text-white uppercase placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#5B2FA3] px-5 text-xs font-bold text-white transition hover:bg-[#6E3BC2] disabled:opacity-60"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          {loading ? 'Checking...' : 'Check Status'}
        </button>
      </form>

      {error && (
        <p className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-200">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-5 rounded-2xl border border-white/15 bg-white/[0.04] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-xs font-bold text-[#C4A8FF]">
                {result.trackingCode} · {result.entityType.toUpperCase()} ({result.action})
              </span>
              <h3 className="mt-0.5 font-heading text-lg font-extrabold text-white">
                {result.entityName}
              </h3>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-bold uppercase ${
                result.status === 'approved'
                  ? 'border-emerald-400/35 bg-emerald-500/20 text-emerald-300'
                  : result.status === 'rejected'
                    ? 'border-rose-400/35 bg-rose-500/20 text-rose-300'
                    : 'border-amber-400/35 bg-amber-500/20 text-amber-300'
              }`}
            >
              {result.status === 'approved' && <CheckCircle2 className="h-3.5 w-3.5" />}
              {result.status === 'rejected' && <XCircle className="h-3.5 w-3.5" />}
              {result.status === 'pending' && <Clock className="h-3.5 w-3.5" />}
              {result.status}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-white/65">
            <span>
              Submitted by <strong className="text-white">@{result.submitterHandle}</strong>
            </span>
            <a
              href={result.proofUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#C4A8FF] hover:text-white hover:underline"
            >
              Proof Link
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {result.reviewNote && (
            <p className="mt-3 rounded-xl border border-white/12 bg-black/30 px-3.5 py-2.5 text-xs text-white/85">
              <strong className="text-[#C4A8FF]">Reviewer Note:</strong> {result.reviewNote}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
