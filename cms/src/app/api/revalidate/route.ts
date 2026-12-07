import { NextResponse } from 'next/server'
import { triggerFrontendRevalidate } from '@esportstalks/backend'
import { getCmsSession } from '@/lib/auth'

export async function POST() {
  const session = await getCmsSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const result = await triggerFrontendRevalidate([
    '/',
    '/news',
    '/live',
    '/pickem',
    '/bgmi',
    '/bgmi/tournaments',
    '/bgmi/rankings',
    '/bgmi/transfers',
  ])
  return NextResponse.json(result)
}
