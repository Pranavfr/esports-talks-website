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
    <section className="et-card p-6">
      <h2 className="font-heading text-xl font-extrabold text-[#190D33]">
        Track Submission Status
      </h2>
      <p className="mt-1 text-sm text-[#5B5373]">
        Enter your tracking code (e.g. <code className="font-mono font-bold text-[#5B2FA3]">ET-482913</code>) to see if your edit was merged.
      </p>

      <form onSubmit={onLookup} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="ET-123456"
          className="flex-1 rounded-xl border border-[#D8CEF0] px-4 py-2.5 font-mono text-sm uppercase focus:border-[#5B2FA3] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#190D33] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#5B2FA3] disabled:opacity-60"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          {loading ? 'Checking...' : 'Check Status'}
        </button>
      </form>

      {error && (
        <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-5 rounded-2xl border border-[#E2DAF2] bg-[#FAF8FE] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-xs font-bold text-[#5B2FA3]">
                {result.trackingCode} · {result.entityType.toUpperCase()} ({result.action})
              </span>
              <h3 className="mt-0.5 font-heading text-lg font-extrabold text-[#190D33]">
                {result.entityName}
              </h3>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold uppercase ${
                result.status === 'approved'
                  ? 'bg-emerald-100 text-emerald-800'
                  : result.status === 'rejected'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-800'
              }`}
            >
              {result.status === 'approved' && <CheckCircle2 className="h-3.5 w-3.5" />}
              {result.status === 'rejected' && <XCircle className="h-3.5 w-3.5" />}
              {result.status === 'pending' && <Clock className="h-3.5 w-3.5" />}
              {result.status}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#5B5373]">
            <span>
              Submitted by <strong className="text-[#190D33]">@{result.submitterHandle}</strong>
            </span>
            <a
              href={result.proofUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#5B2FA3] hover:underline"
            >
              Proof Link
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {result.reviewNote && (
            <p className="mt-3 rounded-xl border border-[#E2DAF2] bg-white px-3.5 py-2 text-xs text-[#190D33]">
              <strong>Reviewer Note:</strong> {result.reviewNote}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
