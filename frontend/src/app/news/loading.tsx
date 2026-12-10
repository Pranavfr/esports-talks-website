export default function NewsLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading newsroom">
      <div className="h-24 animate-pulse rounded-[14px] border border-[#232B3D] bg-[#141925]" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-72 animate-pulse rounded-[14px] border border-[#232B3D] bg-[#141925]"
          />
        ))}
      </div>
    </div>
  )
}
