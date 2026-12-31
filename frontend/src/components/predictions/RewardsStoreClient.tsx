'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Coins, Gift, ShieldCheck, X } from 'lucide-react'
import { PredictionShell } from './PredictionShell'
import { SponsorSlot } from './SponsorSlot'
import type { PredictionArenaPayload, RewardStoreItem } from './types'

const CATEGORIES = [
  { id: 'all', label: 'All Rewards' },
  { id: 'voucher', label: 'Vouchers' },
  { id: 'gaming', label: 'Gaming / RP' },
  { id: 'cash', label: 'UPI / Cash' },
  { id: 'merch', label: 'Merch' },
] as const

export function RewardsStoreClient({
  initialData,
}: {
  initialData: PredictionArenaPayload
}) {
  const [arena, setArena] = useState(initialData)
  const [category, setCategory] = useState<string>('all')
  const [target, setTarget] = useState<RewardStoreItem | null>(null)
  const [deliveryDetail, setDeliveryDetail] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)
  const [authOpen, setAuthOpen] = useState(false)

  const user = arena.profile?.user ?? null

  function notify(text: string, error = false) {
    setToast({ text, error })
    setTimeout(() => setToast(null), 4000)
  }

  async function refresh() {
    const res = await fetch('/api/pickem/arena', { cache: 'no-store' })
    if (res.ok) setArena((await res.json()) as PredictionArenaPayload)
  }

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault()
    if (!target) return
    setBusy(true)
    try {
      const res = await fetch('/api/pickem/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rewardId: target.id, deliveryDetail }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Redeem failed')
      await refresh()
      setTarget(null)
      setDeliveryDetail('')
      notify('Redeem request submitted! Our team will fulfill it after quick verification.')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Redeem failed', true)
    } finally {
      setBusy(false)
    }
  }

  const filtered =
    category === 'all'
      ? arena.rewards
      : arena.rewards.filter((r) => r.category.toLowerCase() === category)

  return (
    <PredictionShell
      games={arena.games}
      profile={arena.profile}
      onAuthChanged={refresh}
      showAuthModal={authOpen}
      onCloseAuthModal={() => setAuthOpen(false)}
      onOpenAuthModal={() => setAuthOpen(true)}
    >
      <SponsorSlot
        variant="banner"
        label="REWARD PARTNER SLOT"
        headline="Sponsor Vouchers, Gaming Peripherals or Exclusive Coupon Drops"
      />

      <div className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#11131C] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="font-mono text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
            100% Free to Play · ET Coins Store
          </span>
          <h1 className="font-heading text-2xl font-extrabold text-white">
            Redeem Vouchers &amp; Rewards
          </h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-white/55">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            No real money charged. All claims are subject to verification &amp; stock.{' '}
            <Link href="/predictions/rules" className="font-bold text-violet-300 underline">
              Read Claim Terms
            </Link>
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2">
          <Coins className="h-4 w-4 text-amber-400" />
          <span className="font-mono text-sm font-extrabold text-amber-300 tabular-nums">
            {user ? `${user.etCoins} ET Coins` : '0 ET Coins'}
          </span>
        </div>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`shrink-0 rounded-lg border px-3 py-1.5 font-mono text-[11px] font-bold transition ${
              category === c.id
                ? 'border-emerald-400/50 bg-emerald-500 text-[#06150E]'
                : 'border-white/[0.08] bg-[#11131C] text-white/65 hover:text-white'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {toast && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
            toast.error
              ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((rw) => {
          const canAfford = (user?.etCoins ?? 0) >= rw.coinCost
          const outOfStock = rw.stock !== null && rw.stock <= 0
          return (
            <div
              key={rw.id}
              className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#11131C] p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-white/[0.07] px-2 py-0.5 font-mono text-[10px] font-bold text-violet-300 uppercase">
                      {rw.category}
                    </span>
                    {outOfStock ? (
                      <span className="rounded bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300 uppercase">
                        Out of Stock
                      </span>
                    ) : rw.stock !== null ? (
                      <span className="rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] font-semibold text-white/60 tabular-nums">
                        {rw.stock} left
                      </span>
                    ) : null}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-extrabold text-amber-300 tabular-nums">
                    <Coins className="h-3.5 w-3.5" />
                    {rw.coinCost}
                  </span>
                </div>
                <h2 className="mt-2.5 font-heading text-base font-extrabold text-white">
                  {rw.title}
                </h2>
                {rw.description && (
                  <p className="mt-1 text-xs leading-relaxed text-white/55">{rw.description}</p>
                )}
              </div>

              <button
                type="button"
                disabled={outOfStock || Boolean(user && !canAfford)}
                onClick={() => {
                  if (outOfStock) return
                  if (!user) {
                    setAuthOpen(true)
                    return
                  }
                  setDeliveryDetail('')
                  setTarget(rw)
                }}
                className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold transition ${
                  outOfStock
                    ? 'cursor-not-allowed bg-white/[0.05] text-white/40'
                    : !user || canAfford
                      ? 'bg-emerald-500 text-[#06150E] hover:bg-emerald-400'
                      : 'cursor-not-allowed bg-white/[0.05] text-white/40'
                }`}
              >
                <Gift className="h-3.5 w-3.5" />
                {outOfStock
                  ? 'Out of Stock'
                  : !user
                    ? 'Sign In to Redeem'
                    : canAfford
                      ? 'Redeem Now'
                      : `Need ${rw.coinCost - user.etCoins} More ET`}
              </button>
            </div>
          )
        })}

        <SponsorSlot variant="reward" />
      </div>

      {arena.profile && arena.profile.redeemRequests.length > 0 && (
        <section className="rounded-xl border border-white/[0.08] bg-[#11131C] p-4">
          <h2 className="mb-3 font-heading text-sm font-extrabold text-white">
            Your Redeem History
          </h2>
          <div className="space-y-2">
            {arena.profile.redeemRequests.map((r) => (
              <div
                key={r.id}
                className="flex flex-col gap-1.5 rounded-lg bg-[#090A0F] px-3 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-white">{r.rewardTitle}</p>
                    <p className="text-[11px] text-white/50">
                      {r.deliveryDetail} · <span className="font-mono text-amber-300">{r.coinCost} ET</span> ·{' '}
                      {new Date(r.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      r.status === 'fulfilled'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : r.status === 'rejected'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                {r.adminNote && (
                  <p
                    className={`rounded-md border px-2.5 py-1.5 font-mono text-[11px] ${
                      r.status === 'rejected'
                        ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                        : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                    }`}
                  >
                    {r.adminNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {target && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#11131C] p-5 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-extrabold">{target.title}</h3>
              <button
                type="button"
                onClick={() => {
                  setTarget(null)
                  setDeliveryDetail('')
                }}
                className="rounded-lg bg-white/10 p-1.5 text-white/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 font-mono text-xs text-amber-300">Cost: {target.coinCost} ET Coins</p>
            <form onSubmit={handleRedeem} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={deliveryDetail}
                onChange={(e) => setDeliveryDetail(e.target.value)}
                placeholder="Gmail, UPI ID, or BGMI UID..."
                className="w-full rounded-xl border border-white/[0.08] bg-[#090A0F] px-3.5 py-2.5 text-sm text-white"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-emerald-500 py-3 text-xs font-extrabold text-[#06150E] uppercase"
              >
                {busy ? 'Submitting...' : 'Confirm Redeem Request'}
              </button>
            </form>
          </div>
        </div>
      )}
    </PredictionShell>
  )
}
