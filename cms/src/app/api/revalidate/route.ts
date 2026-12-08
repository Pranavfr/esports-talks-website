import { NextResponse } from 'next/server'
import { triggerFrontendRevalidate } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST() {
  const actor = await getCmsActor()
  if (!actor) {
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
