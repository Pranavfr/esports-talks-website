export default function RootLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading content">
      <div className="h-44 animate-pulse rounded-[14px] border border-[#232B3D] bg-[#141925]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-40 animate-pulse rounded-[14px] border border-[#232B3D] bg-[#141925]" />
        <div className="h-40 animate-pulse rounded-[14px] border border-[#232B3D] bg-[#141925]" />
        <div className="h-40 animate-pulse rounded-[14px] border border-[#232B3D] bg-[#141925]" />
      </div>
    </div>
  )
}
