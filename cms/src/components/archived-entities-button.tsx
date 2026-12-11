'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, RotateCcw } from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { formatIstDate } from '@/lib/date-format'

interface ArchivedRow {
  id: string
  entityType: 'org' | 'team' | 'player' | 'creator' | 'tournament' | 'codex_entry'
  name: string
  subtitle: string
  archivedAt: string | Date
}

export function ArchivedEntitiesButton({
  entityType,
  label = 'Archived',
}: {
  entityType: 'org' | 'player' | 'creator' | 'tournament' | 'codex_entry'
  label?: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [items, setItems] = useState<ArchivedRow[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  async function openDrawer() {
    setOpen(true)
    setLoading(true)
    setMsg(null)
    try {
      const res = await fetch(`/api/archive?entityType=${entityType}`)
      const data = (await res.json()) as { items?: ArchivedRow[]; error?: string }
      if (!res.ok) {
        setMsg(data.error ?? 'Unable to load archive bin')
        return
      }
      setItems(data.items ?? [])
    } finally {
      setLoading(false)
    }
  }

  async function handleRestore(item: ArchivedRow) {
    setBusyId(item.id)
    setMsg(null)
    try {
      const res = await fetch('/api/archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityType: item.entityType,
          id: item.id,
          restore: true,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setMsg(data.error ?? 'Failed to restore item')
        return
      }
      setItems((prev) => prev.filter((x) => x.id !== item.id))
      setMsg(`Restored "${item.name}" back to live!`)
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openDrawer}
        className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3.5 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
      >
        <Archive className="h-3.5 w-3.5" />
        <span>{label}</span>
      </button>

      <ModalDialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Archived ${entityType}s`}
        subtitle="Restore accidentally archived records back into live directories with one click."
        maxWidth="max-w-2xl"
        footer={
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-10 rounded-lg border border-[#3B315E] px-4 text-xs font-semibold text-[#A79EC2]"
          >
            Close
          </button>
        }
      >
        <div className="space-y-3">
          {msg && (
            <p className="rounded-lg border border-[#166534] bg-[#123828] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
              {msg}
            </p>
          )}
          {loading ? (
            <p className="py-8 text-center text-xs text-[#A79EC2]">
              Loading archived records...
            </p>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#A79EC2]">
              Archive bin is empty for this category.
            </p>
          ) : (
            <div className="max-h-96 space-y-2 overflow-y-auto">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3B315E] bg-[#0B0816] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#F4F1FA]">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#A79EC2]">
                      {item.subtitle} · Archived{' '}
                      {formatIstDate(item.archivedAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleRestore(item)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#12694A] px-3 text-xs font-bold text-white hover:bg-[#15805A] disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{busyId === item.id ? 'Restoring...' : 'Restore Live'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </ModalDialog>
    </>
  )
}
