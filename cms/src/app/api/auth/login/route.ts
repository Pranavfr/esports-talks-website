import { NextRequest, NextResponse } from 'next/server'
import {
  verifyAdminPassword,
  createSessionToken,
  getSessionCookieName,
} from '@/lib/auth'

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    email?: string
    password?: string
  }

  const email = (body.email ?? 'admin@esportstalks.in').trim()
  const password = body.password ?? ''

  if (!verifyAdminPassword(password)) {
    return NextResponse.json(
      { error: 'Invalid admin password' },
      { status: 401 }
    )
  }

  const token = createSessionToken(email)
  const response = NextResponse.json({ ok: true, email })
  response.cookies.set(getSessionCookieName(), token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
  return response
}
