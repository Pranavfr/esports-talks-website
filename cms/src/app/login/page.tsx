'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight, Lock, Mail, ShieldCheck, Sparkles, User } from 'lucide-react'

function LoginCard() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const inviteToken = searchParams.get('invite') ?? ''
  const invitedEmail = searchParams.get('email') ?? ''
  const isInviteSetup = Boolean(inviteToken && invitedEmail)

  const [email, setEmail] = useState(invitedEmail || 'admin@esportstalks.in')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [publicName, setPublicName] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [needsTotp, setNeedsTotp] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (isInviteSetup) {
      if (password.length < 8) {
        setError('Password must be at least 8 characters.')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
      setLoading(true)
      try {
        const res = await fetch('/api/auth/setup-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: invitedEmail,
            inviteToken,
            password,
            publicName: publicName.trim() || null,
          }),
        })
        const data = (await res.json().catch(() => ({}))) as { error?: string; redirectTo?: string }
        if (!res.ok) {
          setError(data.error || `Setup failed (${res.status})`)
          return
        }
        router.push(data.redirectTo || '/profile')
        router.refresh()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to reach setup service')
      } finally {
        setLoading(false)
      }
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, ...(needsTotp || totpCode ? { totpCode } : {}) }),
      })
      if (!res.ok) {
        const text = await res.text()
        let errorMsg = `Login failed (${res.status})`
        try {
          const data = JSON.parse(text) as { error?: string; requiresTotp?: boolean }
          if (data?.requiresTotp) setNeedsTotp(true)
          if (data?.error) errorMsg = data.error
        } catch {
          // non-JSON response body
        }
        setError(errorMsg)
        return
      }
      router.push('/')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach login service')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="relative z-10 w-full max-w-md space-y-6 overflow-hidden rounded-2xl border border-[#8B5CF6]/35 bg-[#0C0916]/82 p-7 shadow-[0_24px_80px_-16px_rgba(109,40,217,0.55)] backdrop-blur-xl sm:p-8"
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#A855F7] to-transparent"
      />

      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/esportstalks-mark.jpg"
            alt="EsportsTalks"
            className="h-11 w-11 rounded-xl border border-[#8B5CF6]/60 object-cover shadow-md"
          />
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight text-white">
              {isInviteSetup ? 'Set Up Your Account' : 'EsportsTalks CMS'}
            </h1>
            <p className="text-xs font-medium text-[#C4B5FD]">
              {isInviteSetup
                ? 'Create your password, then finish your profile'
                : 'Admin & Content Control Center'}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#8B5CF6]/40 bg-[#6D28D9]/25 px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#DDD6FE] uppercase">
          {isInviteSetup ? (
            <Sparkles className="h-3 w-3 text-[#A855F7]" aria-hidden="true" />
          ) : (
            <ShieldCheck className="h-3 w-3 text-[#A855F7]" aria-hidden="true" />
          )}
          {isInviteSetup ? 'Welcome' : 'Admin'}
        </span>
      </div>

      <div className="space-y-4">
        <div>
          <label
            htmlFor="cms-login-email"
            className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#E4DDF7] uppercase"
          >
            Admin Email / User ID
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A78BFA]"
              aria-hidden="true"
            />
            <input
              id="cms-login-email"
              type="email"
              required
              readOnly={isInviteSetup}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full rounded-xl border border-white/15 bg-[#090710]/75 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder-[#71717A] transition focus:border-[#A855F7] focus:ring-2 focus:ring-[#7C3AED]/35 focus:outline-none ${
                isInviteSetup ? 'cursor-not-allowed opacity-75' : ''
              }`}
            />
          </div>
        </div>

        {!isInviteSetup && needsTotp && (
          <div>
            <label
              htmlFor="cms-login-totp"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-emerald-300 uppercase"
            >
              Authenticator Code (or Backup Code)
            </label>
            <div className="relative">
              <ShieldCheck
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-emerald-400"
                aria-hidden="true"
              />
              <input
                id="cms-login-totp"
                type="text"
                autoComplete="one-time-code"
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="6-digit code or XXXX-XXXX"
                className="w-full rounded-xl border border-emerald-400/45 bg-[#090710]/75 py-2.5 pr-3.5 pl-10 font-mono text-sm tracking-widest text-white placeholder-[#71717A] focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30 focus:outline-none"
              />
            </div>
          </div>
        )}

        {isInviteSetup && (
          <div>
            <label
              htmlFor="cms-setup-name"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#E4DDF7] uppercase"
            >
              Display Name <span className="font-normal text-[#A1A1AA]">(optional)</span>
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A78BFA]"
                aria-hidden="true"
              />
              <input
                id="cms-setup-name"
                type="text"
                maxLength={80}
                value={publicName}
                onChange={(e) => setPublicName(e.target.value)}
                placeholder="e.g. Pranav Rathore"
                className="w-full rounded-xl border border-white/15 bg-[#090710]/75 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder-[#71717A] transition focus:border-[#A855F7] focus:ring-2 focus:ring-[#7C3AED]/35 focus:outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="cms-login-password"
            className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#E4DDF7] uppercase"
          >
            {isInviteSetup ? 'Create Password (min 8 chars)' : 'Password'}
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A78BFA]"
              aria-hidden="true"
            />
            <input
              id="cms-login-password"
              type="password"
              required
              minLength={isInviteSetup ? 8 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isInviteSetup ? 'Choose a strong password' : 'Enter your CMS password'}
              className="w-full rounded-xl border border-white/15 bg-[#090710]/75 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder-[#71717A] transition focus:border-[#A855F7] focus:ring-2 focus:ring-[#7C3AED]/35 focus:outline-none"
            />
          </div>
        </div>

        {!isInviteSetup && needsTotp && (
          <div>
            <label
              htmlFor="cms-login-totp"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-emerald-300 uppercase"
            >
              Authenticator Code (or Backup Code)
            </label>
            <div className="relative">
              <ShieldCheck
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-emerald-400"
                aria-hidden="true"
              />
              <input
                id="cms-login-totp"
                type="text"
                autoComplete="one-time-code"
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="6-digit code or XXXX-XXXX"
                className="w-full rounded-xl border border-emerald-400/45 bg-[#090710]/75 py-2.5 pr-3.5 pl-10 font-mono text-sm tracking-widest text-white placeholder-[#71717A] focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30 focus:outline-none"
              />
            </div>
          </div>
        )}

        {isInviteSetup && (
          <div>
            <label
              htmlFor="cms-setup-confirm"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#E4DDF7] uppercase"
            >
              Confirm Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A78BFA]"
                aria-hidden="true"
              />
              <input
                id="cms-setup-confirm"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full rounded-xl border border-white/15 bg-[#090710]/75 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder-[#71717A] transition focus:border-[#A855F7] focus:ring-2 focus:ring-[#7C3AED]/35 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {error && (
        <p className="rounded-xl border border-[#EF4444]/50 bg-[#450A0A]/80 px-3.5 py-2.5 text-xs font-semibold text-[#FCA5A5]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="group flex w-full items-center justify-center gap-2 rounded-xl border border-[#A855F7]/50 bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] py-3 text-sm font-bold text-white shadow-lg shadow-[#6D28D9]/30 transition hover:from-[#7C3AED] hover:to-[#8B5CF6] disabled:opacity-60"
      >
        <span>
          {loading
            ? isInviteSetup
              ? 'Creating account...'
              : 'Signing in...'
            : isInviteSetup
              ? 'Set Password & Open Profile'
              : 'Sign In to CMS'}
        </span>
        {!loading && (
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        )}
      </button>

      <p className="text-center text-[11px] text-[#A1A1AA]">
        {isInviteSetup
          ? 'Next step: upload your avatar, banner, bio & social links.'
          : 'Authorized EsportsTalks editorial & admin staff only.'}
      </p>
    </form>
  )
}

export default function CmsLoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#090710] p-4 sm:p-8 lg:justify-end lg:pr-16 xl:pr-28">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/cms-admin-bg.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-left sm:object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090710]/55 via-[#090710]/45 to-[#090710]/85 lg:bg-gradient-to-r lg:from-[#090710]/25 lg:via-[#090710]/45 lg:to-[#090710]/85"
      />
      <Suspense fallback={null}>
        <LoginCard />
      </Suspense>
    </div>
  )
}
