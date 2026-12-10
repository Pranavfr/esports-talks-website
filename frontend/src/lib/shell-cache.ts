import { cache } from 'react'
import { getPublicShellData } from '@esportstalks/backend'

export const getCachedShellData = cache(async () => {
  return getPublicShellData()
})
