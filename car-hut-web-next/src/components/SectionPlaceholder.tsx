/** Body of a nested section (profile section, add-car step) until it is ported. */
export function SectionPlaceholder({ title }: { title: string }) {
  return (
    <div className="mt-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted">Coming in a later step.</p>
    </div>
  )
}
