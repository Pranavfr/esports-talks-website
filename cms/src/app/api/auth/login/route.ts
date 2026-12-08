import { NextRequest, NextResponse } from 'next/server'
import { resolveAdminActorByEmail } from '@esportstalks/backend'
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

  if (!verifyAdminPassword(password)) {
    return NextResponse.json(
      { error: 'Invalid admin password' },
      { status: 401 }
    )
  }

  try {
    const actor = await resolveAdminActorByEmail(email)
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
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Account not authorized',
      },
      { status: 403 }
    )
  }
}
