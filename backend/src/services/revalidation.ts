/**
 * Triggers On-Demand ISR revalidation on the public frontend whenever
 * CMS admins publish or update content.
 */
export async function triggerFrontendRevalidate(paths: string[] = ['/']) {
  const frontendUrl = process.env.FRONTEND_URL?.replace(/\/$/, '')
  const secret = process.env.REVALIDATE_SECRET
  if (!frontendUrl || !secret) {
    return { triggered: false, reason: 'FRONTEND_URL or REVALIDATE_SECRET unset' }
  }

  try {
    const res = await fetch(`${frontendUrl}/api/revalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': secret,
      },
      body: JSON.stringify({ paths }),
    })

    if (!res.ok) {
      return { triggered: false, status: res.status }
    }
    return { triggered: true, paths }
  } catch (error) {
    return {
      triggered: false,
      reason: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}
