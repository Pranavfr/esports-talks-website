import { redirect } from 'next/navigation'
import {
  getMediaStorageProvider,
  hasPermission,
  listMediaAssets,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { MediaLibraryBrowser } from '@/components/media-uploader'

export const dynamic = 'force-dynamic'

export default async function CmsMediaPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_media')) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm text-[#FCA5A5]">
        Access denied: your role does not allow managing the R2 Media Library.
      </div>
    )
  }

  const assets = await listMediaAssets(120)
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
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Content / Media Library
            </p>
            <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
              Media Library
            </h1>
            <p className="mt-1 text-sm text-[#A79EC2]">
              Upload logos, podcast thumbnails, player portraits, and article
              covers to Cloudflare R2.
            </p>
          </div>
          <span
            className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold ${
              provider === 'r2'
                ? 'bg-[#123828] text-[#6EE7B7]'
                : 'bg-[#3A121B] text-[#FCA5A5]'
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

        <MediaLibraryBrowser initialAssets={assets} />
      </div>
    </>
  )
}
