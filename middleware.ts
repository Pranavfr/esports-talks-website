import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Temporarily hides all legacy pages during the v2.0 revamp by rewriting
 * every non-asset/non-API page request to the revamp landing screen at `/`.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow root, API routes, Next internals, and static files in public/
  if (
    pathname === '/' ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  ) {
    return NextResponse.next()
  }

  const url = request.nextUrl.clone()
  url.pathname = '/'
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
}
