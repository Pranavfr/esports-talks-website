import Link from 'next/link'
import type { PublicShellData } from '@esportstalks/backend'

export function SiteFooter({ shell }: { shell: PublicShellData }) {
  const { settings } = shell

  return (
    <footer className="mt-20 border-t border-purple-500/20 bg-[#05020B]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src={settings.logoUrl || '/esportstalks-mark.jpg'}
                alt={settings.siteName}
                className="h-8 w-8 rounded-lg border border-purple-400/40 object-cover"
              />
              <span className="font-display text-base font-black text-white">
                {settings.siteName}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-purple-200/70">
              {settings.tagline}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {settings.socials.map((s) => (
                <Link
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-purple-500/25 bg-purple-950/40 px-2.5 py-1 text-xs font-medium text-purple-200 hover:border-purple-400/60 hover:text-white"
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>

          {settings.footerColumns.map((col) => (
            <div key={col.title}>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-purple-300">
                {col.title}
              </h3>
              <ul className="space-y-2 text-sm text-purple-100/70">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-purple-500/15 pt-6 text-xs text-purple-300/60 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.siteName}. All rights
            reserved.
          </p>
          <p>Powered by {settings.siteName} CMS</p>
        </div>
      </div>
    </footer>
  )
}
