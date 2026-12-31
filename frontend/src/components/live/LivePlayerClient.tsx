'use client'

import { useState } from 'react'
import { ExternalLink, Radio, Tv } from 'lucide-react'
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
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] border-t-emerald-400 bg-[#111115] text-white">
        <div className="aspect-video w-full border-b border-white/[0.08] bg-[#0B0B10]">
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
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-[#D4D4D8]">
              <a
                href={active.streamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-5 py-3 font-mono text-xs font-bold text-emerald-300 uppercase transition hover:bg-emerald-500/25"
              >
                Watch on {active.platform}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FF5A52]/35 bg-[#3C1E21] px-2.5 py-0.5 font-mono text-[10px] font-black text-[#FF5A52] uppercase">
                <Radio className="h-3 w-3 animate-pulse" aria-hidden="true" />
                LIVE
              </span>
              <span className="rounded-md border border-white/[0.08] bg-[#15151A] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4B5FD] uppercase">
                {active.platform}
              </span>
            </div>
            <h2 className="mt-2.5 truncate font-heading text-lg font-black tracking-tight text-white uppercase sm:text-xl">
              {active.title}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-[#9CA3AF]">
              {active.tournamentName} · {active.channelName}
            </p>
          </div>
          <a
            href={active.streamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#15151A] px-4 py-2 font-mono text-[11px] font-bold text-white uppercase transition hover:border-white/[0.25] hover:bg-white/[0.06]"
          >
            Open {active.platform}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      <aside
        aria-label="Now streaming"
        className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#15151A] px-4 py-3">
          <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-emerald-400 uppercase">
            <Tv className="h-3.5 w-3.5" aria-hidden="true" />
            Now Streaming
          </span>
          <span className="font-mono text-[10px] font-bold text-[#9CA3AF] tabular-nums">
            {streams.length} Live
          </span>
        </div>
        <ul className="space-y-2 p-3.5 sm:p-4">
          {streams.map((s) => {
            const isSelected = s.id === active.id
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[48px] w-full flex-col items-start rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? 'border-emerald-400/45 bg-emerald-500/10'
                      : 'border-white/[0.07] bg-[#0B0B10] hover:border-white/[0.2] hover:bg-[#15151A]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="truncate font-heading text-sm font-bold text-white">
                      {s.title}
                    </span>
                    <span className="shrink-0 rounded border border-white/[0.08] bg-[#15151A] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#C4B5FD] uppercase">
                      {s.platform}
                    </span>
                  </div>
                  <span className="mt-1 truncate font-mono text-[10px] text-[#9CA3AF]">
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
