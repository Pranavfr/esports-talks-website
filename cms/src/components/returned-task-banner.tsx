'use client'

import { AlertTriangle, MessageSquareReply } from 'lucide-react'
import { formatIstDateTime } from '@/lib/date-format'
import type { ReturnedReviewTask } from '@/lib/returned-task'

export function ReturnedTaskBanner({
  task,
  resubmitNote,
  onResubmitNoteChange,
}: {
  task: ReturnedReviewTask | null
  resubmitNote?: string
  onResubmitNoteChange?: (val: string) => void
}) {
  if (!task) return null

  return (
    <div className="space-y-2.5 rounded-xl border border-[#F59E0B]/60 bg-[#2A1809] p-3.5 text-xs">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-[#FEF3C7]">
            Returned Task — Edit &amp; Resubmit Mode
          </p>
          <p className="mt-0.5 text-[11px] text-[#FDE68A]/90">
            Returned by{' '}
            <strong className="text-white">
              {task.reviewedByEmail ?? 'Reviewer'}
            </strong>
            {task.reviewedAt
              ? ` on ${formatIstDateTime(task.reviewedAt)}`
              : ''}
          </p>
          <div className="mt-2 rounded-lg border border-[#F59E0B]/30 bg-[#1B1007] px-3 py-2 text-[#FEF3C7]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FBBF24]">
              Reviewer Comment:{' '}
            </span>
            <span>
              {task.reviewNote?.trim() ||
                'No specific comment provided — review all fields & proof links below before saving.'}
            </span>
          </div>
        </div>
      </div>

      {onResubmitNoteChange && (
        <div className="flex items-center gap-2 border-t border-[#F59E0B]/20 pt-2">
          <MessageSquareReply className="h-3.5 w-3.5 shrink-0 text-[#FDE68A]" />
          <input
            value={resubmitNote ?? ''}
            onChange={(e) => onResubmitNoteChange(e.target.value)}
            placeholder="Optional reply note for reviewer when you save & resubmit..."
            className="h-8 w-full rounded-lg border border-[#F59E0B]/40 bg-[#140B05] px-2.5 text-xs text-[#FEF3C7] placeholder-[#D97706]/70"
          />
        </div>
      )}
    </div>
  )
}
