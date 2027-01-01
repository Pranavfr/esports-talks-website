'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, GitMerge, RefreshCw, ShieldCheck } from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'

type EntityType = 'org' | 'player' | 'creator'

interface AuditEntity {
  entityType: EntityType
  entityId: string
  label: string
  slug: string
}

interface SocialMatch {
  platform: string
  normalizedAccount: string
  first: AuditEntity
  second: AuditEntity
}

export function SocialIdentityAuditButton({ scope }: { scope: EntityType }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [merging, setMerging] = useState<string | null>(null)
  const [matches, setMatches] = useState<SocialMatch[]>([])
  const [total, setTotal] = useState(0)
  const [truncated, setTruncated] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function runAudit() {
    setLoading(true)
    setError(null)
    setMessage(null)
    setMatches([])
    setTotal(0)
    setTruncated(false)
    try {
      const response = await fetch(
        `/api/social-identity/audit?scope=${scope}`,
        { cache: 'no-store' }
      )
      const data = (await response.json()) as {
        error?: string
        matches?: SocialMatch[]
        total?: number
        truncated?: boolean
      }
      if (!response.ok) throw new Error(data.error || 'Audit failed')
      setMatches(data.matches ?? [])
      setTotal(data.total ?? 0)
      setTruncated(Boolean(data.truncated))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audit failed')
    } finally {
      setLoading(false)
    }
  }

  async function mergeInto(primary: AuditEntity, duplicate: AuditEntity) {
    const key = `${primary.entityId}:${duplicate.entityId}`
    if (
      !window.confirm(
        `Merge ${duplicate.label} into ${primary.label}? The duplicate will be archived and its linked records will be reassigned. This cannot be automatically undone.`
      )
    ) {
      return
    }

    setMerging(key)
    setError(null)
    setMessage(null)
    try {
      const response = await fetch('/api/social-identity/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityType: primary.entityType,
          primaryId: primary.entityId,
          duplicateId: duplicate.entityId,
          confirmed: true,
        }),
      })
      const data = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(data.error || 'Merge failed')
      await runAudit()
      setMessage(`${duplicate.label} was merged into ${primary.label}.`)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Merge failed')
    } finally {
      setMerging(null)
    }
  }

  function entityHref(entity: AuditEntity) {
    if (entity.entityType === 'org') return `/orgs/${entity.entityId}`
    if (entity.entityType === 'player') return `/players/${entity.entityId}`
    return '/creators'
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true)
          void runAudit()
        }}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 text-xs font-semibold text-amber-100 hover:bg-amber-400/15"
      >
        <ShieldCheck className="h-4 w-4" />
        Social identity audit
      </button>

      <ModalDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Social identity audit"
        subtitle="Exact normalized social-account matches across active organizations, players, and creators."
        maxWidth="max-w-4xl"
        footer={
          <>
            <p className="mr-auto text-xs text-slate-400">
              Read-only scan. Only a Super Admin can confirm a same-type merge.
            </p>
            <button
              type="button"
              onClick={() => void runAudit()}
              disabled={loading}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-semibold text-slate-200 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Run again
            </button>
          </>
        }
      >
        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
            {error}
          </div>
        )}
        {message && (
          <div role="status" className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
            {message}
          </div>
        )}
        {loading ? (
          <p className="py-8 text-center text-sm text-slate-400">Scanning active profiles…</p>
        ) : error ? null : matches.length === 0 ? (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-6 text-center">
            <ShieldCheck className="mx-auto h-7 w-7 text-emerald-300" />
            <p className="mt-2 text-sm font-semibold text-emerald-100">
              No matching social accounts found for this section.
            </p>
          </div>
        ) : (
          <>
            <p className="mb-3 text-xs text-slate-400">
              {total} match{total === 1 ? '' : 'es'} found
              {truncated ? ' (showing the first 500 results)' : ''}.
            </p>
            <div className="space-y-3">
              {matches.map((match, index) => {
                const sameType = match.first.entityType === match.second.entityType
                const pairKey = `${match.first.entityId}:${match.second.entityId}`
                return (
                  <article
                    key={`${match.platform}:${match.normalizedAccount}:${pairKey}:${index}`}
                    className="rounded-xl border border-white/10 bg-[#111118] p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-300" />
                      <span className="text-xs font-bold uppercase text-amber-100">
                        {match.platform} account match
                      </span>
                      <span className="rounded border border-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                        {sameType ? `${match.first.entityType} ↔ ${match.second.entityType}` : 'Cross-type identity flag'}
                      </span>
                    </div>
                    <p className="mb-3 break-all font-mono text-[11px] text-slate-400">
                      {match.normalizedAccount}
                    </p>
                    <div className="grid gap-3 md:grid-cols-2">
                      {[match.first, match.second].map((entity) => (
                        <div key={`${entity.entityType}:${entity.entityId}`} className="rounded-lg border border-white/5 bg-black/20 p-3">
                          <p className="text-[10px] uppercase text-slate-500">{entity.entityType}</p>
                          <a href={entityHref(entity)} className="mt-1 block text-sm font-semibold text-white hover:text-violet-200">
                            {entity.label}
                          </a>
                          <p className="mt-1 break-all font-mono text-[10px] text-slate-500">
                            {entity.entityId}
                          </p>
                        </div>
                      ))}
                    </div>
                    {sameType && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={merging !== null}
                          onClick={() => void mergeInto(match.first, match.second)}
                          className="inline-flex h-9 items-center gap-2 rounded-lg bg-violet-600 px-3 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          <GitMerge className="h-3.5 w-3.5" />
                          Keep {match.first.label}; merge other
                        </button>
                        <button
                          type="button"
                          disabled={merging !== null}
                          onClick={() => void mergeInto(match.second, match.first)}
                          className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-semibold text-slate-200 disabled:opacity-50"
                        >
                          <GitMerge className="h-3.5 w-3.5" />
                          Keep {match.second.label}; merge other
                        </button>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          </>
        )}
      </ModalDialog>
    </>
  )
}
