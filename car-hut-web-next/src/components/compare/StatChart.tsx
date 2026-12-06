import { useId, useMemo, useState } from 'react'
import { Bar, Line } from 'react-chartjs-2'
import type { ChartData, ChartOptions } from 'chart.js'
import type { ComparisonGraphsData } from '../../api/types'
import { buildChart, periodLabels } from '../../compare/chartConfig'
import { chartHasData, euro, type ChartKey, type PricePoint } from '../../compare/stats'

interface StatChartProps {
  chartKey: ChartKey
  title: string
  description: string
  data: ComparisonGraphsData
  onPick: (point: PricePoint) => void
}

const pointButton =
  'min-h-9 rounded-md px-2 font-medium text-accent underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'

/** Table version of a chart: the same numbers, and the median / min / max points as buttons. */
function ChartTable({ chartKey, data, onPick }: Omit<StatChartProps, 'title' | 'description'>) {
  const head = 'px-3 py-2 text-left font-medium text-muted'
  const cell = 'px-3 py-2'
  switch (chartKey) {
    case 'median': {
      const g = data.median
      if (!g) return null
      const labels = periodLabels(g.labels)
      return (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className={head}>Period from</th>
              <th className={head}>Median price</th>
            </tr>
          </thead>
          <tbody>
            {labels.map((label, i) => {
              const v = g.medianPrices[i]
              return (
                <tr key={label} className="border-b border-border/50">
                  <td className={cell}>{label}</td>
                  <td className={cell}>
                    {v ? (
                      <button type="button" className={pointButton} onClick={() => onPick({ type: 'median', value: v, label: `Median ${euro(v)} · ${label}` })}>
                        {euro(v)}
                      </button>
                    ) : (
                      <span className="text-muted">No offers</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )
    }
    case 'minMax': {
      const g = data.minMax
      if (!g) return null
      const labels = periodLabels(g.labels)
      const cellFor = (type: 'min' | 'max', v: number | null, label: string) =>
        v !== null && v >= 0 ? (
          <button
            type="button"
            className={pointButton}
            onClick={() => onPick({ type, value: v, label: `${type === 'min' ? 'Cheapest' : 'Most expensive'} ${euro(v)} · ${label}` })}
          >
            {euro(v)}
          </button>
        ) : (
          <span className="text-muted">—</span>
        )
      return (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className={head}>Period from</th>
              <th className={head}>Cheapest</th>
              <th className={head}>Most expensive</th>
            </tr>
          </thead>
          <tbody>
            {labels.map((label, i) => (
              <tr key={label} className="border-b border-border/50">
                <td className={cell}>{label}</td>
                <td className={cell}>{cellFor('min', g.minMaxData[i]?.[0] ?? null, label)}</td>
                <td className={cell}>{cellFor('max', g.minMaxData[i]?.[1] ?? null, label)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )
    }
    case 'priceDistribution': {
      const g = data.priceDistribution
      if (!g) return null
      return (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className={head}>Period from</th>
              {g.graphLabels.map((l) => (
                <th key={l} className={head}>
                  {l}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {periodLabels(g.labels).map((label, i) => (
              <tr key={label} className="border-b border-border/50">
                <td className={cell}>{label}</td>
                {g.graphLabels.map((l, j) => (
                  <td key={l} className={cell}>
                    {g.priceDistributionData[i]?.[j] ?? 0}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )
    }
    case 'priceFluctuation': {
      const g = data.priceFluctuation
      if (!g) return null
      return (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className={head}>Period from</th>
              <th className={head}>Average before → after</th>
              <th className={head}>Change</th>
            </tr>
          </thead>
          <tbody>
            {periodLabels(g.labels).map((label, i) => {
              const p = g.priceFluctuationData[i]
              return (
                <tr key={label} className="border-b border-border/50">
                  <td className={cell}>{label}</td>
                  <td className={cell}>{p && p.priceFrom && p.priceTo ? `${euro(p.priceFrom)} → ${euro(p.priceTo)}` : '—'}</td>
                  <td className={`${cell} ${p && p.percentage < 0 ? 'text-rose-400' : p && p.percentage > 0 ? 'text-emerald-400' : ''}`}>
                    {p ? `${p.percentage > 0 ? '+' : ''}${p.percentage} %` : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )
    }
    case 'offersVolume': {
      const g = data.offersVolume
      if (!g) return null
      return (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className={head}>Period from</th>
              <th className={head}>Offers added</th>
            </tr>
          </thead>
          <tbody>
            {periodLabels(g.labels).map((label, i) => (
              <tr key={label} className="border-b border-border/50">
                <td className={cell}>{label}</td>
                <td className={cell}>{g.offerVolumes[i] ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )
    }
  }
}

/** One statistics chart in a card, with a table view (keyboard and screen readers) and an empty state. */
export function StatChart({ chartKey, title, description, data, onPick }: StatChartProps) {
  const [asTable, setAsTable] = useState(false)
  const titleId = useId()
  const spec = useMemo(() => buildChart(chartKey, data, onPick), [chartKey, data, onPick])
  const hasData = chartHasData(data, chartKey)
  const pickable = chartKey === 'median' || chartKey === 'minMax'

  return (
    <section aria-labelledby={titleId} className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id={titleId} className="font-semibold">
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            {description}
            {pickable && hasData && ' Click a point to see those offers.'}
          </p>
        </div>
        {hasData && (
          <button
            type="button"
            onClick={() => setAsTable((t) => !t)}
            aria-pressed={asTable}
            className="min-h-9 rounded-lg border border-border px-3 text-xs font-medium text-muted transition hover:border-muted hover:text-text"
          >
            {asTable ? 'Show chart' : 'Show table'}
          </button>
        )}
      </div>
      <div className="mt-4">
        {!hasData || !spec ? (
          <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border px-4 text-center text-sm text-muted">
            No offers in this period. Try a longer period or fewer filters.
          </div>
        ) : asTable ? (
          <div className="max-h-72 overflow-auto">
            <ChartTable chartKey={chartKey} data={data} onPick={onPick} />
          </div>
        ) : (
          <div className="relative h-56 sm:h-64" role="img" aria-label={`${title} chart. Use "Show table" for the values.`}>
            {spec.type === 'line' ? (
              <Line data={spec.data as ChartData<'line'>} options={spec.options as ChartOptions<'line'>} />
            ) : (
              <Bar data={spec.data as ChartData<'bar'>} options={spec.options as ChartOptions<'bar'>} />
            )}
          </div>
        )}
      </div>
    </section>
  )
}
