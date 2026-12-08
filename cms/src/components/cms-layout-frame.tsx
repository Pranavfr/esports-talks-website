'use client'

import { usePathname } from 'next/navigation'
import { CmsShell } from '@/components/cms-shell'

export function CmsLayoutFrame({
  actor,
  children,
}: {
  actor: { email: string; role?: string } | null
  children: React.ReactNode
}) {
  const pathname = usePathname()

  if (!actor || pathname === '/login') {
    return <>{children}</>
  }

  return (
    <CmsShell email={actor.email} role={actor.role}>
      {children}
    </CmsShell>
  )
}
