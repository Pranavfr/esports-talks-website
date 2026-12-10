import { NextResponse, type NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  if (process.env.REVAMP_ONLY_MODE !== 'true') {
    return NextResponse.next()
  }

  const { pathname } = request.nextUrl

  if (
    pathname === '/revamp' ||
    pathname === '/contribute' ||
    pathname.startsWith('/contribute/') ||
    pathname === '/api/contribute' ||
    pathname === '/api/revalidate' ||
    pathname.startsWith('/_next') ||
    pathname === '/favicon.ico' ||
    pathname === '/esportstalks-mark.jpg' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml'
  ) {
    return NextResponse.next()
  }

  const url = request.nextUrl.clone()
  url.pathname = '/revamp'
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
