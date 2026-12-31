export function PageBackdrop({
  opacityClass: _opacityClass,
}: {
  src?: string
  opacityClass?: string
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[#07060B]"
    >
      <div className="absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-[#13111C]/70 via-[#0B0B10]/40 to-transparent" />
    </div>
  )
}
