export default function CmsLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-3 w-32 rounded bg-white/[0.06]" />
        <div className="h-8 w-64 rounded-lg bg-white/[0.08]" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 rounded-2xl border border-white/[0.08] bg-[#0F0F15] p-4"
          >
            <div className="h-3 w-16 rounded bg-white/[0.06]" />
            <div className="mt-3 h-7 w-12 rounded bg-white/[0.09]" />
          </div>
        ))}
      </div>
      <div className="h-80 rounded-2xl border border-white/[0.08] bg-[#0F0F15] p-6">
        <div className="h-5 w-48 rounded bg-white/[0.08]" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-12 rounded-xl bg-white/[0.04]" />
          ))}
        </div>
      </div>
    </div>
  )
}
