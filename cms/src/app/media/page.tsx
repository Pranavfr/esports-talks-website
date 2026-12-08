import { redirect } from 'next/navigation'
import {
  getMediaStorageProvider,
  listMediaAssets,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { MediaAssetCard, MediaUploader } from '@/components/media-uploader'

export const dynamic = 'force-dynamic'

export default async function CmsMediaPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const assets = await listMediaAssets()
  const provider = getMediaStorageProvider()
  const providerLabel =
    provider === 'r2'
      ? `Cloudflare R2 · ${process.env.R2_BUCKET_NAME ?? 'esport-talk'}`
      : 'R2 not configured'

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C5575]">
              Content / Media Library
            </p>
            <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#1A1233]">
              Media Library
            </h1>
            <p className="mt-1 text-sm text-[#5C5575]">
              Upload logos, podcast thumbnails, player portraits, and article
              covers to Cloudflare R2.
            </p>
          </div>
          <span
            className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold ${
              provider === 'r2'
                ? 'bg-[#DDF3E8] text-[#12694A]'
                : 'bg-[#FBE0E4] text-[#B3223A]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                provider === 'r2' ? 'bg-[#12694A]' : 'bg-[#B3223A]'
              }`}
            />
            {providerLabel}
          </span>
        </div>

        <MediaUploader />

        {assets.length === 0 ? (
          <div className="rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-10 text-center text-sm text-[#5C5575]">
            No media assets uploaded yet. Select an image above to upload to
            Cloudflare R2.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map((asset) => (
              <MediaAssetCard key={asset.id} asset={asset} />
            ))}
          </div>
        )}
      </div>
    </>
  )
}
