import type { ReactNode } from 'react'

type Icon = 'mail' | 'check' | 'error' | 'key'

const ICONS: Record<Icon, ReactNode> = {
  mail: <path d="M4 6h16v12H4zM4 7l8 6 8-6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  error: <path d="M12 8v5M12 16.5v.5M10.3 4.3L2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z" />,
  key: <path d="M14 10a4 4 0 1 0-3.5 4L9 15.5V18H6.5v2.5H4V18l6.5-6.5M15.5 8.5h.01" />,
}

/** Centered card for one-message pages (e-mail sent, verification, …). */
export function MessageCard({ icon, title, children, actions }: { icon: Icon; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <section className="mx-auto w-full max-w-lg px-4 py-12 sm:py-20">
      <div className="rounded-2xl border border-border bg-surface/60 p-6 text-center sm:p-10">
        <span
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${icon === 'error' ? 'bg-red-400/10 text-red-300' : 'bg-accent/15 text-accent'}`}
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {ICONS[icon]}
          </svg>
        </span>
        <h1 className="mt-5 text-2xl font-bold">{title}</h1>
        {children && <div className="mt-3 text-sm leading-relaxed text-muted">{children}</div>}
        {actions && <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">{actions}</div>}
      </div>
    </section>
  )
}
