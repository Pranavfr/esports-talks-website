'use client'

import { useEffect, useState } from 'react'
import { ContributorProfileEditor } from './contributor-profile-editor'

export function ProfileOnboardingModal({
  email,
  pathname,
  onAvatarLoaded,
}: {
  email: string
  pathname: string
  onAvatarLoaded?: (url: string | null) => void
}) {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<{
    avatarUrl: string | null
    bio: string | null
    socials: Record<string, string>
  } | null>(null)

  const skipKey = `et_profile_onboarding_skipped_${email.toLowerCase()}`
  const displayName = email.split('@')[0] || 'Contributor'

  useEffect(() => {
    let active = true
    const alreadySkipped = (() => {
      try {
        return localStorage.getItem(skipKey) === '1'
      } catch {
        return false
      }
    })()

    fetch('/api/profile', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((profile) => {
        if (!active || !profile) return
        const avatarUrl = typeof profile.avatarUrl === 'string' ? profile.avatarUrl : null
        const bio = typeof profile.bio === 'string' ? profile.bio : null
        const socials =
          profile.socials && typeof profile.socials === 'object'
            ? (profile.socials as Record<string, string>)
            : {}
        onAvatarLoaded?.(avatarUrl)
        const hasAnyDetail =
          Boolean(avatarUrl?.trim()) ||
          Boolean(bio?.trim()) ||
          Object.values(socials).some((v) => typeof v === 'string' && v.trim().length > 0)
        if (!hasAnyDetail && !alreadySkipped && pathname !== '/profile') {
          setData({ avatarUrl, bio, socials })
          setOpen(true)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
    // Only check once on shell mount per email
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email])

  const handleSkip = () => {
    try {
      localStorage.setItem(skipKey, '1')
    } catch {
      /* ignore */
    }
    setOpen(false)
  }

  if (!open || !data) return null

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl shadow-2xl">
        <ContributorProfileEditor
          displayName={displayName}
          initialAvatarUrl={data.avatarUrl}
          initialBio={data.bio}
          initialSocials={data.socials}
          isOnboarding
          onSaved={() => {
            try {
              localStorage.setItem(skipKey, '1')
            } catch {
              /* ignore */
            }
            setOpen(false)
          }}
          onSkip={handleSkip}
        />
      </div>
    </div>
  )
}
