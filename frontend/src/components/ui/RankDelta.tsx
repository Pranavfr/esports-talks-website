interface RankDeltaProps {
  rank: number
  previousRank?: number | null
}

export function RankDelta({ rank, previousRank }: RankDeltaProps) {
  if (previousRank == null) {
    return (
      <span className="text-xs font-medium text-slate-400">
        <span aria-hidden="true">—</span>
        <span className="sr-only">No change</span>
      </span>
    )
  }

  const diff = previousRank - rank
  if (diff > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-400">
        <span aria-hidden="true">▲</span>
        <span>{diff}</span>
        <span className="sr-only">Up {diff} places</span>
      </span>
    )
  }
  if (diff < 0) {
    const abs = Math.abs(diff)
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-rose-400">
        <span aria-hidden="true">▼</span>
        <span>{abs}</span>
        <span className="sr-only">Down {abs} places</span>
      </span>
    )
  }

  return (
    <span className="text-xs font-medium text-slate-400">
      <span aria-hidden="true">—</span>
      <span className="sr-only">Unchanged</span>
    </span>
  )
}
