'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Coins,
  FileText,
  Flame,
  Gamepad2,
  Gift,
  LayoutGrid,
  LogIn,
  LogOut,
  Ticket,
  Trophy,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react'
import { SponsorSlot } from './SponsorSlot'
import type { PickemGameSummary, PredictorProfileData } from './types'

interface PredictionShellProps {
  games: PickemGameSummary[]
  profile: PredictorProfileData | null
  activeGameSlug?: string
  onSelectGame?: (slug: string) => void
  onAuthChanged?: () => Promise<void> | void
  rightRail?: ReactNode
  children: ReactNode
  showAuthModal?: boolean
  onCloseAuthModal?: () => void
  onOpenAuthModal?: (mode: 'register' | 'login') => void
  initialAuthMode?: 'register' | 'login'
}

export function PredictionShell({
  games,
  profile,
  activeGameSlug = 'all',
  onSelectGame,
  onAuthChanged,
  rightRail,
  children,
  showAuthModal,
  onCloseAuthModal,
  onOpenAuthModal,
  initialAuthMode = 'register',
}: PredictionShellProps) {
  const pathname = usePathname()
  const [internalAuthOpen, setInternalAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'register' | 'login'>(initialAuthMode)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [walletDrawerOpen, setWalletDrawerOpen] = useState(false)

  const modalOpen = showAuthModal ?? internalAuthOpen
  const user = profile?.user ?? null

  useEffect(() => {
    setAuthMode(initialAuthMode)
    setAuthError(null)
  }, [initialAuthMode, showAuthModal])

  function openAuth(mode: 'register' | 'login') {
    setAuthMode(mode)
    setAuthError(null)
    if (onOpenAuthModal) onOpenAuthModal(mode)
    else setInternalAuthOpen(true)
  }

  function closeAuth() {
    if (onCloseAuthModal) onCloseAuthModal()
    else setInternalAuthOpen(false)
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault()
    setAuthError(null)
    if (authMode === 'register' && !acceptedTerms) {
      setAuthError('Please read and accept the Terms & Conditions to continue.')
      return
    }
    setAuthBusy(true)
    try {
      const payload =
        authMode === 'register'
          ? { action: 'register', username, name: fullName, email, password, acceptedTerms }
          : { action: 'login', identifier, password }

      const res = await fetch('/api/pickem/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Authentication failed')

      closeAuth()
      if (onAuthChanged) await onAuthChanged()
      else window.location.reload()
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setAuthBusy(false)
    }
  }

  async function handleLogout() {
    await fetch('/api/pickem/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    })
    setWalletDrawerOpen(false)
    if (onAuthChanged) await onAuthChanged()
    else window.location.reload()
  }

  const navItems = [
    {
      href: '/predictions',
      match: (p: string) => p === '/predictions' || p === '/pickem',
      label: 'Arena',
      icon: LayoutGrid,
    },
    {
      href: '/predictions/my-picks',
      match: (p: string) => p.startsWith('/predictions/my-picks'),
      label: 'My Picks',
      icon: Ticket,
    },
    {
      href: '/predictions/leaderboard',
      match: (p: string) => p.startsWith('/predictions/leaderboard'),
      label: 'Leaders',
      icon: Trophy,
    },
    {
      href: '/predictions/rewards',
      match: (p: string) => p.startsWith('/predictions/rewards'),
      label: 'Rewards',
      icon: Gift,
    },
  ]

  const totalOpen = games.reduce((sum, g) => sum + g.openCount, 0)

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#090A0F] text-white">
      <div className="mx-auto max-w-[1520px] px-3 pt-3 pb-24 sm:px-5 lg:pb-10">
        {/* MOBILE TOP ACCOUNT & WALLET BAR */}
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#11131C] px-3 py-2 lg:hidden">
          <Link prefetch={false} href="/predictions" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 font-mono text-[11px] font-extrabold text-white">
              ET
            </span>
            <div className="leading-tight">
              <p className="font-heading text-xs font-extrabold text-white">Predictions</p>
              <p className="font-mono text-[10px] text-emerald-400">
                {totalOpen} live markets
              </p>
            </div>
          </Link>

          {user ? (
            <button
              type="button"
              onClick={() => setWalletDrawerOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1.5"
            >
              <Coins className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span className="font-mono text-xs font-extrabold text-amber-300 tabular-nums">
                {user.etCoins}
              </span>
              <span className="font-mono text-[10px] text-white/60">
                @{user.username}
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 font-mono text-[11px] font-bold text-white/85"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => openAuth('register')}
                className="rounded-lg bg-violet-600 px-2.5 py-1.5 font-mono text-[11px] font-bold text-white"
              >
                Join Free
              </button>
            </div>
          )}
        </div>

        {/* 3-COLUMN FANTASY DESKTOP GRID */}
        <div
          className={`grid grid-cols-1 gap-4 lg:grid-cols-[224px_minmax(0,1fr)] ${
            rightRail ? 'xl:grid-cols-[224px_minmax(0,1fr)_312px]' : ''
          }`}
        >
          {/* LEFT RAIL (DESKTOP) */}
          <aside className="hidden lg:block">
            <div className="sticky top-[76px] space-y-3">
              {/* Arena Section Nav */}
              <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-2">
                <div className="mb-1.5 flex items-center justify-between px-2 pt-1">
                  <span className="font-mono text-[10px] font-bold tracking-wider text-white/45 uppercase">
                    Prediction Hub
                  </span>
                  {totalOpen > 0 && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-rose-400">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" />
                      {totalOpen}
                    </span>
                  )}
                </div>
                <nav className="space-y-0.5">
                  {navItems.map((item) => {
                    const Icon = item.icon
                    const active = item.match(pathname)
                    return (
                      <Link
                        prefetch={false}
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                          active
                            ? 'bg-violet-600 text-white'
                            : 'text-white/70 hover:bg-white/[0.05] hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    )
                  })}
                  <Link
                    prefetch={false}
                    href="/predictions/rules"
                    className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                      pathname.startsWith('/predictions/rules')
                        ? 'bg-emerald-600 text-white'
                        : 'text-emerald-300/85 hover:bg-emerald-500/10 hover:text-emerald-200'
                    }`}
                  >
                    <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Rules &amp; Terms</span>
                  </Link>
                </nav>
                <p className="mt-2 border-t border-white/[0.06] px-2 pt-2 font-mono text-[9px] font-semibold leading-snug text-emerald-300/80">
                  100% Free to Play · No real money charged or accepted.
                </p>
              </div>

              {/* Games Filter Lobby */}
              <div className="rounded-xl border border-white/[0.08] bg-[#11131C] p-2">
                <p className="mb-1.5 px-2 pt-1 font-mono text-[10px] font-bold tracking-wider text-white/45 uppercase">
                  Games Lobby
                </p>
                <div className="max-h-[280px] space-y-0.5 overflow-y-auto pr-0.5">
                  {onSelectGame ? (
                    <button
                      type="button"
                      onClick={() => onSelectGame('all')}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition ${
                        activeGameSlug === 'all'
                          ? 'bg-white/[0.08] text-white'
                          : 'text-white/65 hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Gamepad2 className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
                        All Games
                      </span>
                      <span className="font-mono text-[10px] text-white/50 tabular-nums">
                        {totalOpen}
                      </span>
                    </button>
                  ) : (
                    <Link
                      prefetch={false}
                      href="/predictions"
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-white/70 hover:bg-white/[0.04] hover:text-white"
                    >
                      <span className="flex items-center gap-2">
                        <Gamepad2 className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
                        All Games
                      </span>
                      <span className="font-mono text-[10px] text-white/50 tabular-nums">
                        {totalOpen}
                      </span>
                    </Link>
                  )}

                  {games.map((g) => {
                    const active = activeGameSlug === g.slug
                    const content = (
                      <>
                        <span className="flex min-w-0 items-center gap-2">
                          {g.logoUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={g.logoUrl}
                              alt=""
                              className="h-4 w-4 shrink-0 rounded-xs object-contain"
                            />
                          ) : (
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: g.accentColor }}
                            />
                          )}
                          <span className="truncate">{g.shortName}</span>
                        </span>
                        <span
                          className={`font-mono text-[10px] tabular-nums ${
                            g.openCount > 0 ? 'font-bold text-emerald-400' : 'text-white/35'
                          }`}
                        >
                          {g.openCount > 0 ? g.openCount : '—'}
                        </span>
                      </>
                    )

                    return onSelectGame ? (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onSelectGame(g.slug)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                          active
                            ? 'bg-violet-600/25 text-white ring-1 ring-violet-500/40'
                            : 'text-white/65 hover:bg-white/[0.04] hover:text-white'
                        }`}
                      >
                        {content}
                      </button>
                    ) : (
                      <Link
                        prefetch={false}
                        key={g.id}
                        href={`/predictions?game=${g.slug}`}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-white/65 hover:bg-white/[0.04] hover:text-white"
                      >
                        {content}
                      </Link>
                    )
                  })}
                </div>
              </div>

              {/* Left Rail Sponsor Holding Card */}
              <SponsorSlot
                variant="rail"
                label="PARTNER SLOT · 1"
                headline="Your Brand in Every Lobby"
                subtext="Pin your gaming gear, app, or tournament banner beside every game filter."
              />
            </div>
          </aside>

          {/* CENTER FEED */}
          <div className="min-w-0 space-y-3.5">{children}</div>

          {/* RIGHT RAIL (DESKTOP XL) */}
          {rightRail && (
            <aside className="hidden xl:block">
              <div className="sticky top-[76px] space-y-3">{rightRail}</div>
            </aside>
          )}
        </div>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Predictions navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0D0F17]/95 px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = item.match(pathname)
            return (
              <Link
                prefetch={false}
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-bold transition ${
                  active ? 'text-violet-400' : 'text-white/55'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            )
          })}
          <button
            type="button"
            onClick={() => (user ? setWalletDrawerOpen(true) : openAuth('register'))}
            className="flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-bold text-amber-300"
          >
            <Wallet className="h-4 w-4" aria-hidden="true" />
            <span>{user ? `${user.etCoins}` : 'Join'}</span>
          </button>
        </div>
      </nav>

      {/* MOBILE WALLET SHEET */}
      {walletDrawerOpen && user && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-xs lg:hidden">
          <div className="w-full rounded-t-2xl border-t border-white/[0.08] bg-[#11131C] p-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-heading text-base font-extrabold">{user.name}</p>
                <p className="font-mono text-xs text-violet-300">@{user.username}</p>
              </div>
              <button
                type="button"
                onClick={() => setWalletDrawerOpen(false)}
                className="rounded-lg bg-white/10 p-1.5 text-white/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-center">
                <p className="font-mono text-[10px] text-amber-200/80 uppercase">Coins</p>
                <p className="mt-0.5 font-mono text-base font-extrabold text-amber-300 tabular-nums">
                  {user.etCoins}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-center">
                <p className="font-mono text-[10px] text-white/55 uppercase">Wins</p>
                <p className="mt-0.5 font-mono text-base font-extrabold text-emerald-400 tabular-nums">
                  {user.correctPicks}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-center">
                <p className="font-mono text-[10px] text-white/55 uppercase">Streak</p>
                <p className="mt-0.5 flex items-center justify-center gap-0.5 font-mono text-base font-extrabold text-orange-300 tabular-nums">
                  <Flame className="h-3.5 w-3.5" />
                  {user.currentStreak}
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link
                prefetch={false}
                href="/predictions/rewards"
                onClick={() => setWalletDrawerOpen(false)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white"
              >
                <Gift className="h-4 w-4" />
                Redeem Coins
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/5 py-2.5 text-xs font-bold text-white/80"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AUTH MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#11131C] p-5 text-white shadow-2xl sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-wider text-violet-300 uppercase">
                  EsportsTalks Arena ID
                </p>
                <h3 className="font-heading text-xl font-extrabold">
                  {authMode === 'register' ? 'Create Predictor ID' : 'Sign In'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeAuth}
                className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-white/[0.04] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register')
                  setAuthError(null)
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold ${
                  authMode === 'register' ? 'bg-violet-600 text-white' : 'text-white/60'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                New Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login')
                  setAuthError(null)
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold ${
                  authMode === 'login' ? 'bg-violet-600 text-white' : 'text-white/60'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
            </div>

            {authMode === 'register' && (
              <p className="mt-3 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
                <strong>100% Free to Play.</strong> No real money required or accepted. Wallet starts at <strong>0 ET Coins</strong>. By joining, you agree to our{' '}
                <Link prefetch={false} href="/predictions/rules" onClick={closeAuth} className="font-bold underline">
                  Official Rules &amp; Claim Terms
                </Link>
                .
              </p>
            )}

            {authError && (
              <div className="mt-3 rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="mt-4 space-y-2.5">
              {authMode === 'register' ? (
                <>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="User ID (e.g. mortal_fan)"
                    className="w-full rounded-xl border border-white/[0.08] bg-[#090A0F] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-violet-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full rounded-xl border border-white/[0.08] bg-[#090A0F] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-violet-500 focus:outline-none"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email (for voucher delivery)"
                    className="w-full rounded-xl border border-white/[0.08] bg-[#090A0F] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-violet-500 focus:outline-none"
                  />
                </>
              ) : (
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="User ID or Email"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#090A0F] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-violet-500 focus:outline-none"
                />
              )}
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 characters)"
                className="w-full rounded-xl border border-white/[0.08] bg-[#090A0F] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-violet-500 focus:outline-none"
              />
              {authMode === 'register' && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/10 bg-[#090A0F] p-3 text-[11px] leading-relaxed text-white/75">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/25 accent-emerald-500"
                  />
                  <span>
                    I confirm I am creating my only account and I agree to the{' '}
                    <Link
                      prefetch={false}
                      href="/predictions/rules"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-emerald-300 underline hover:text-emerald-200"
                    >
                      Terms &amp; Conditions, Free-to-Play Notice &amp; Claim Policy
                    </Link>
                    {' '}and{' '}
                    <Link
                      prefetch={false}
                      href="/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-violet-300 underline hover:text-violet-200"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>
              )}
              <button
                type="submit"
                disabled={authBusy || (authMode === 'register' && !acceptedTerms)}
                className="w-full rounded-xl bg-violet-600 py-3 text-sm font-extrabold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {authBusy
                  ? 'Please wait...'
                  : authMode === 'register'
                    ? 'Create ID & Open Wallet'
                    : 'Sign In to Arena'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
