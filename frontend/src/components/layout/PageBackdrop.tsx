import { siteBgUrl } from '@/lib/media-url'

export function PageBackdrop({
  src,
  opacityClass = 'opacity-70',
}: {
  src: string
  opacityClass?: string
}) {
  const resolvedSrc = siteBgUrl(src)
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[#0B0814]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolvedSrc}
        alt=""
        className={`h-full w-full object-cover object-center ${opacityClass}`}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0B0814]/65 via-[#120926]/70 to-[#0B0814]/90" />
    </div>
  )
}
