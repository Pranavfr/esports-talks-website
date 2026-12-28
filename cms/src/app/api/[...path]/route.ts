import type { NextRequest } from 'next/server'
import { isDatabaseConfigured } from '@esportstalks/backend'
import { app } from '@esportstalks/backend/api'

export const dynamic = 'force-dynamic'

async function handle(req: NextRequest) {
  isDatabaseConfigured()
  return app.fetch(req)
}

export {
  handle as GET,
  handle as POST,
  handle as PUT,
  handle as PATCH,
  handle as DELETE,
  handle as OPTIONS,
  handle as HEAD,
}
