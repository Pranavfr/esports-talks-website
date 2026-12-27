'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Coins, Flame, Ticket, Undo2, Wallet } from 'lucide-react'
import { PredictionShell } from './PredictionShell'
import { SponsorSlot } from './SponsorSlot'
import type { PredictionArenaPayload } from './types'

export function MyPicksClient({
  initialData,
}: {
  initialData: PredictionArenaPayload
}) {
  const [arena, setArena] = useState(initialData)
  const [tab, setTab] = useState<'active' | 'settled' | 'ledger'>('active')
  const [authOpen, setAuthOpen] = useState(false)
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  const user = arena.profile?.user ?? null

  async function refresh() {
    const res = await fetch('/api/pickem/arena', { cache: 'no-store' })
    if (res.ok) setArena((await res.json()) as PredictionArenaPayload)
  }

  async function handleWithdraw(contestId: string, title: string, stakeCoins: number) {
    const confirmMsg =
      stakeCoins > 0
        ? `Withdraw your pick for "${title}" and refund ${stakeCoins} ET Coins?`
        : `Withdraw your pick for "${title}"?`
    if (!window.confirm(confirmMsg)) return

    setWithdrawingId(contestId)
    setNotice(null)
    try {
      const res = await fetch('/api/pickem/vote', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contestId }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        error?: string
        refundedCoins?: number
      }
      if (!res.ok) {
        setNotice({ kind: 'error', text: data.error || 'Could not withdraw pick' })
        return
      }
      setNotice({
        kind: 'success',
        text:
          data.refundedCoins && data.refundedCoins > 0
            ? `Pick withdrawn. ${data.refundedCoins} ET Coins refunded.`
            : 'Pick withdrawn successfully.',
      })
      await refresh()
    } catch {
      setNotice({ kind: 'error', text: 'Network error while withdrawing pick' })
    } finally {
      setWithdrawingId(null)
    }
  }

  const myContests = arena.contests
    .filter((c) => Boolean(arena.userVotes[c.id]))
    .map((c) => ({ contest: c, vote: arena.userVotes[c.id] }))

  const activePicks = myContests.filter((x) => x.vote.status === 'pending')
  const settledPicks = myContests.filter((x) => x.vote.status !== 'pending')
  const accuracy =
    user && user.settledPicks > 0
      ? Math.round((user.correctPicks / user.settledPicks) * 100)
      : 0

  return (
    <PredictionShell
      games={arena.games}
      profile={arena.profile}
      onAuthChanged={refresh}
      showAuthModal={authOpen}
      onCloseAuthModal={() => setAuthOpen(false)}
      onOpenAuthModal={() => setAuthOpen(true)}
    >
      <SponsorSlot variant="banner" />

      {!user ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-8 text-center">
          <Wallet className="mx-auto h-9 w-9 text-violet-400" />
          <h1 className="mt-3 font-heading text-xl font-extrabold text-white">
            Sign In to View Your Picks &amp; Wallet
          </h1>
          <p className="mt-1 text-xs text-white/55">
            Track active slips, win history, and every ET Coin earned or redeemed.
          </p>
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="mt-4 rounded-xl bg-violet-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-violet-500"
          >
            Create ID / Sign In
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3.5">
              <p className="font-mono text-[10px] text-amber-200/80 uppercase">ET Coins</p>
              <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-xl font-extrabold text-amber-300 tabular-nums">
                <Coins className="h-4 w-4" />
                {user.etCoins}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-3.5">
              <p className="font-mono text-[10px] text-white/45 uppercase">Active Picks</p>
              <p className="mt-0.5 font-mono text-xl font-extrabold text-white tabular-nums">
                {activePicks.length}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-3.5">
              <p className="font-mono text-[10px] text-white/45 uppercase">Accuracy</p>
              <p className="mt-0.5 font-mono text-xl font-extrabold text-emerald-400 tabular-nums">
                {accuracy}%
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-3.5">
              <p className="font-mono text-[10px] text-white/45 uppercase">Best Streak</p>
              <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-xl font-extrabold text-orange-300 tabular-nums">
                <Flame className="h-4 w-4" />
                {user.bestStreak}
              </p>
            </div>
          </div>

          <div className="flex gap-1.5">
            {[
              { id: 'active', label: `Active (${activePicks.length})` },
              { id: 'settled', label: `History (${settledPicks.length})` },
              { id: 'ledger', label: `Coin Ledger (${arena.profile?.transactions.length ?? 0})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                  tab === t.id
                    ? 'bg-violet-600 text-white'
                    : 'bg-[#11131C] text-white/60 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {notice && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                notice.kind === 'success'
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
              }`}
            >
              {notice.text}
            </div>
          )}

          {(tab === 'active' || tab === 'settled') && (
            <div className="space-y-2.5">
              {(tab === 'active' ? activePicks : settledPicks).length === 0 ? (
                <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-8 text-center">
                  <Ticket className="mx-auto h-8 w-8 text-white/30" />
                  <p className="mt-2 text-sm font-bold text-white">No picks here yet</p>
                  <Link
                    href="/predictions"
                    className="mt-3 inline-block rounded-lg bg-violet-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    Open Live Arena →
                  </Link>
                </div>
              ) : (
                (tab === 'active' ? activePicks : settledPicks).map(({ contest, vote }) => {
                  const opt = contest.options.find((o) => o.id === vote.optionId)
                  const winnerOpt = contest.winningOptionId
                    ? contest.options.find((o) => o.id === contest.winningOptionId)
                    : null
                  const canWithdraw =
                    vote.status === 'pending' &&
                    contest.status === 'open' &&
                    new Date(contest.locksAt).getTime() > Date.now()
                  return (
                    <div
                      key={contest.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#11131C] p-4 transition hover:border-violet-500/45"
                    >
                      <Link href={`/predictions/${contest.id}`} className="min-w-0 flex-1">
                        <p className="font-mono text-[10px] text-white/45 uppercase">
                          {contest.gameTag} · {contest.tournamentName || 'Esports'}
                        </p>
                        <p className="truncate font-heading text-sm font-extrabold text-white">
                          {contest.title}
                        </p>
                        <p className="mt-0.5 text-xs text-violet-300">
                          Your Pick: <strong>{opt?.label ?? 'Option'}</strong>
                          {vote.stakeCoins > 0 ? ` · Staked ${vote.stakeCoins} ET` : ' · Free Entry'}
                        </p>
                        {contest.status === 'settled' && winnerOpt && (
                          <p className="mt-0.5 text-xs text-emerald-300">
                            Official Winner: <strong>{winnerOpt.label}</strong>
                          </p>
                        )}
                      </Link>
                      <div className="flex shrink-0 items-center gap-2">
                        {canWithdraw && (
                          <button
                            type="button"
                            disabled={withdrawingId === contest.id}
                            onClick={() =>
                              void handleWithdraw(contest.id, contest.title, vote.stakeCoins)
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 font-mono text-[10px] font-bold text-rose-300 uppercase transition hover:border-rose-400/60 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Undo2 className="h-3 w-3" />
                            {withdrawingId === contest.id ? 'Withdrawing…' : 'Withdraw'}
                          </button>
                        )}
                        <span
                          className={`rounded-md px-2.5 py-1 font-mono text-[10px] font-bold uppercase ${
                            vote.status === 'won'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : vote.status === 'lost'
                                ? 'bg-rose-500/20 text-rose-300'
                                : vote.status === 'void'
                                  ? 'bg-white/10 text-white/70'
                                  : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {vote.status === 'won'
                            ? `Won +${vote.payoutCoins} ET`
                            : vote.status === 'lost'
                              ? 'Missed'
                              : vote.status}
                        </span>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}

          {tab === 'ledger' && (
            <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-4">
              {(arena.profile?.transactions.length ?? 0) === 0 ? (
                <p className="py-6 text-center text-xs text-white/50">
                  No transactions yet. Win predictions to start earning ET Coins!
                </p>
              ) : (
                <div className="space-y-2">
                  {arena.profile?.transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[#090A0F] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white/85">{tx.description}</p>
                        <p className="font-mono text-[10px] text-white/40 uppercase">{tx.type}</p>
                      </div>
                      <span
                        className={`shrink-0 font-mono font-extrabold tabular-nums ${
                          tx.amount >= 0 ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </PredictionShell>
  )
}
