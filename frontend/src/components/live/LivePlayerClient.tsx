'use client'

import { useState } from 'react'
import { Radio } from 'lucide-react'
import type { LiveStreamData } from '@esportstalks/backend'
import { toEmbedUrl } from '@/lib/format'

interface LivePlayerClientProps {
  streams: LiveStreamData[]
}

export function LivePlayerClient({ streams }: LivePlayerClientProps) {
  const [selectedId, setSelectedId] = useState<string>(streams[0]?.id ?? '')
  const active = streams.find((s) => s.id === selectedId) ?? streams[0]
  if (!active) return null

  const embedUrl = toEmbedUrl(active.streamUrl, active.platform)

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_270px] lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 text-white shadow-2xl backdrop-blur-xl">
        <div className="aspect-video w-full border-b border-white/10 bg-[#120926]">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={active.title}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-white/80">
              <a
                href={active.streamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-[#5B2FA3] px-5 py-3 font-semibold text-white transition hover:bg-[#6E3BC2]"
              >
                Watch on {active.platform} →
              </a>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-rose-300 uppercase">
                <Radio className="h-3 w-3 animate-pulse" aria-hidden="true" />
                LIVE
              </span>
              <span className="rounded-full border border-[#8E5CF6]/40 bg-[#5B2FA3]/30 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#C4A8FF] uppercase">
                {active.platform}
              </span>
            </div>
            <h2 className="mt-2.5 font-heading text-lg font-extrabold text-white sm:text-xl">
              {active.title}
            </h2>
            <p className="mt-1 text-xs text-white/65">
              {active.tournamentName} · {active.channelName}
            </p>
          </div>
          <a
            href={active.streamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-bold text-white transition hover:border-[#8E5CF6] hover:bg-[#5B2FA3]/40"
          >
            Open on {active.platform} ↗
          </a>
        </div>
      </div>

      <aside
        aria-label="Now streaming"
        className="rounded-3xl border border-white/15 bg-[#0B0814]/80 p-4 text-white shadow-xl backdrop-blur-xl sm:p-5"
      >
        <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
          Channels
        </p>
        <h2 className="mb-3 mt-1 font-heading text-base font-bold text-white">
          Now Streaming
        </h2>
        <ul className="space-y-2">
          {streams.map((s) => {
            const isSelected = s.id === active.id
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[44px] w-full flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-[#8E5CF6] bg-[#5B2FA3]/30'
                      : 'border-white/12 bg-white/[0.04] hover:border-[#8E5CF6]/60 hover:bg-white/[0.08]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="truncate font-heading text-sm font-bold text-white">
                      {s.title}
                    </span>
                    <span className="shrink-0 rounded-full border border-[#8E5CF6]/35 bg-[#5B2FA3]/25 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#C4A8FF] uppercase">
                      {s.platform}
                    </span>
                  </div>
                  <span className="mt-1 truncate text-xs text-white/60">
                    {s.channelName}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </aside>
    </div>
  )
}
