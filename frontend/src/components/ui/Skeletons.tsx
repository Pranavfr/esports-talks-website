export function PageSkeleton({ cards = 8 }: { cards?: number }) {
  return (
    <div className="mx-auto w-full max-w-[1600px] animate-pulse px-3.5 py-6 sm:px-6 lg:px-8">
      <div className="h-3.5 w-36 rounded bg-white/[0.06]" />
      <div className="mt-4 h-9 w-72 max-w-full rounded-xl bg-white/[0.08]" />
      <div className="mt-2 h-4 w-96 max-w-full rounded bg-white/[0.05]" />

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: cards }).map((_, i) => (
          <div
            key={i}
            className="h-56 rounded-2xl border border-white/[0.07] bg-[#111115] p-4"
          >
            <div className="h-28 rounded-xl bg-[#15151A]" />
            <div className="mt-4 h-4 w-3/4 rounded bg-white/[0.08]" />
            <div className="mt-2 h-3.5 w-1/2 rounded bg-white/[0.05]" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function WikiSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1600px] animate-pulse px-3.5 py-6 sm:px-6 lg:px-8">
      <div className="h-3.5 w-44 rounded bg-white/[0.06]" />
      <div className="mt-4 h-10 w-64 max-w-full rounded-xl bg-white/[0.08]" />
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[200px_minmax(0,1fr)_320px]">
        <div className="hidden h-56 rounded-2xl border border-white/[0.07] bg-[#111115] lg:block" />
        <div className="space-y-4">
          <div className="h-24 rounded-2xl border border-white/[0.07] bg-[#111115]" />
          <div className="h-64 rounded-2xl border border-white/[0.07] bg-[#111115]" />
          <div className="h-64 rounded-2xl border border-white/[0.07] bg-[#111115]" />
        </div>
        <div className="h-96 rounded-2xl border border-white/[0.07] bg-[#111115]" />
      </div>
    </div>
  )
}
