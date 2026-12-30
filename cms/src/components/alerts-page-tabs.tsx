'use client'

import { useState } from 'react'
import { Bell, Send } from 'lucide-react'
import { AlertsManager } from '@/components/alerts-manager'
import { MyNotificationsInbox } from '@/components/my-notifications-inbox'

export function AlertsPageTabs({
  initialRules,
  initialCampaigns,
  recipients,
}: {
  initialRules: Parameters<typeof AlertsManager>[0]['initialRules']
  initialCampaigns: Parameters<typeof AlertsManager>[0]['initialCampaigns']
  recipients: Parameters<typeof AlertsManager>[0]['recipients']
}) {
  const [tab, setTab] = useState<'broadcast' | 'inbox'>('broadcast')

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[#3B315E] bg-[#130F21] p-1.5">
        <button
          type="button"
          onClick={() => setTab('broadcast')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
            tab === 'broadcast'
              ? 'bg-[#6B2CD9] text-white'
              : 'text-[#A79EC2] hover:bg-[#1A142D] hover:text-white'
          }`}
        >
          <Send className="h-3.5 w-3.5" />
          Broadcast &amp; Rules
        </button>
        <button
          type="button"
          onClick={() => setTab('inbox')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
            tab === 'inbox'
              ? 'bg-[#6B2CD9] text-white'
              : 'text-[#A79EC2] hover:bg-[#1A142D] hover:text-white'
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
        />
      ) : (
        <MyNotificationsInbox />
      )}
    </div>
  )
}
