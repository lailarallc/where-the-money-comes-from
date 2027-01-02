import { useCallback, useEffect, useRef, useState } from 'react'
import * as Plot from '@observablehq/plot'
import { PlotChart } from '../../components/PlotChart'
import { formatDollars } from '../../utils/format'

export interface WaterfallStep {
  label: string
  value: number
  cumulative: number
  is_subtotal?: boolean
  is_total?: boolean
}

export interface WaterfallChartProps {
  title: string
  steps: WaterfallStep[]
  ariaLabel?: string
}

const OPERATING_COST_LABELS = new Set([
  'COGS',
  'Shipping & Fulfillment',
  'Platform & Payment Fees',
  'Promo Costs',
  'Dispute Labour (assumption)',
])

/** What the chart calls two steps of the data: the labour is charged on every chargeback, not on disputes. */
const SHOWN_LABEL: Record<string, string> = {
  'Dispute Labour (assumption)': 'Chargeback Labour (assumed)',
  'Before Dispute Labour': 'Before Chargeback Labour',
}

function getBarColor(step: WaterfallStep, index: number): string {
  if (step.is_subtotal || step.is_total) return 'var(--color-navy)'
  if (index === 0) return 'var(--color-hk-35)'
  // Operating cost steps: reference grey. Distinct from trade deductions below.
  if (OPERATING_COST_LABELS.has(step.label)) {
    return 'var(--color-reference)'
  }
  // Trade deductions: neutral muted blue. Brand red is reserved for thin rules
  // and labels only — never a background fill (Lailara design system).
  return 'var(--color-navy-light)'
}

/** Wait this long after the last resize before redrawing. */
const RESIZE_DEBOUNCE_MS = 150

export function WaterfallChart({ title, steps, ariaLabel }: WaterfallChartProps) {
  // The chart is drawn at its container's width (below), so it must be redrawn
  // when that width changes, including crossing the 640px scroll breakpoint.
  // sizeKey only drives the redraw; the draw reads the live width itself.
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [sizeKey, setSizeKey] = useState('')

  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper || typeof ResizeObserver === 'undefined') return
    let timer: ReturnType<typeof setTimeout> | undefined
    const observer = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        // The scroll breakpoint is a viewport width, so key on that as well.
        setSizeKey(`${wrapper.clientWidth}:${window.innerWidth <= 640}`)
      }, RESIZE_DEBOUNCE_MS)
    })
    observer.observe(wrapper)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [])

  const renderChart = useCallback(
    (container: HTMLDivElement) => {
      if (steps.length === 0) return null

      const barData = steps.map((step, i) => {
        let y1: number
        let y2: number

        if (step.is_subtotal || step.is_total) {
          y1 = 0
          y2 = step.cumulative
        } else if (i === 0) {
          y1 = 0
          y2 = step.cumulative
        } else {
          const prev = steps[i - 1].cumulative
          y1 = Math.min(prev, step.cumulative)
          y2 = Math.max(prev, step.cumulative)
        }

        return {
          ...step,
          label: SHOWN_LABEL[step.label] ?? step.label,
          y1,
          y2,
          fill: getBarColor(step, i),
        }
      })

      const maxVal = Math.max(...barData.map(d => d.y2))

      const chart = Plot.plot({
        marks: [
          Plot.barY(barData, {
            x: 'label',
            y1: 'y1',
            y2: 'y2',
            fill: 'fill',
            title: (d) => `${d.label}: ${formatDollars(d.cumulative)}`,
          }),
          Plot.text(barData, {
            x: 'label',
            y: (d) => d.y2 + maxVal * 0.02,
            text: (d) => formatDollars(d.cumulative),
            textAnchor: 'middle',
            // Sit above the bar top rather than centred on it.
            lineAnchor: 'bottom',
            dy: -3,
            fontSize: 12,
            fill: 'var(--color-text-primary)',
          }),
          Plot.ruleY([0]),
        ],
        x: {
          // Waterfall order, not Plot's default alphabetical ordinal domain
          domain: barData.map((d) => d.label),
          label: null,
          tickRotate: -35,
        },
        y: {
          label: 'Dollars',
          tickFormat: formatDollars,
          grid: true,
        },
        // Room for the y-axis title above the top tick label; Plot's default 20px puts it on the tick.
        marginTop: 32,
        // Fits the longest rotated step label at 12px.
        marginBottom: 104,
        marginLeft: 60,
        marginRight: 16,
        // Drawn at the container's own width so the SVG is not scaled down and
        // text renders at its 12px design-system minimum. Below 640px the chart
        // keeps 640px and its container scrolls (App.css).
        width: window.innerWidth <= 640 ? 640 : container.clientWidth || 640,
        height: 320,
        style: {
          fontFamily: 'var(--font-sans)',
          fontSize: '12px',
          background: 'transparent',
          overflow: 'visible',
        },
      })

      return chart
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [steps, sizeKey]
  )

  return (
    <div className="waterfall-chart" ref={wrapperRef}>
      <h3 className="waterfall-chart__title">{title}</h3>
      <PlotChart
        render={renderChart}
        ariaLabel={ariaLabel ?? `Waterfall chart: ${title}`}
      />
    </div>
  )
}
