export function PageSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div className="mx-auto max-w-[1240px] animate-pulse px-4 py-8 sm:px-6">
      <div className="h-4 w-40 rounded bg-white/10" />
      <div className="mt-4 h-9 w-72 rounded-xl bg-white/10" />
      <div className="mt-2 h-4 w-96 max-w-full rounded bg-white/5" />

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, i) => (
          <div
            key={i}
            className="h-56 rounded-2xl border border-white/10 bg-[#0B0814]/70 p-5"
          >
            <div className="h-28 rounded-xl bg-white/10" />
            <div className="mt-4 h-5 w-3/4 rounded bg-white/10" />
            <div className="mt-2 h-4 w-1/2 rounded bg-white/5" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function WikiSkeleton() {
  return (
    <div className="mx-auto max-w-[1240px] animate-pulse px-4 py-8 sm:px-6">
      <div className="h-4 w-48 rounded bg-white/10" />
      <div className="mt-4 h-10 w-64 rounded-xl bg-white/10" />
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[200px_minmax(0,1fr)_320px]">
        <div className="hidden h-56 rounded-2xl bg-white/10 lg:block" />
        <div className="space-y-5">
          <div className="h-24 rounded-2xl bg-white/10" />
          <div className="h-64 rounded-2xl border border-white/10 bg-[#0B0814]/70" />
          <div className="h-64 rounded-2xl border border-white/10 bg-[#0B0814]/70" />
        </div>
        <div className="h-96 rounded-2xl border border-white/10 bg-[#0B0814]/70" />
      </div>
    </div>
  )
}
