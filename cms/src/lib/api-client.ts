export interface ParsedApiResult<T = Record<string, unknown>> {
  ok: boolean
  status: number
  data: T | null
  error: string | null
}

/**
 * Safely parses fetch responses as JSON without throwing SyntaxError when an upstream
 * proxy or stale backend returns plain-text 404 or HTML error bodies.
 */
export async function readApiJson<T = Record<string, unknown>>(
  res: Response,
  fallbackError = 'Request failed'
): Promise<ParsedApiResult<T>> {
  const raw = await res.text()
  let parsed: T | null = null
  if (raw.trim().length > 0) {
    try {
      parsed = JSON.parse(raw) as T
    } catch {
      parsed = null
    }
  }

  if (res.ok && parsed !== null) {
    return { ok: true, status: res.status, data: parsed, error: null }
  }

  if (res.ok && raw.trim().length === 0) {
    return { ok: true, status: res.status, data: {} as T, error: null }
  }

  const rawError =
    parsed && typeof parsed === 'object' && 'error' in parsed
      ? (parsed as { error?: unknown }).error
      : null
  const parsedError =
    typeof rawError === 'string' && rawError.trim().length > 0 ? rawError : null

  if (parsedError) {
    return { ok: false, status: res.status, data: parsed, error: parsedError }
  }

  if (res.status === 404 && !parsed) {
    return {
      ok: false,
      status: 404,
      data: null,
      error:
        'Backend endpoint returned 404 Not Found. Please ensure the backend service is deployed with the latest build.',
    }
  }

  const snippet = raw.replace(/\s+/g, ' ').trim().slice(0, 140)
  return {
    ok: false,
    status: res.status,
    data: parsed,
    error: snippet
      ? `${fallbackError} (HTTP ${res.status}: ${snippet})`
      : `${fallbackError} (HTTP ${res.status})`,
  }
}
