import { Link } from 'react-router-dom'
import { STEPS } from '../../addcar/draft'

interface StepperProps {
  current: number
  /** Steps that are valid (shown with a check). */
  done: boolean[]
  /** Steps that can be opened (all earlier steps valid). */
  reachable: boolean[]
}

const check = (
  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 10.5 3.2 3L15 7" />
  </svg>
)

/** Progress of the wizard: full step list on wider screens, "Step n of 6" with a bar on phones. */
export function Stepper({ current, done, reachable }: StepperProps) {
  const step = STEPS[current]
  return (
    <nav aria-label="Add a car: steps">
      {/* phones */}
      <div className="sm:hidden">
        <p className="flex items-baseline justify-between text-sm">
          <span className="font-semibold">{step.label}</span>
          <span className="text-muted">
            Step {current + 1} of {STEPS.length}
          </span>
        </p>
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span key={s.key} className={`h-1.5 flex-1 rounded-full ${i <= current ? 'bg-accent' : done[i] ? 'bg-accent/40' : 'bg-border'}`} />
          ))}
        </div>
      </div>

      {/* tablets and up */}
      <ol className="hidden items-center sm:flex">
        {STEPS.map((s, i) => {
          const isCurrent = i === current
          const circle = (
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition ${
                isCurrent
                  ? 'border-accent bg-accent text-accent-on'
                  : done[i]
                    ? 'border-accent/60 bg-accent/15 text-accent'
                    : 'border-border text-muted'
              }`}
            >
              {done[i] && !isCurrent ? check : i + 1}
            </span>
          )
          const label = <span className={`hidden whitespace-nowrap text-sm md:inline ${isCurrent ? 'font-semibold text-text' : 'text-muted'}`}>{s.label}</span>
          return (
            <li key={s.key} className={`flex items-center ${i < STEPS.length - 1 ? 'flex-1' : ''}`}>
              {reachable[i] && !isCurrent ? (
                <Link to={s.path} className="flex min-h-11 items-center gap-2 rounded-lg pr-1 hover:[&>span:last-child]:text-text" aria-label={`${s.label}${done[i] ? ' (done)' : ''}`}>
                  {circle}
                  {label}
                </Link>
              ) : (
                <span className="flex min-h-11 items-center gap-2 pr-1" aria-current={isCurrent ? 'step' : undefined} aria-label={isCurrent ? undefined : `${s.label} (not available yet)`}>
                  {circle}
                  {label}
                </span>
              )}
              {i < STEPS.length - 1 && <span className={`mx-2 h-px flex-1 ${done[i] ? 'bg-accent/50' : 'bg-border'}`} aria-hidden="true" />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
