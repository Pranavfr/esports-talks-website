import { NextRequest, NextResponse } from 'next/server'

export function middleware(request: NextRequest) {
  const isDevBranchPreview = process.env.VERCEL_GIT_COMMIT_REF === 'dev'
  const isRevampMode = process.env.REVAMP_ONLY_MODE === 'true'

  if (!isDevBranchPreview && !isRevampMode) {
    const { pathname } = request.nextUrl
    if (pathname === '/revamp' || pathname.startsWith('/revamp/')) {
      const url = request.nextUrl.clone()
      url.pathname = '/'
      return NextResponse.redirect(url)
    }
    return NextResponse.next()
  }

  const { pathname } = request.nextUrl
  if (
    pathname === '/revamp' ||
    pathname === '/contribute' ||
    pathname.startsWith('/contribute/') ||
    pathname.startsWith('/api/contribute') ||
    pathname.startsWith('/api/revalidate') ||
    pathname.startsWith('/_next/') ||
    /\.(png|jpg|jpeg|svg|webp|ico|css|js|woff2?)$/i.test(pathname)
  ) {
    return NextResponse.next()
  }

  const url = request.nextUrl.clone()
  url.pathname = '/revamp'
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
}
