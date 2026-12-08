export default function CmsLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-3 w-32 rounded bg-[#2A2244]" />
        <div className="h-8 w-64 rounded-lg bg-[#2A2244]" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 rounded-xl border border-[#3B315E] bg-[#130F21] p-4"
          >
            <div className="h-3 w-16 rounded bg-[#231B3B]" />
            <div className="mt-3 h-7 w-12 rounded bg-[#231B3B]" />
          </div>
        ))}
      </div>
      <div className="h-80 rounded-xl border border-[#3B315E] bg-[#130F21] p-6">
        <div className="h-5 w-48 rounded bg-[#231B3B]" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-12 rounded-lg bg-[#1A142D]" />
          ))}
        </div>
      </div>
    </div>
  )
}
