'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, KeyRound, ShieldCheck, ShieldOff } from 'lucide-react'

export function TwoFactorPanel() {
  const [enabled, setEnabled] = useState(false)
  const [backupCount, setBackupCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [secret, setSecret] = useState<string | null>(null)
  const [otpauthUri, setOtpauthUri] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/profile/2fa', { cache: 'no-store' })
        if (res.ok) {
          const j = (await res.json()) as { enabled?: boolean; backupCodesRemaining?: number }
          setEnabled(Boolean(j.enabled))
          setBackupCount(j.backupCodesRemaining ?? 0)
        }
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  async function startSetup() {
    setBusy(true)
    setMsg(null)
    try {
      const res = await fetch('/api/profile/2fa', { method: 'POST' })
      const j = (await res.json()) as { ok?: boolean; secret?: string; otpauthUri?: string; error?: string }
      if (!res.ok || !j.secret) {
        setMsg({ ok: false, text: j.error || 'Could not start 2FA setup.' })
        return
      }
      setSecret(j.secret)
      setOtpauthUri(j.otpauthUri ?? null)
    } finally {
      setBusy(false)
    }
  }

  async function verifyAndEnable(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    try {
      const res = await fetch('/api/profile/2fa', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      const j = (await res.json()) as { ok?: boolean; backupCodes?: string[]; error?: string }
      if (!res.ok || !j.ok) {
        setMsg({ ok: false, text: j.error || 'Invalid code.' })
        return
      }
      setEnabled(true)
      setSecret(null)
      setOtpauthUri(null)
      setCode('')
      setBackupCodes(j.backupCodes ?? null)
      setBackupCount(j.backupCodes?.length ?? 8)
      setMsg({ ok: true, text: '2FA enabled! Save your backup codes somewhere safe.' })
    } finally {
      setBusy(false)
    }
  }

  async function disable2FA() {
    setBusy(true)
    setMsg(null)
    try {
      const res = await fetch('/api/profile/2fa', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      const j = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok || !j.ok) {
        setMsg({ ok: false, text: j.error || 'Could not disable 2FA.' })
        return
      }
      setEnabled(false)
      setBackupCodes(null)
      setCode('')
      setMsg({ ok: true, text: '2FA disabled.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-emerald-400" />
            <h2 className="font-display text-lg font-bold text-[#F4F1FA]">
              Security &amp; Two-Factor Auth (2FA)
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#9A96A8]">
            Free TOTP protection via Google Authenticator, Authy, or 1Password — plus automatic 5-strike login lockout.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase ${
            enabled
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-amber-500/40 bg-amber-500/15 text-amber-200'
          }`}
        >
          {enabled ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldOff className="h-3.5 w-3.5" />}
          {loading ? 'Checking…' : enabled ? `2FA On (${backupCount} backups)` : '2FA Off'}
        </span>
      </div>

      {msg && (
        <div
          className={`mt-4 rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
            msg.ok
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      {!enabled && !secret && !loading && (
        <button
          type="button"
          disabled={busy}
          onClick={startSetup}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white hover:bg-[#7D41E6] disabled:opacity-50"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Enable Authenticator 2FA
        </button>
      )}

      {secret && !enabled && (
        <form onSubmit={verifyAndEnable} className="mt-4 space-y-3 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4">
          <p className="text-xs font-semibold text-[#E8DEFF]">
            1. Add this key in Google Authenticator / Authy (Manual entry or scan QR):
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {otpauthUri && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(otpauthUri)}`}
                alt="2FA QR Code"
                className="h-36 w-36 rounded-lg bg-white p-1.5"
              />
            )}
            <div className="space-y-2">
              <div className="flex items-center gap-2 rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 py-2 font-mono text-xs text-white">
                <span>{secret}</span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(secret)
                    setCopied(true)
                    setTimeout(() => setCopied(false), 1500)
                  }}
                  className="text-[#C4A8FF] hover:text-white"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
              <p className="text-[11px] text-[#7D7499]">2. Enter the 6-digit code shown in your app:</p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="h-10 w-32 rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 font-mono text-sm tracking-widest text-white"
                />
                <button
                  type="submit"
                  disabled={busy || code.length !== 6}
                  className="h-10 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  Verify &amp; Enable
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {backupCodes && (
        <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
          <p className="text-xs font-bold text-amber-200">
            Save these 8 one-time backup codes (shown once):
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-xs text-white sm:grid-cols-4">
            {backupCodes.map((bc) => (
              <span key={bc} className="rounded border border-white/10 bg-[#0A0A0F] px-2.5 py-1 text-center">
                {bc}
              </span>
            ))}
          </div>
        </div>
      )}

      {enabled && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="6-digit code to disable"
            className="h-9 w-44 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 font-mono text-xs text-white"
          />
          <button
            type="button"
            disabled={busy}
            onClick={disable2FA}
            className="h-9 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 text-xs font-bold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
          >
            Disable 2FA
          </button>
        </div>
      )}
    </section>
  )
}
