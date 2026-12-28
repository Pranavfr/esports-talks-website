/**
 * Triggers On-Demand ISR revalidation on the public frontend whenever
 * CMS admins publish or update content. Coalesces rapid repeat calls per
 * path/tag within a short cooldown window to avoid serverless CPU storms.
 */
const REVALIDATE_COOLDOWN_MS = 15_000
const lastRevalidateByKey = new Map<string, number>()

export async function triggerFrontendRevalidate(
  paths: string[] = ['/'],
  tags?: string[]
) {
  const frontendUrl = process.env.FRONTEND_URL?.replace(/\/$/, '')
  const secret = process.env.REVALIDATE_SECRET
  if (!frontendUrl || !secret) {
    return { triggered: false, reason: 'FRONTEND_URL or REVALIDATE_SECRET unset' }
  }

  const now = Date.now()
  if (lastRevalidateByKey.size > 500) {
    for (const [k, ts] of lastRevalidateByKey) {
      if (now - ts >= REVALIDATE_COOLDOWN_MS) lastRevalidateByKey.delete(k)
    }
  }

  const duePaths = paths.filter((p) => {
    const key = `p:${p}`
    const last = lastRevalidateByKey.get(key) ?? 0
    if (now - last < REVALIDATE_COOLDOWN_MS) return false
    lastRevalidateByKey.set(key, now)
    return true
  })

  const dueTags = (tags ?? []).filter((t) => {
    const key = `t:${t}`
    const last = lastRevalidateByKey.get(key) ?? 0
    if (now - last < REVALIDATE_COOLDOWN_MS) return false
    lastRevalidateByKey.set(key, now)
    return true
  })

  if (duePaths.length === 0 && dueTags.length === 0) {
    return { triggered: false, reason: 'debounced' }
  }

  try {
    const payload: { paths: string[]; tags?: string[] } = { paths: duePaths }
    if (dueTags.length > 0) {
      payload.tags = dueTags
    }

    const res = await fetch(`${frontendUrl}/api/revalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': secret,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    })

    if (!res.ok) {
      return { triggered: false, status: res.status }
    }
    return { triggered: true, paths: duePaths, tags: payload.tags }
  } catch (error) {
    return {
      triggered: false,
      reason: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}
