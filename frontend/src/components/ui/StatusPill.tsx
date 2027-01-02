interface StatusPillProps {
  status?: string | null
  className?: string
}

const STATUS_STYLES: Record<
  string,
  { label: string; bg: string; text: string; dot?: string; border: string }
> = {
  live: {
    label: 'LIVE',
    bg: 'bg-rose-500/15',
    text: 'text-rose-400',
    dot: 'bg-rose-400 animate-pulse',
    border: 'border-rose-500/35',
  },
  active: {
    label: 'Active',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-400',
    dot: 'bg-emerald-400',
    border: 'border-emerald-500/30',
  },
  upcoming: {
    label: 'Upcoming',
    bg: 'bg-amber-500/12',
    text: 'text-amber-300',
    border: 'border-amber-400/30',
  },
  completed: {
    label: 'Completed',
    bg: 'bg-[#15151A]',
    text: 'text-zinc-400',
    border: 'border-white/[0.1]',
  },
  confirmed: {
    label: 'Confirmed',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-400',
    dot: 'bg-emerald-400',
    border: 'border-emerald-500/30',
  },
  official: {
    label: 'Confirmed',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-400',
    dot: 'bg-emerald-400',
    border: 'border-emerald-500/30',
  },
  rumour: {
    label: 'Rumour',
    bg: 'bg-amber-500/12',
    text: 'text-amber-300',
    border: 'border-amber-400/30',
  },
  rumor: {
    label: 'Rumour',
    bg: 'bg-amber-500/12',
    text: 'text-amber-300',
    border: 'border-amber-400/30',
  },
  disbanded: {
    label: 'Disbanded',
    bg: 'bg-[#15151A]',
    text: 'text-zinc-400',
    border: 'border-white/[0.1]',
  },
  inactive: {
    label: 'Inactive',
    bg: 'bg-[#15151A]',
    text: 'text-zinc-400',
    border: 'border-white/[0.1]',
  },
  retired: {
    label: 'Retired',
    bg: 'bg-[#15151A]',
    text: 'text-zinc-400',
    border: 'border-white/[0.1]',
  },
  finalised: {
    label: 'Results finalised',
    bg: 'bg-[#C4B5FD]/12',
    text: 'text-[#C4B5FD]',
    border: 'border-[#C4B5FD]/30',
  },
  signed: {
    label: 'Signed',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-400',
    dot: 'bg-emerald-400',
    border: 'border-emerald-500/30',
  },
  released: {
    label: 'Released',
    bg: 'bg-rose-500/15',
    text: 'text-rose-400',
    border: 'border-rose-500/35',
  },
}

export function StatusPill({ status, className = '' }: StatusPillProps) {
  const key = (status ?? 'active').toLowerCase().trim()
  const style = STATUS_STYLES[key] ?? {
    label: status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Active',
    bg: 'bg-[#15151A]',
    text: 'text-zinc-300',
    border: 'border-white/[0.1]',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider whitespace-nowrap uppercase ${style.bg} ${style.text} ${style.border} ${className}`}
    >
      {style.dot && (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`}
        />
      )}
      {style.label}
    </span>
  )
}
