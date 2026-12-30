import { redirect } from 'next/navigation'
import Link from 'next/link'
import { eq } from 'drizzle-orm'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import {
  adminUsers,
  getDb,
  isDatabaseConfigured,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { ContributorProfileEditor } from '@/components/contributor-profile-editor'

export const dynamic = 'force-dynamic'

export default async function CmsMyProfilePage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  let publicName: string | null = null
  let avatarUrl: string | null = null
  let bannerUrl: string | null = null
  let bio: string | null = null
  let socials: Record<string, string> = {}

  if (isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db
      .select({
        publicName: adminUsers.publicName,
        avatarUrl: adminUsers.avatarUrl,
        bannerUrl: adminUsers.bannerUrl,
        bio: adminUsers.bio,
        socials: adminUsers.socials,
      })
      .from(adminUsers)
      .where(eq(adminUsers.email, actor.email.toLowerCase()))
      .limit(1)
    publicName = row?.publicName ?? null
    avatarUrl = row?.avatarUrl ?? null
    bannerUrl = row?.bannerUrl ?? null
    bio = row?.bio ?? null
    socials = row?.socials ?? {}
  }

  const handle = actor.displayName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
            {actor.email} · {actor.role.replace(/_/g, ' ')}
          </p>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-[#A79EC2]">
            Upload your photo, add a short bio, and link your socials so fans and orgs recognize your work.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/activity"
            prefetch={false}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3.5 py-2 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            My Activity
          </Link>
          <a
            href={`https://esportstalks.com/contributors/${encodeURIComponent(handle)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B2CD9]/60 bg-[#6B2CD9]/25 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#6B2CD9]/45"
          >
            View Public Page
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <ContributorProfileEditor
        displayName={actor.displayName}
        initialPublicName={publicName}
        initialAvatarUrl={avatarUrl}
        initialBannerUrl={bannerUrl}
        initialBio={bio}
        initialSocials={socials}
      />
    </div>
  )
}
