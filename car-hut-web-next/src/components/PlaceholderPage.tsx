import type { ReactNode } from 'react'

interface PlaceholderPageProps {
  title: string
  description?: string
  children?: ReactNode
}

/** Temporary page body used until the real page is ported. */
export function PlaceholderPage({ title, description, children }: PlaceholderPageProps) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-muted">{description}</p>}
      <div className="mt-6 rounded-xl border border-dashed border-border bg-surface p-6 text-sm text-muted">
        This page is a placeholder. It will be ported in a later step.
      </div>
      {children}
    </section>
  )
}
