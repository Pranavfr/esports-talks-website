'use client'

import { Play, Video } from 'lucide-react'

export interface VideoEmbedItem {
  url: string
  title?: string
  caption?: string
}

function resolveVideoEmbed(url: string): {
  kind: 'direct' | 'youtube' | 'twitch' | 'kick' | 'external'
  embedUrl: string | null
  badge: string
} {
  const clean = url.trim()
  if (/\.(mp4|webm|mov|ogg)(\?.*)?$/i.test(clean)) {
    return { kind: 'direct', embedUrl: clean, badge: 'MP4 Video' }
  }

  try {
    const parsed = new URL(clean)
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase()

    // YouTube watch / shorts / live / youtu.be
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0]
      if (id) {
        return {
          kind: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${id}`,
          badge: 'YouTube',
        }
      }
    }
    if (host.endsWith('youtube.com')) {
      const v = parsed.searchParams.get('v')
      if (v) {
        return {
          kind: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${v}`,
          badge: 'YouTube',
        }
      }
      const parts = parsed.pathname.split('/').filter(Boolean)
      if ((parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'embed') && parts[1]) {
        return {
          kind: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${parts[1]}`,
          badge: 'YouTube',
        }
      }
    }

    // Kick
    if (host === 'kick.com') {
      const channel = parsed.pathname.split('/').filter(Boolean)[0]
      if (channel) {
        return {
          kind: 'kick',
          embedUrl: `https://player.kick.com/${channel}`,
          badge: 'Kick',
        }
      }
    }
  } catch {
    // fallback below
  }

  return { kind: 'external', embedUrl: null, badge: 'Video' }
}

export function VideoShowcaseGrid({
  title = 'Videos & Highlights',
  videos,
  accentColor = '#C6F135',
}: {
  title?: string
  videos: VideoEmbedItem[] | undefined | null
  accentColor?: string
}) {
  const list = Array.isArray(videos) ? videos.filter((v) => v?.url?.trim()) : []
  if (list.length === 0) return null

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#232B3D] bg-[#141925]"
            style={{ color: accentColor }}
          >
            <Video className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="font-display text-lg font-bold tracking-tight text-[#E8ECF4] sm:text-xl">
            {title}
          </h2>
        </div>
        <span className="font-mono text-xs text-[#9AA6BF]">
          {list.length} {list.length === 1 ? 'clip' : 'clips'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {list.map((item, idx) => {
          const resolved = resolveVideoEmbed(item.url)
          return (
            <div
              key={`${item.url}-${idx}`}
              className="overflow-hidden rounded-[18px] border border-[#232B3D] bg-[#141925] transition hover:border-[#3A4763]"
            >
              <div className="relative aspect-video w-full bg-[#090C11]">
                {resolved.kind === 'direct' && resolved.embedUrl ? (
                  <video
                    src={resolved.embedUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                ) : resolved.embedUrl ? (
                  <iframe
                    src={resolved.embedUrl}
                    title={item.title || `Video ${idx + 1}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    loading="lazy"
                    className="h-full w-full border-0"
                  />
                ) : (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-full w-full flex-col items-center justify-center gap-2 text-center p-4 hover:bg-[#141925]/70"
                  >
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-full border border-[#2E3A54] bg-[#141925]"
                      style={{ color: accentColor }}
                    >
                      <Play className="h-5 w-5 fill-current" />
                    </span>
                    <span className="text-xs font-semibold text-[#E8ECF4]">
                      Watch on external platform
                    </span>
                  </a>
                )}
              </div>

              {(item.title || item.caption) && (
                <div className="flex items-start justify-between gap-3 border-t border-[#232B3D] px-4 py-3">
                  <div className="min-w-0">
                    {item.title && (
                      <p className="truncate font-display text-sm font-bold text-[#E8ECF4]">
                        {item.title}
                      </p>
                    )}
                    {item.caption && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-[#9AA6BF]">
                        {item.caption}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full border border-[#232B3D] bg-[#0B0E14] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#9AA6BF]">
                    {resolved.badge}
                  </span>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
