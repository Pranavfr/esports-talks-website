'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'

export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 'max-w-lg',
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: React.ReactNode
  footer?: React.ReactNode
  maxWidth?: string
}) {
  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231048] p-4"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} overflow-hidden rounded-xl border border-[#DCD6EC] bg-[#FFFFFF]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#DCD6EC] bg-[#F5F3FA] px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1A1233]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#5C5575]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] text-[#1A1233] transition hover:bg-[#EEE7FB]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-6">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-3 border-t border-[#DCD6EC] bg-[#F5F3FA] px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
