'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Lock, Mail, ShieldCheck, ArrowRight } from 'lucide-react'

export default function CmsLoginPage() {
  const [email, setEmail] = useState('admin@esportstalks.in')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) {
        const text = await res.text()
        let errorMsg = `Login failed (${res.status})`
        try {
          const data = JSON.parse(text) as { error?: string }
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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#090710] p-4 sm:p-8 lg:justify-end lg:pr-16 xl:pr-28">
      {/* Full-bleed custom CMS admin desk background */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/cms-admin-bg.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-left sm:object-center"
      />
      {/* Balanced atmospheric scrim so the desk & ADMIN badge stay clear while keeping form legible */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090710]/55 via-[#090710]/45 to-[#090710]/85 lg:bg-gradient-to-r lg:from-[#090710]/25 lg:via-[#090710]/45 lg:to-[#090710]/85"
      />

      {/* Glassmorphic ID & Password Card */}
      <form
        onSubmit={onSubmit}
        className="relative z-10 w-full max-w-md space-y-6 overflow-hidden rounded-2xl border border-[#8B5CF6]/35 bg-[#0C0916]/82 p-7 shadow-[0_24px_80px_-16px_rgba(109,40,217,0.55)] backdrop-blur-xl sm:p-8"
      >
        {/* Subtle top neon accent hairline */}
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
                EsportsTalks CMS
              </h1>
              <p className="text-xs font-medium text-[#C4B5FD]">
                Admin &amp; Content Control Center
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#8B5CF6]/40 bg-[#6D28D9]/25 px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#DDD6FE] uppercase">
            <ShieldCheck className="h-3 w-3 text-[#A855F7]" aria-hidden="true" />
            Admin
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#090710]/75 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder-[#71717A] transition focus:border-[#A855F7] focus:ring-2 focus:ring-[#7C3AED]/35 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="cms-login-password"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#E4DDF7] uppercase"
            >
              Password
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your CMS password"
                className="w-full rounded-xl border border-white/15 bg-[#090710]/75 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder-[#71717A] transition focus:border-[#A855F7] focus:ring-2 focus:ring-[#7C3AED]/35 focus:outline-none"
              />
            </div>
          </div>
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
          <span>{loading ? 'Signing in...' : 'Sign In to CMS'}</span>
          {!loading && (
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          )}
        </button>

        <p className="text-center text-[11px] text-[#A1A1AA]">
          Authorized EsportsTalks editorial &amp; admin staff only.
        </p>
      </form>
    </div>
  )
}
