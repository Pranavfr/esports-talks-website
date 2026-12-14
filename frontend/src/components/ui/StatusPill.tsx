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
    bg: 'bg-[#FEE2E2]',
    text: 'text-[#991B1B]',
    dot: 'bg-[#DC2626]',
    border: 'border-[#FCA5A5]',
  },
  active: {
    label: 'Active',
    bg: 'bg-[#DCFCE7]',
    text: 'text-[#166534]',
    border: 'border-[#86EFAC]',
  },
  upcoming: {
    label: 'Upcoming',
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#92400E]',
    border: 'border-[#FCD34D]',
  },
  completed: {
    label: 'Completed',
    bg: 'bg-[#F3F4F6]',
    text: 'text-[#374151]',
    border: 'border-[#D1D5DB]',
  },
  confirmed: {
    label: 'Confirmed',
    bg: 'bg-[#DCFCE7]',
    text: 'text-[#166534]',
    border: 'border-[#86EFAC]',
  },
  official: {
    label: 'Confirmed',
    bg: 'bg-[#DCFCE7]',
    text: 'text-[#166534]',
    border: 'border-[#86EFAC]',
  },
  rumour: {
    label: 'Rumour',
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#92400E]',
    border: 'border-[#FCD34D]',
  },
  rumor: {
    label: 'Rumour',
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#92400E]',
    border: 'border-[#FCD34D]',
  },
  disbanded: {
    label: 'Disbanded',
    bg: 'bg-[#F3F4F6]',
    text: 'text-[#4B5563]',
    border: 'border-[#D1D5DB]',
  },
  inactive: {
    label: 'Inactive',
    bg: 'bg-[#F3F4F6]',
    text: 'text-[#4B5563]',
    border: 'border-[#D1D5DB]',
  },
  retired: {
    label: 'Retired',
    bg: 'bg-[#F3F4F6]',
    text: 'text-[#4B5563]',
    border: 'border-[#D1D5DB]',
  },
  finalised: {
    label: 'Results finalised',
    bg: 'bg-[#EDE6FA]',
    text: 'text-[#3B1D6E]',
    border: 'border-[#C4B5FD]',
  },
  signed: {
    label: 'Signed',
    bg: 'bg-[#DCFCE7]',
    text: 'text-[#166534]',
    border: 'border-[#86EFAC]',
  },
  released: {
    label: 'Released',
    bg: 'bg-[#FEE2E2]',
    text: 'text-[#991B1B]',
    border: 'border-[#FCA5A5]',
  },
}

export function StatusPill({ status, className = '' }: StatusPillProps) {
  const key = (status ?? 'active').toLowerCase().trim()
  const style = STATUS_STYLES[key] ?? {
    label: status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Active',
    bg: 'bg-[#F3F4F6]',
    text: 'text-[#374151]',
    border: 'border-[#D1D5DB]',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap ${style.bg} ${style.text} ${style.border} ${className}`}
    >
      {style.dot && (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
        />
      )}
      {style.label}
    </span>
  )
}
