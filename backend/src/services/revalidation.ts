/**
 * Triggers On-Demand ISR revalidation on the public frontend whenever
 * CMS admins publish or update content.
 */
export async function triggerFrontendRevalidate(
  paths: string[] = ['/'],
  tags?: string[]
) {
  const frontendUrl = process.env.FRONTEND_URL?.replace(/\/$/, '')
  const secret = process.env.REVALIDATE_SECRET
  if (!frontendUrl || !secret) {
    return { triggered: false, reason: 'FRONTEND_URL or REVALIDATE_SECRET unset' }
  }

  try {
    const payload: { paths: string[]; tags?: string[] } = { paths }
    if (tags && tags.length > 0) {
      payload.tags = tags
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
    return { triggered: true, paths, tags: payload.tags }
  } catch (error) {
    return {
      triggered: false,
      reason: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}
