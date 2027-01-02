import type { ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface MarkdownBodyProps {
  content: string
  className?: string
  theme?: 'light' | 'dark'
}

const HIGHLIGHT_STYLES: Record<string, string> = {
  gold: 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/35',
  emerald: 'bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-400/35',
  rose: 'bg-rose-400/20 text-rose-200 ring-1 ring-rose-400/35',
  purple: 'bg-[#8E5CF6]/25 text-[#DDD6FE] ring-1 ring-[#8E5CF6]/45',
  sky: 'bg-sky-400/20 text-sky-200 ring-1 ring-sky-400/35',
}

const HIGHLIGHT_LIGHT_STYLES: Record<string, string> = {
  gold: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300',
  emerald: 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300',
  rose: 'bg-rose-100 text-rose-900 ring-1 ring-rose-300',
  purple: 'bg-purple-100 text-purple-900 ring-1 ring-purple-300',
  sky: 'bg-sky-100 text-sky-900 ring-1 ring-sky-300',
}

function renderHighlightedText(text: string, isDark: boolean): ReactNode {
  const rx = /==(?:\[(gold|emerald|rose|purple|sky)\])?([^=\n]+?)==/gi
  if (!rx.test(text)) return text
  rx.lastIndex = 0
  const parts: ReactNode[] = []
  let lastIdx = 0
  let match: RegExpExecArray | null
  let k = 0
  while ((match = rx.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(text.slice(lastIdx, match.index))
    }
    const colorKey = (match[1] || 'gold').toLowerCase()
    const styleMap = isDark ? HIGHLIGHT_STYLES : HIGHLIGHT_LIGHT_STYLES
    parts.push(
      <mark
        key={`hl-${k++}`}
        className={`mx-0.5 inline rounded-md px-1.5 py-0.5 font-semibold ${
          styleMap[colorKey] ?? styleMap.gold
        }`}
      >
        {match[2]}
      </mark>
    )
    lastIdx = rx.lastIndex
  }
  if (lastIdx < text.length) parts.push(text.slice(lastIdx))
  return parts
}

function transformChildren(children: ReactNode, isDark: boolean): ReactNode {
  if (typeof children === 'string') {
    return renderHighlightedText(children, isDark)
  }
  if (Array.isArray(children)) {
    return children.map((ch, idx) =>
      typeof ch === 'string' ? (
        <span key={idx}>{renderHighlightedText(ch, isDark)}</span>
      ) : (
        ch
      )
    )
  }
  return children
}

export function MarkdownBody({
  content,
  className = '',
  theme = 'light',
}: MarkdownBodyProps) {
  const isDark = theme === 'dark'
  return (
    <div
      className={`prose-esports space-y-5 text-[16px] leading-relaxed ${
        isDark ? 'text-[#E8E2F5]' : 'text-[#1E1633]'
      } ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1
              className={`mt-8 mb-3 text-2xl font-bold sm:text-3xl ${
                isDark ? 'text-white' : 'text-[#2A1556]'
              }`}
            >
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2
              className={`mt-7 mb-2.5 text-xl font-bold sm:text-2xl ${
                isDark ? 'text-white' : 'text-[#2A1556]'
              }`}
            >
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3
              className={`mt-5 mb-2 text-lg font-bold ${
                isDark ? 'text-[#C4A8FF]' : 'text-[#2A1556]'
              }`}
            >
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className={`leading-8 ${isDark ? 'text-[#E8E2F5]' : 'text-[#1E1633]'}`}>
              {transformChildren(children, isDark)}
            </p>
          ),
          strong: ({ children }) => (
            <strong className={`font-bold ${isDark ? 'text-white' : 'text-[#2A1556]'}`}>
              {transformChildren(children, isDark)}
            </strong>
          ),
          em: ({ children }) => (
            <em className={`italic ${isDark ? 'text-[#DDD6FE]' : 'text-[#5B2FA3]'}`}>
              {transformChildren(children, isDark)}
            </em>
          ),
          ul: ({ children }) => (
            <ul
              className={`list-disc space-y-1.5 pl-6 ${
                isDark ? 'text-[#E8E2F5]' : 'text-[#1E1633]'
              }`}
            >
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol
              className={`list-decimal space-y-1.5 pl-6 ${
                isDark ? 'text-[#E8E2F5]' : 'text-[#1E1633]'
              }`}
            >
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-8">{transformChildren(children, isDark)}</li>,
          blockquote: ({ children }) => (
            <blockquote
              className={`rounded-r-xl border-l-4 border-[#8E5CF6] px-4 py-3 italic ${
                isDark
                  ? 'bg-white/5 text-[#E8E2F5]'
                  : 'bg-[#F6F3FC] text-[#2A1556]'
              }`}
            >
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target={href?.startsWith('http') ? '_blank' : undefined}
              rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
              className={`font-medium underline underline-offset-2 ${
                isDark
                  ? 'text-[#C4A8FF] decoration-[#8E5CF6] hover:text-white'
                  : 'text-[#5B2FA3] decoration-[#C4B5FD] hover:decoration-[#5B2FA3]'
              }`}
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div
              className={`overflow-x-auto rounded-xl border ${
                isDark
                  ? 'border-white/[0.08] bg-[#120D21]'
                  : 'border-[#E4DCF4] bg-white'
              }`}
            >
              <table className="w-full border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead
              className={`text-xs font-bold uppercase tracking-wider ${
                isDark
                  ? 'bg-white/10 text-[#C4A8FF]'
                  : 'bg-[#F6F3FC] text-[#2A1556]'
              }`}
            >
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th
              className={`border-b px-4 py-2.5 ${
                isDark ? 'border-white/[0.08]' : 'border-[#E4DCF4]'
              }`}
            >
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td
              className={`border-b px-4 py-2.5 ${
                isDark
                  ? 'border-white/10 text-[#E8E2F5]'
                  : 'border-[#E4DCF4] text-[#1E1633]'
              }`}
            >
              {children}
            </td>
          ),
          img: ({ src, alt }) => (
            <figure
              className={`my-4 overflow-hidden rounded-2xl border ${
                isDark
                  ? 'border-white/[0.08] bg-[#120D21]'
                  : 'border-[#E4DCF4] bg-white'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={alt ?? ''}
                loading="lazy"
                className="max-h-[460px] w-full object-cover"
              />
              {alt && (
                <figcaption
                  className={`px-4 py-2 text-xs ${
                    isDark ? 'text-white/60' : 'text-[#5F5875]'
                  }`}
                >
                  {alt}
                </figcaption>
              )}
            </figure>
          ),
          code: ({ children }) => (
            <code
              className={`rounded px-1.5 py-0.5 text-sm ${
                isDark
                  ? 'bg-white/10 text-[#C4A8FF]'
                  : 'bg-[#F6F3FC] text-[#3B1D6E]'
              }`}
            >
              {children}
            </code>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
