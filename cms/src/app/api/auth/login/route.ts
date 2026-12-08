import { NextRequest, NextResponse } from 'next/server'
import { authenticateAdminUser } from '@esportstalks/backend'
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

  const email = (body.email ?? 'admin@esportstalks.in').trim().toLowerCase()
  const password = body.password ?? ''

  if (!email || !password) {
    return NextResponse.json(
      { error: 'Email and password are required' },
      { status: 400 }
    )
  }

  try {
    const actor = await authenticateAdminUser(
      email,
      password,
      verifyAdminPassword
    )
    const token = createSessionToken(actor.email)
    const response = NextResponse.json({
      ok: true,
      email: actor.email,
      role: actor.role,
    })
    const isHttps =
      request.headers.get('x-forwarded-proto') === 'https' ||
      request.nextUrl.protocol === 'https:'
    response.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
    return response
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Account not authorized'
    const isInvalidCreds = message.toLowerCase().includes('password')
    return NextResponse.json(
      { error: message },
      { status: isInvalidCreds ? 401 : 403 }
    )
  }
}
