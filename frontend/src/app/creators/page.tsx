import { getPublicCreatorsList } from '@esportstalks/backend'
import { CreatorsDirectoryClient } from '@/components/creators-directory-client'

export const revalidate = 60

export default async function CreatorsDirectoryPage() {
  const creators = await getPublicCreatorsList()

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section
        className="relative overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6 sm:p-8"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(168,85,247,0.035) 0px, rgba(168,85,247,0.035) 1px, transparent 1px, transparent 10px)',
        }}
      >
        <p className="text-[11px] font-bold uppercase tracking-widest text-purple-400">
          Creators &amp; Broadcast Talent
        </p>
        <h1 className="mt-2 font-display text-4xl font-black uppercase tracking-tight text-white sm:text-5xl">
          Creators
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-purple-200/75">
          Org-signed and independent YouTubers, streamers, coaches, analysts,
          and casters across the esports ecosystem.
        </p>
      </section>

      <CreatorsDirectoryClient creators={creators} />
    </div>
  )
}
