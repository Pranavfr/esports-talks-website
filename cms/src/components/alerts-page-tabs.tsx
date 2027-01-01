'use client'

import { useState } from 'react'
import { Bell, Send } from 'lucide-react'
import { AlertsManager } from '@/components/alerts-manager'
import { MyNotificationsInbox } from '@/components/my-notifications-inbox'

export function AlertsPageTabs({
  initialRules,
  initialCampaigns,
  recipients,
  games = [],
}: {
  initialRules: Parameters<typeof AlertsManager>[0]['initialRules']
  initialCampaigns: Parameters<typeof AlertsManager>[0]['initialCampaigns']
  recipients: Parameters<typeof AlertsManager>[0]['recipients']
  games?: { id: string; name: string; shortName: string }[]
}) {
  const [tab, setTab] = useState<'broadcast' | 'inbox'>('broadcast')

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#0F0F15] p-1.5">
        <button
          type="button"
          onClick={() => setTab('broadcast')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === 'broadcast'
              ? 'bg-[#6B2CD9] text-white'
              : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <Send className="h-3.5 w-3.5" />
          Broadcast &amp; Rules
        </button>
        <button
          type="button"
          onClick={() => setTab('inbox')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === 'inbox'
              ? 'bg-[#6B2CD9] text-white'
              : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <Bell className="h-3.5 w-3.5" />
          My Inbox
        </button>
      </div>

      {tab === 'broadcast' ? (
        <AlertsManager
          initialRules={initialRules}
          initialCampaigns={initialCampaigns}
          recipients={recipients}
          games={games}
        />
      ) : (
        <MyNotificationsInbox />
      )}
    </div>
  )
}
