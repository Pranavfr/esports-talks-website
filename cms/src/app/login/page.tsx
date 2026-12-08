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
    <div className="flex min-h-screen items-center justify-center bg-[#000000] p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-6 rounded-xl border-2 border-[#6D28D9] bg-[#0C0C0F] p-8"
      >
        <div className="flex items-center gap-3.5 border-b-2 border-[#262630] pb-5">
          <img
            src="/esportstalks-mark.jpg"
            alt="EsportsTalks"
            className="h-11 w-11 rounded-lg border-2 border-[#6D28D9] object-cover"
          />
          <div>
            <h1 className="font-display text-xl font-bold text-white">
              EsportsTalks CMS
            </h1>
            <p className="text-xs font-medium text-[#A1A1AA]">
              Admin &amp; Content Control Center
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#D4D4D8]">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border-2 border-[#262630] bg-[#000000] px-3.5 py-2.5 text-sm text-white focus:border-[#6D28D9] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#D4D4D8]">
              CMS Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Default local dev: esportstalks-dev"
              className="w-full rounded-lg border-2 border-[#262630] bg-[#000000] px-3.5 py-2.5 text-sm text-white placeholder-[#71717A] focus:border-[#6D28D9] focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-lg border-2 border-[#DC2626] bg-[#450A0A] px-3.5 py-2.5 text-xs font-semibold text-[#FCA5A5]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg border-2 border-[#7C3AED] bg-[#6D28D9] py-3 text-sm font-bold text-white transition hover:bg-[#7C3AED] disabled:opacity-60"
        >
          {loading ? 'Signing in...' : 'Sign In to CMS'}
        </button>
      </form>
    </div>
  )
}
