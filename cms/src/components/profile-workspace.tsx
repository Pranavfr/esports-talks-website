'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  Bell,
  Lock,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react'
import { ContributorProfileEditor } from '@/components/contributor-profile-editor'
import { MyNotificationsInbox } from '@/components/my-notifications-inbox'
import { MyPermissionsPanel } from '@/components/my-permissions-panel'
import { TwoFactorPanel } from '@/components/two-factor-panel'

type ProfileTab = 'profile' | 'alerts' | 'permissions' | 'security'

export function ProfileWorkspace({
  actor,
  handle,
  roleLabel,
  roleSummary,
  effectivePermissions,
  assignedGames,
  allGames,
  initialPendingRequests,
  publicName,
  avatarUrl,
  bannerUrl,
  bio,
  pronouns,
  customStatus,
  socials,
  initialUnreadCount,
  totpEnabled,
  isGameScoped,
  mustSetup2fa,
}: {
  actor: {
    email: string
    displayName: string
    role: string
    allGamesAccess: boolean
    requireApproval: boolean
    canPublishDirectly: boolean
  }
  handle: string
  roleLabel: string
  roleSummary: string
  effectivePermissions: string[]
  assignedGames: { id: string; name: string; shortName: string }[]
  allGames: { id: string; name: string; shortName: string }[]
  initialPendingRequests: {
    id: string
    createdAt: string
    requestedPermissions: string[]
    requestedGameIds: string[]
    allGamesRequested: boolean
    reason: string | null
  }[]
  publicName: string | null
  avatarUrl: string | null
  bannerUrl: string | null
  bio: string | null
  pronouns: string | null
  customStatus: string | null
  socials: Record<string, string>
  initialUnreadCount: number
  totpEnabled: boolean
  isGameScoped: boolean
  mustSetup2fa: boolean
}) {
  const [tab, setTab] = useState<ProfileTab>(mustSetup2fa ? 'security' : 'profile')
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount)

  useEffect(() => {
    function syncUnread() {
      fetch('/api/notifications', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { unreadCount?: number } | null) => {
          if (typeof d?.unreadCount === 'number') setUnreadCount(d.unreadCount)
        })
        .catch(() => {})
    }
    window.addEventListener('cms-notifications-refresh', syncUnread)
    return () => window.removeEventListener('cms-notifications-refresh', syncUnread)
  }, [])

  const initials =
    actor.displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] ?? '')
      .join('')
      .toUpperCase() || 'ET'

  const tabs: { id: ProfileTab; label: string; icon: typeof UserCircle2; badge?: number | string }[] = [
    { id: 'profile', label: 'Public Profile', icon: UserCircle2 },
    {
      id: 'alerts',
      label: 'Alerts & Inbox',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { id: 'permissions', label: 'Role & Permissions', icon: ShieldCheck },
    {
      id: 'security',
      label: 'Security & 2FA',
      icon: Lock,
      badge: !totpEnabled && mustSetup2fa ? '!' : undefined,
    },
  ]

  return (
    <div className="space-y-5">
      {/* Compact Profile Overview Header */}
      <div className="flex flex-col gap-5 rounded-2xl border border-white/[0.08] bg-[#0F0F15] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/15 bg-[#16161F] text-lg font-extrabold text-white">
            {avatarUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={avatarUrl}
                alt={actor.displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-2xl font-bold text-white sm:text-[26px]">
                {publicName || actor.displayName}
              </h1>
              <span className="rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                {roleLabel}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-400">
              @{handle} · {actor.email}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  totpEnabled
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    totpEnabled ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {totpEnabled ? '2FA Protected' : '2FA Off'}
              </span>
              <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                {actor.requireApproval ? 'Approval Mode' : 'Direct Publish'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href="/activity"
            prefetch={false}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3.5 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.08] hover:text-white"
          >
            <Activity className="h-3.5 w-3.5" />
            My Activity
          </Link>
        </div>
      </div>

      {/* Organized Tab Bar */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#0F0F15] p-1.5">
        {tabs.map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-[#6B2CD9] text-white shadow-sm'
                  : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
              {t.badge !== undefined && (
                <span
                  className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${
                    active
                      ? 'bg-white/25 text-white'
                      : t.badge === '!'
                        ? 'bg-rose-500 text-white'
                        : 'bg-amber-500 text-black'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Active Tab Panel */}
      {tab === 'profile' && (
        <ContributorProfileEditor
          displayName={actor.displayName}
          initialPublicName={publicName}
          initialAvatarUrl={avatarUrl}
          initialBannerUrl={bannerUrl}
          initialBio={bio}
          initialPronouns={pronouns}
          initialCustomStatus={customStatus}
          initialSocials={socials}
        />
      )}

      {tab === 'alerts' && <MyNotificationsInbox />}

      {tab === 'permissions' && (
        <MyPermissionsPanel
          roleLabel={roleLabel}
          roleSummary={roleSummary}
          effectivePermissions={effectivePermissions}
          assignedGames={assignedGames}
          allGamesAccess={actor.allGamesAccess}
          isGameScoped={isGameScoped}
          requireApproval={actor.requireApproval}
          canPublishDirectly={actor.canPublishDirectly}
          allGames={allGames}
          initialPendingRequests={initialPendingRequests}
        />
      )}

      {tab === 'security' && <TwoFactorPanel />}
    </div>
  )
}
