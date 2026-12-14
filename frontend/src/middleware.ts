import { NextRequest, NextResponse } from 'next/server'

export function middleware(request: NextRequest) {
  if (process.env.REVAMP_ONLY_MODE !== 'true') {
    return NextResponse.next()
  }

  const { pathname } = request.nextUrl
  if (
    pathname === '/revamp' ||
    pathname.startsWith('/api/revalidate') ||
    pathname.startsWith('/_next/') ||
    pathname === '/logo.png' ||
    pathname === '/esportstalks-mark.jpg' ||
    pathname === '/icon.png' ||
    pathname === '/apple-icon.png' ||
    pathname === '/favicon.ico' ||
    /\.(png|jpg|jpeg|svg|webp|ico|css|js)$/i.test(pathname)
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
