import type { Metadata } from 'next'
import Link from 'next/link'
import { ExternalLink, Radio } from 'lucide-react'
import { getLiveStreamsList } from '@esportstalks/backend'
import { SectionEmblemIllustration } from '@/components/esports-illustrations'
import {
  Breadcrumbs,
  Card,
  Chip,
  EmptyState,
  LiveBadge,
  StatCard,
} from '@/components/ui/primitives'
import { formatNumber } from '@/lib/format'

export const revalidate = 30

export const metadata: Metadata = {
  title: 'Live Broadcasts',
  description: 'Watch live esports broadcasts, official streams, and upcoming matches.',
}

function toEmbedUrl(platform: string, streamUrl: string): string | null {
  try {
    const url = new URL(streamUrl)
    const p = platform.toLowerCase()
    if (p.includes('youtube') || url.hostname.includes('youtube.com')) {
      const v = url.searchParams.get('v')
      if (v) return `https://www.youtube.com/embed/${v}`
      if (url.pathname.startsWith('/live/')) {
        const id = url.pathname.split('/')[2]
        if (id) return `https://www.youtube.com/embed/${id}`
      }
    }
    if (url.hostname === 'youtu.be') {
      const id = url.pathname.slice(1)
      if (id) return `https://www.youtube.com/embed/${id}`
    }
    if (p.includes('twitch') || url.hostname.includes('twitch.tv')) {
      const channel = url.pathname.split('/').filter(Boolean)[0]
      if (channel) {
        return `https://player.twitch.tv/?channel=${channel}&parent=localhost&parent=www.esportstalks.in`
      }
    }
    if (p.includes('kick') || url.hostname.includes('kick.com')) {
      const channel = url.pathname.split('/').filter(Boolean)[0]
      if (channel) return `https://player.kick.com/${channel}`
    }
  } catch {
    return null
  }
  return null
}

export default async function LiveCenterPage() {
  const streams = await getLiveStreamsList()
  const liveNow = streams.filter((s) => s.isLive)
  const upcomingOrOffline = streams.filter((s) => !s.isLive)
  const featured = liveNow[0] ?? null
  const otherLive = liveNow.slice(1)
  const totalViewers = liveNow.reduce((sum, s) => sum + s.currentViewers, 0)
  const featuredEmbed = featured
    ? toEmbedUrl(featured.platform, featured.streamUrl)
    : null

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Live' }]} />

      <header className="relative overflow-hidden rounded-[20px] border border-[#232B3D] bg-gradient-to-br from-[#1A1624] via-[#141925] to-[#0B0E14] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <SectionEmblemIllustration kind="creators" className="h-12 w-12 shrink-0" />
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF876C]">
                <Radio className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
                <span>Broadcast Hub · {liveNow.length} Live Now</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
                Live Streams &amp; Viewership
              </h1>
              <p className="max-w-xl text-xs text-[#9AA6BF] sm:text-sm">
                Watch official tournament broadcasts across YouTube, Twitch, Kick, and Loco.
              </p>
            </div>
          </div>

          <div className="w-full sm:w-56">
            <StatCard
              label="Live Viewers"
              value={formatNumber(totalViewers)}
              hint={`${liveNow.length} live broadcast${liveNow.length === 1 ? '' : 's'}`}
              highlight
            />
          </div>
        </div>
      </header>

      {/* Featured Live Embed */}
      {featured ? (
        <section className="space-y-4">
          <Card className="overflow-hidden">
            {featuredEmbed ? (
              <div className="aspect-video w-full bg-black">
                <iframe
                  src={featuredEmbed}
                  title={`${featured.title} (${featured.platform})`}
                  loading="lazy"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-[#0B0E14] p-6 text-center">
                <LiveBadge label="LIVE STREAM" />
                <p className="font-display text-lg font-bold text-[#E8ECF4]">
                  {featured.title}
                </p>
                <a
                  href={featured.streamUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#C6F135] px-5 text-sm font-semibold text-[#0B0E14]"
                >
                  <span>Watch on {featured.platform}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <LiveBadge />
                  <Chip>{featured.platform}</Chip>
                  {featured.isOfficial && <Chip tone="accent">Official</Chip>}
                </div>
                <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
                  {featured.title}
                </h2>
                <p className="text-xs text-[#9AA6BF]">
                  {featured.channelName}
                  {featured.tournamentName ? ` · ${featured.tournamentName}` : ''}
                </p>
              </div>
              <a
                href={featured.streamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#2A3142] bg-[#1C2333] px-4 text-xs font-semibold text-[#E8ECF4] hover:border-[#C6F135]"
              >
                <span>Open Stream</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </Card>
        </section>
      ) : (
        <EmptyState
          title="No broadcasts live right now"
          description="Check back during match hours or browse upcoming streams below."
        />
      )}

      {/* Other Live Streams */}
      {otherLive.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
            More Live Broadcasts ({otherLive.length})
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {otherLive.map((s) => (
              <Card key={s.id} hover className="flex flex-col justify-between gap-4 p-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <LiveBadge />
                      <Chip>{s.platform}</Chip>
                    </div>
                    <span className="font-mono text-xs text-[#9AA6BF]">
                      {formatNumber(s.currentViewers)} watching
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#E8ECF4]">
                    {s.title}
                  </h3>
                  <p className="text-xs text-[#9AA6BF]">
                    {s.channelName}
                    {s.tournamentName ? ` · ${s.tournamentName}` : ''}
                  </p>
                </div>
                <Link
                  href={s.streamUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#C6F135] hover:underline"
                >
                  <span>Watch Broadcast</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming / Offline Streams */}
      {upcomingOrOffline.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
            Scheduled &amp; Offline Channels ({upcomingOrOffline.length})
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {upcomingOrOffline.map((s) => (
              <Card key={s.id} className="flex flex-col justify-between gap-3 p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Chip>{s.platform}</Chip>
                    <span className="font-mono text-xs text-[#9AA6BF]">
                      Peak {formatNumber(s.peakViewers)}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-[#E8ECF4]">
                    {s.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#9AA6BF]">
                    {s.channelName}
                    {s.tournamentName ? ` · ${s.tournamentName}` : ''}
                  </p>
                </div>
                <a
                  href={s.streamUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#9AA6BF] hover:text-[#E8ECF4]"
                >
                  <span>Channel Link</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
