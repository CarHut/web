/**
 * Chart.js setup for the compare page: registers only the parts in use and builds the data /
 * options of each statistics chart in the Midnight + Amber palette (readable on the dark surface).
 */
import {
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js'
import type { ComparisonGraphsData } from '../api/types'
import { euro, formatDay, type ChartKey, type PricePoint } from './stats'

Chart.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend)

export const COLORS = {
  text: '#F4F4F5',
  muted: '#A1A1AA',
  grid: 'rgba(161, 161, 170, 0.14)',
  surface: '#1B1C20',
  accent: '#F5A524',
  sky: '#38BDF8',
  rose: '#FB7185',
  emerald: '#34D399',
}

Chart.defaults.color = COLORS.muted
Chart.defaults.borderColor = COLORS.grid
Chart.defaults.font.family = 'Inter, ui-sans-serif, system-ui, sans-serif'

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const compactEuro = (value: number | string) => `${compact.format(Number(value))} €`

const baseOptions = (yLabel: (v: number | string) => string): ChartOptions<'line' | 'bar'> => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 250 },
  interaction: { mode: 'nearest', intersect: true },
  plugins: {
    legend: { labels: { boxWidth: 12, boxHeight: 12, color: COLORS.text } },
    tooltip: {
      backgroundColor: '#0F1012',
      borderColor: '#2A2C31',
      borderWidth: 1,
      titleColor: COLORS.text,
      bodyColor: COLORS.text,
      padding: 10,
    },
  },
  scales: {
    x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 12 } },
    y: { beginAtZero: false, ticks: { callback: yLabel } },
  },
})

export const periodLabels = (labels: string[]) => labels.map(formatDay)

export interface ChartSpec {
  type: 'line' | 'bar'
  data: ChartData<'line' | 'bar', unknown[]>
  options: ChartOptions<'line' | 'bar'>
}

/**
 * Data and options of one chart. `onPick` is called when a median / min / max point is clicked
 * (the same points are reachable with the keyboard through the chart's table).
 */
export function buildChart(key: ChartKey, data: ComparisonGraphsData, onPick: (point: PricePoint) => void): ChartSpec | null {
  switch (key) {
    case 'median': {
      const g = data.median
      if (!g) return null
      const labels = periodLabels(g.labels)
      const options = baseOptions(compactEuro)
      options.plugins!.legend = { display: false }
      options.plugins!.tooltip = { ...options.plugins!.tooltip, callbacks: { label: (ctx) => `Median: ${euro(ctx.parsed.y)}` } }
      options.onClick = (_event, elements) => {
        const el = elements[0]
        const value = el ? g.medianPrices[el.index] : null
        if (el && value !== null && value !== undefined) {
          onPick({ type: 'median', value, label: `Median ${euro(value)} · ${labels[el.index]}` })
        }
      }
      return {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Median price',
              data: g.medianPrices,
              borderColor: COLORS.accent,
              backgroundColor: COLORS.accent,
              pointBackgroundColor: COLORS.accent,
              pointRadius: 5,
              pointHoverRadius: 7,
              tension: 0.3,
              spanGaps: true,
            },
          ],
        },
        options,
      }
    }
    case 'minMax': {
      const g = data.minMax
      if (!g) return null
      const labels = periodLabels(g.labels)
      // The backend uses -1 for offers without a price; those are not a real minimum.
      const min = g.minMaxData.map(([v]) => (v === null || v < 0 ? null : v))
      const max = g.minMaxData.map(([, v]) => (v === null || v < 0 ? null : v))
      const options = baseOptions(compactEuro)
      options.plugins!.tooltip = {
        ...options.plugins!.tooltip,
        callbacks: { label: (ctx) => `${ctx.dataset.label}: ${euro(ctx.parsed.y)}` },
      }
      options.onClick = (_event, elements) => {
        const el = elements[0]
        if (!el) return
        const type = el.datasetIndex === 0 ? 'min' : 'max'
        const value = (type === 'min' ? min : max)[el.index]
        if (value !== null) {
          onPick({ type, value, label: `${type === 'min' ? 'Cheapest' : 'Most expensive'} ${euro(value)} · ${labels[el.index]}` })
        }
      }
      return {
        type: 'line',
        data: {
          labels,
          datasets: [
            { label: 'Cheapest', data: min, borderColor: COLORS.sky, backgroundColor: COLORS.sky, pointRadius: 5, pointHoverRadius: 7, tension: 0.3, spanGaps: true },
            { label: 'Most expensive', data: max, borderColor: COLORS.rose, backgroundColor: COLORS.rose, pointRadius: 5, pointHoverRadius: 7, tension: 0.3, spanGaps: true },
          ],
        },
        options,
      }
    }
    case 'priceDistribution': {
      const g = data.priceDistribution
      if (!g) return null
      const colors = [COLORS.emerald, COLORS.accent, COLORS.rose]
      const options = baseOptions((v) => String(v))
      options.scales = { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } } }
      return {
        type: 'bar',
        data: {
          labels: periodLabels(g.labels),
          datasets: g.graphLabels.map((label, i) => ({
            label,
            data: g.priceDistributionData.map((row) => row[i] ?? 0),
            backgroundColor: colors[i % colors.length],
            borderRadius: 4,
          })),
        },
        options,
      }
    }
    case 'priceFluctuation': {
      const g = data.priceFluctuation
      if (!g) return null
      const points = g.priceFluctuationData
      const options = baseOptions(compactEuro)
      options.plugins!.legend = { display: false }
      options.plugins!.tooltip = {
        ...options.plugins!.tooltip,
        callbacks: {
          label: (ctx) => {
            const p = points[ctx.dataIndex]
            const sign = p.percentage > 0 ? '+' : ''
            return `${sign}${p.percentage} % · ${euro(p.priceFrom)} → ${euro(p.priceTo)}`
          },
        },
      }
      return {
        type: 'bar',
        data: {
          labels: periodLabels(g.labels),
          datasets: [
            {
              label: 'Price change',
              data: points.map((p) => (p.priceFrom && p.priceTo ? [p.priceFrom, p.priceTo] : null)),
              backgroundColor: points.map((p) => (p.percentage < 0 ? COLORS.rose : COLORS.emerald)),
              borderRadius: 4,
              minBarLength: 3,
            },
          ],
        },
        options,
      }
    }
    case 'offersVolume': {
      const g = data.offersVolume
      if (!g) return null
      const options = baseOptions((v) => String(v))
      options.plugins!.legend = { display: false }
      options.scales!.y = { beginAtZero: true, ticks: { precision: 0 } }
      return {
        type: 'bar',
        data: {
          labels: periodLabels(g.labels),
          datasets: [{ label: 'Offers added', data: g.offerVolumes, backgroundColor: COLORS.accent, borderRadius: 4 }],
        },
        options,
      }
    }
  }
}
