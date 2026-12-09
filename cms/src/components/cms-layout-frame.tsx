'use client'

import { usePathname } from 'next/navigation'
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
  } | null
  siteUrl?: string
  children: React.ReactNode
}) {
  const pathname = usePathname()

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
      {children}
    </CmsShell>
  )
}
