import { NextRequest, NextResponse } from 'next/server'
import {
  getPredictorProfile,
  loginPredictor,
  PREDICTOR_COOKIE_NAME,
  registerPredictor,
  verifyPredictorToken,
} from '@esportstalks/backend'

export async function GET(request: NextRequest) {
  const token = request.cookies.get(PREDICTOR_COOKIE_NAME)?.value
  const userId = verifyPredictorToken(token)
  if (!userId) {
    return NextResponse.json({ user: null, transactions: [], redeemRequests: [] })
  }
  const profile = await getPredictorProfile(userId)
  if (!profile) {
    return NextResponse.json({ user: null, transactions: [], redeemRequests: [] })
  }
  return NextResponse.json(profile)
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      action?: 'register' | 'login' | 'logout'
      username?: string
      name?: string
      email?: string
      identifier?: string
      password?: string
      acceptedTerms?: boolean
    }

    if (body.action === 'logout') {
      const res = NextResponse.json({ ok: true })
      res.cookies.delete(PREDICTOR_COOKIE_NAME)
      return res
    }

    if (body.action === 'register') {
      const result = await registerPredictor({
        username: body.username ?? '',
        name: body.name ?? '',
        email: body.email ?? '',
        password: body.password ?? '',
        acceptedTerms: Boolean(body.acceptedTerms),
      })
      const res = NextResponse.json({ ok: true, user: result.user })
      res.cookies.set(PREDICTOR_COOKIE_NAME, result.token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      })
      return res
    }

    if (body.action === 'login') {
      const result = await loginPredictor({
        identifier: body.identifier ?? '',
        password: body.password ?? '',
      })
      const res = NextResponse.json({ ok: true, user: result.user })
      res.cookies.set(PREDICTOR_COOKIE_NAME, result.token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      })
      return res
    }

    return NextResponse.json({ error: 'Invalid auth action' }, { status: 400 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Authentication failed'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
