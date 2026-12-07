'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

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
        const data = (await res.json()) as { error?: string }
        setError(data.error ?? 'Login failed')
        return
      }
      router.push('/')
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#07040E] p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-5 rounded-3xl border border-purple-500/30 bg-[#100822] p-8 shadow-2xl"
      >
        <div className="flex items-center gap-3">
          <img
            src="/esportstalks-mark.jpg"
            alt="EsportsTalks"
            className="h-10 w-10 rounded-xl border border-purple-400/40 object-cover"
          />
          <div>
            <h1 className="text-xl font-black text-white">EsportsTalks CMS</h1>
            <p className="text-xs text-purple-300/70">
              Admin &amp; Content Control Center
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-purple-200">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3.5 py-2.5 text-sm text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-purple-200">
              CMS Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Default local dev: esportstalks-dev"
              className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3.5 py-2.5 text-sm text-white focus:border-purple-400 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#9333EA] py-3 text-sm font-bold text-white transition hover:from-[#7C3AED] hover:to-[#A855F7] disabled:opacity-60"
        >
          {loading ? 'Signing in...' : 'Sign In to CMS'}
        </button>
      </form>
    </div>
  )
}
