import Link from 'next/link'
import { getLiveStreamsList } from '@esportstalks/backend'
import { Radio, ExternalLink } from 'lucide-react'

export const revalidate = 30

export default async function LiveCenterPage() {
  const streams = await getLiveStreamsList()
  const totalViewers = streams.reduce((sum, s) => sum + s.currentViewers, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-400">
            <Radio className="h-4 w-4 animate-pulse" />
            Live Command Center
          </div>
          <h1 className="mt-1 font-display text-3xl font-black text-white">
            Live Streams &amp; Viewership
          </h1>
        </div>
        <div className="rounded-2xl border border-purple-500/25 bg-[#0E071D] px-5 py-3 text-right">
          <p className="text-[11px] font-bold uppercase tracking-wider text-purple-300/70">
            Concurrent Viewers Tracked
          </p>
          <p className="font-mono text-2xl font-black text-white">
            {totalViewers.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {streams.map((s) => (
          <div
            key={s.id}
            className="flex flex-col justify-between rounded-2xl border border-purple-500/20 bg-[#0E071D] p-5"
          >
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="rounded bg-purple-600/30 px-2 py-0.5 font-bold uppercase text-purple-200">
                  {s.platform}
                </span>
                <span className="font-mono font-bold text-emerald-400">
                  {s.currentViewers.toLocaleString('en-IN')} live · Peak{' '}
                  {s.peakViewers.toLocaleString('en-IN')}
                </span>
              </div>
              <h2 className="mt-3 font-display text-lg font-bold text-white">
                {s.title}
              </h2>
              <p className="mt-1 text-xs text-purple-200/70">
                {s.channelName} · {s.tournamentName}
              </p>
            </div>
            <Link
              href={s.streamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-purple-300 hover:text-white"
            >
              Watch Official Broadcast <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}
