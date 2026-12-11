import { readApiJson } from '@/lib/api-client'

export interface ReturnedReviewTask {
  id: string
  submittedByEmail: string
  entityType: string
  entityId: string | null
  action: string
  payload: Record<string, unknown>
  sourceUrl: string | null
  status: string
  reviewedByEmail: string | null
  reviewNote: string | null
  createdAt: string | Date
  reviewedAt: string | Date | null
}

export function getReturnedTaskEditHref(item: {
  id: string
  entityType: string
  entityId: string | null
  action: string
  payload?: Record<string, unknown> | null
}): string {
  const q = `returnedReviewId=${encodeURIComponent(item.id)}`
  const p = item.payload ?? {}

  switch (item.entityType) {
    case 'player':
      return `/players?${q}`
    case 'org':
      return item.entityId && item.action === 'update'
        ? `/orgs/${item.entityId}?${q}`
        : `/orgs?${q}`
    case 'team':
      return typeof p.orgId === 'string' && p.orgId
        ? `/orgs/${p.orgId}?${q}`
        : '/orgs'
    case 'transfer':
      return `/transfers?${q}`
    case 'creator':
      return `/creators?${q}`
    case 'tournament':
      return item.entityId && item.action === 'update'
        ? `/tournaments/${item.entityId}?${q}`
        : `/tournaments?${q}`
    case 'game':
      return `/games?${q}`
    case 'article':
      return `/news?${q}`
    case 'codex_category':
    case 'codex_entry':
      return typeof p.gameId === 'string' && p.gameId
        ? `/codex?gameId=${encodeURIComponent(p.gameId)}&${q}`
        : `/codex?${q}`
    default:
      return '/activity?tab=returned'
  }
}

export function readReturnedReviewIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null
  return new URLSearchParams(window.location.search).get('returnedReviewId')
}

export async function fetchReturnedTaskForPage(
  expectedTypes: string[]
): Promise<ReturnedReviewTask | null> {
  const id = readReturnedReviewIdFromUrl()
  if (!id) return null
  try {
    const res = await fetch(
      `/api/activity/review-item?id=${encodeURIComponent(id)}`,
      { cache: 'no-store' }
    )
    const { ok, data } = await readApiJson<{ item?: ReturnedReviewTask }>(res)
    if (!ok || !data?.item) return null
    const item = data.item
    if (!item) return null
    if (item.status !== 'returned' && item.status !== 'rejected') return null
    if (
      expectedTypes.length > 0 &&
      !expectedTypes.includes(item.entityType)
    ) {
      return null
    }
    return item
  } catch {
    return null
  }
}

export async function resubmitReturnedTask(params: {
  id: string
  payload: Record<string, unknown>
  sourceUrl?: string | null
  resubmitNote?: string | null
}): Promise<{ ok: boolean; error?: string; item?: ReturnedReviewTask }> {
  const res = await fetch('/api/activity/resubmit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: params.id,
      payload: params.payload,
      sourceUrl: params.sourceUrl ?? null,
      resubmitNote: params.resubmitNote?.trim() || null,
    }),
  })
  const { ok, data, error } = await readApiJson<{
    ok?: boolean
    error?: string
    item?: ReturnedReviewTask
  }>(res, 'Failed to resubmit returned task')
  if (!ok || !data?.item) {
    return {
      ok: false,
      error: error ?? 'Failed to resubmit returned task',
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('cms-notifications-refresh'))
  }
  return { ok: true, item: data.item }
}

export function clearReturnedReviewQueryParam() {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  if (!url.searchParams.has('returnedReviewId')) return
  url.searchParams.delete('returnedReviewId')
  const next = url.pathname + (url.searchParams.toString() ? `?${url.searchParams.toString()}` : '')
  window.history.replaceState({}, '', next)
}
