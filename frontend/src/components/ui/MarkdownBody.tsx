import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface MarkdownBodyProps {
  content: string
}

export function MarkdownBody({ content }: MarkdownBodyProps) {
  return (
    <div className="prose-esports space-y-4 text-[16px] leading-relaxed text-[#1E1633]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-8 mb-3 text-2xl font-bold text-[#2A1556] sm:text-3xl">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-7 mb-2.5 text-xl font-bold text-[#2A1556] sm:text-2xl">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-5 mb-2 text-lg font-bold text-[#2A1556]">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="leading-7 text-[#1E1633]">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc space-y-1.5 pl-6 text-[#1E1633]">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal space-y-1.5 pl-6 text-[#1E1633]">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-7">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="rounded-r-xl border-l-4 border-[#5B2FA3] bg-[#F6F3FC] px-4 py-3 text-[#2A1556] italic">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target={href?.startsWith('http') ? '_blank' : undefined}
              rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="font-medium text-[#5B2FA3] underline decoration-[#C4B5FD] underline-offset-2 hover:decoration-[#5B2FA3]"
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto rounded-xl border border-[#E4DCF4] bg-white">
              <table className="w-full border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#2A1556]">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="border-b border-[#E4DCF4] px-4 py-2.5">{children}</th>
          ),
          td: ({ children }) => (
            <td className="border-b border-[#E4DCF4] px-4 py-2.5">{children}</td>
          ),
          img: ({ src, alt }) => (
            <figure className="my-4 overflow-hidden rounded-2xl border border-[#E4DCF4] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={alt ?? ''}
                loading="lazy"
                className="max-h-[460px] w-full object-cover"
              />
              {alt && (
                <figcaption className="px-4 py-2 text-xs text-[#5F5875]">
                  {alt}
                </figcaption>
              )}
            </figure>
          ),
          code: ({ children }) => (
            <code className="rounded bg-[#F6F3FC] px-1.5 py-0.5 text-sm text-[#3B1D6E]">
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
