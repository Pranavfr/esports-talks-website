import { redirect } from 'next/navigation'
import { listMediaAssets } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
import { MediaUploader } from '@/components/media-uploader'

export const dynamic = 'force-dynamic'

export default async function CmsMediaPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const assets = await listMediaAssets()

  return (
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-white">
            Media Library
          </h1>
          <p className="text-xs text-purple-200/70">
            Upload logos, banners, player photos, and article thumbnails (uses
            Supabase Storage now, or Cloudflare R2 when configured).
          </p>
        </div>

        <MediaUploader />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="rounded-2xl border border-purple-500/20 bg-[#100822] p-3 text-xs"
            >
              <img
                src={asset.url}
                alt={asset.filename}
                className="h-36 w-full rounded-xl object-cover"
              />
              <p className="mt-2 truncate font-semibold text-white">
                {asset.filename}
              </p>
              <p className="truncate font-mono text-[11px] text-purple-300/70">
                {asset.url}
              </p>
            </div>
          ))}
        </div>
      </div>
    </CmsShell>
  )
}
