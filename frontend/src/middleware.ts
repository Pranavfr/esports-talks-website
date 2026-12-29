import { NextRequest, NextResponse } from 'next/server'

const BLOCKED_BOT_RE =
  /(python-requests|python-urllib|aiohttp|scrapy|curl\/|wget\/|httrack|go-http-client|libwww-perl|mj12bot|ahrefsbot|semrushbot|dotbot|bytespider|gptbot|ccbot|claudebot|anthropic-ai|google-extended|omgili|diffbot|dataforseobot|petalbot|yandexbot|sogou)/i

interface RateBucket {
  count: number
  resetAt: number
}

const RATE_WINDOW_MS = 60_000
const PAGE_LIMIT = 240
const API_LIMIT = 60
const rateStore = new Map<string, RateBucket>()

function getClientIp(request: NextRequest): string {
  const vercelFwd = request.headers.get('x-vercel-forwarded-for')
  if (vercelFwd) return vercelFwd.split(',')[0]?.trim() || 'unknown'
  const realIp = request.headers.get('x-real-ip')
  if (realIp) return realIp.trim()
  const fwd = request.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0]?.trim() || 'unknown'
  return 'unknown'
}

function checkRateLimit(key: string, limit: number): { allowed: boolean; retryAfter: number } {
  const now = Date.now()
  if (rateStore.size > 5000) {
    for (const [k, v] of rateStore) {
      if (v.resetAt <= now) rateStore.delete(k)
    }
  }
  const existing = rateStore.get(key)
  if (!existing || existing.resetAt <= now) {
    rateStore.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS })
    return { allowed: true, retryAfter: 0 }
  }
  existing.count += 1
  if (existing.count > limit) {
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    }
  }
  return { allowed: true, retryAfter: 0 }
}

function applySecurityHeaders(res: NextResponse, isApi: boolean): NextResponse {
  res.headers.set('X-Content-Type-Options', 'nosniff')
  res.headers.set('X-Frame-Options', 'SAMEORIGIN')
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  if (isApi) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
  }
  return res
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isStaticAsset = /\.(png|jpg|jpeg|svg|webp|ico|css|js|woff2?|xml|txt)$/i.test(pathname)
  const isApi = pathname.startsWith('/api/')
  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch' ||
    request.headers.get('rsc') === '1'

  if (
    !isStaticAsset &&
    !pathname.startsWith('/_next/') &&
    !pathname.startsWith('/api/ai/') &&
    (!isPrefetch || isApi)
  ) {
    const ua = request.headers.get('user-agent') || ''
    if (BLOCKED_BOT_RE.test(ua)) {
      return applySecurityHeaders(
        new NextResponse(
          'Access denied: Automated scraping and bulk data harvesting are strictly prohibited on EsportsTalks.',
          { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
        ),
        isApi
      )
    }

    const isRevalidate = pathname.startsWith('/api/revalidate')
    if (!isRevalidate) {
      const ip = getClientIp(request)
      const bucketKey = `${isApi ? 'api' : 'page'}:${ip}`
      const { allowed, retryAfter } = checkRateLimit(
        bucketKey,
        isApi ? API_LIMIT : PAGE_LIMIT
      )
      if (!allowed) {
        return applySecurityHeaders(
          new NextResponse(
            'Too many requests. Automated scraping and continuous polling are not permitted.',
            {
              status: 429,
              headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                'Retry-After': String(retryAfter),
              },
            }
          ),
          isApi
        )
      }
    }
  }

  // Only show the /revamp placeholder on the `dev` branch preview deployment.
  // Never rewrite production (`main`) to /revamp, even if REVAMP_ONLY_MODE is set.
  const isDevBranchPreview = process.env.VERCEL_GIT_COMMIT_REF === 'dev'

  if (!isDevBranchPreview) {
    if (pathname === '/revamp' || pathname.startsWith('/revamp/')) {
      const url = request.nextUrl.clone()
      url.pathname = '/'
      return applySecurityHeaders(NextResponse.redirect(url), false)
    }
    return applySecurityHeaders(NextResponse.next(), isApi)
  }

  if (
    pathname === '/revamp' ||
    pathname === '/contribute' ||
    pathname.startsWith('/contribute/') ||
    pathname.startsWith('/api/contribute') ||
    pathname.startsWith('/api/revalidate') ||
    pathname.startsWith('/_next/') ||
    isStaticAsset
  ) {
    return applySecurityHeaders(NextResponse.next(), isApi)
  }

  const url = request.nextUrl.clone()
  url.pathname = '/revamp'
  return applySecurityHeaders(NextResponse.rewrite(url), false)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|svg|webp|ico|woff2?|css|js)$).*)',
  ],
}
