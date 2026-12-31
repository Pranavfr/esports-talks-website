'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { CmsShell } from '@/components/cms-shell'

export function CmsLayoutFrame({
  actor,
  siteUrl = 'http://localhost:3000',
  children,
}: {
  actor: {
    email: string
    role?: string
    permissions?: string[]
    requireApproval?: boolean
    mustSetup2fa?: boolean
  } | null
  siteUrl?: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()

  const needsRedirect = Boolean(
    actor?.mustSetup2fa && pathname !== '/profile' && pathname !== '/login'
  )

  useEffect(() => {
    if (needsRedirect) {
      router.replace('/profile')
    }
  }, [needsRedirect, router])

  if (!actor || pathname === '/login') {
    return <>{children}</>
  }

  return (
    <CmsShell
      email={actor.email}
      role={actor.role}
      permissions={actor.permissions}
      requireApproval={actor.requireApproval}
      siteUrl={siteUrl}
    >
      {actor.mustSetup2fa && (
        <div className="mb-4 rounded-xl border border-amber-500/50 bg-amber-500/15 px-4 py-3 text-xs font-semibold text-amber-100">
          Two-Factor Authentication (2FA) is mandatory for Super Admin accounts. Please enable Authenticator 2FA below to unlock the rest of the CMS.
        </div>
      )}
      {needsRedirect ? null : children}
    </CmsShell>
  )
}
