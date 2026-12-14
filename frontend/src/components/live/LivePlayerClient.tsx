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
      <div className="et-card overflow-hidden">
        <div className="aspect-video w-full bg-[#1E1633]">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={active.title}
              loading="lazy"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-white/80">
              <a
                href={active.streamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-[#5B2FA3] px-5 py-3 font-semibold text-white"
              >
                Watch on {active.platform} →
              </a>
            </div>
          )}
        </div>
        <div className="p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-xs font-bold text-[#991B1B]">
              <Radio className="h-3 w-3" aria-hidden="true" />
              LIVE
            </span>
            <span className="rounded-full bg-[#EDE6FA] px-2.5 py-0.5 text-xs font-semibold text-[#5B2FA3]">
              {active.platform}
            </span>
          </div>
          <h2 className="mt-2 font-heading text-lg font-bold text-[#2A1556]">
            {active.title}
          </h2>
          <p className="mt-1 text-xs text-[#5F5875]">
            {active.tournamentName} · {active.channelName}
          </p>
        </div>
      </div>

      <aside aria-label="Now streaming" className="et-card p-4">
        <h2 className="mb-3 text-sm font-bold text-[#2A1556]">Now streaming</h2>
        <ul className="space-y-2">
          {streams.map((s) => {
            const isSelected = s.id === active.id
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[44px] w-full flex-col items-start rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? 'border-[#5B2FA3] bg-[#F3EDFC]'
                      : 'border-[#E4DCF4] bg-white hover:border-[#5B2FA3]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-[#2A1556]">
                      {s.title}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#EDE6FA] px-2 py-0.5 text-[11px] font-semibold text-[#5B2FA3]">
                      {s.platform}
                    </span>
                  </div>
                  <span className="mt-1 truncate text-xs text-[#5F5875]">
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
