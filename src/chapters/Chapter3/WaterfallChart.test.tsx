import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, act } from '@testing-library/react'
import { WaterfallChart } from './WaterfallChart'
import type { WaterfallStep } from './WaterfallChart'

const sampleSteps: WaterfallStep[] = [
  { label: 'Gross Revenue', value: 1000, cumulative: 1000 },
  { label: 'Deduction A', value: -200, cumulative: 800 },
  { label: 'Net Revenue', value: 0, cumulative: 800, is_subtotal: true },
  { label: 'COGS', value: -500, cumulative: 300 },
  { label: 'Contribution', value: 0, cumulative: 300, is_total: true },
]

describe('WaterfallChart', () => {
  it('renders with valid steps data', () => {
    const { container } = render(
      <WaterfallChart title="Test Channel" steps={sampleSteps} />
    )
    expect(container.querySelector('.waterfall-chart')).toBeTruthy()
    expect(container.querySelector('.waterfall-chart__title')?.textContent).toBe('Test Channel')
  })

  it('does not error with an empty steps array', () => {
    expect(() =>
      render(<WaterfallChart title="Empty" steps={[]} />)
    ).not.toThrow()
  })

  it('renders the chart title', () => {
    const { getByText } = render(
      <WaterfallChart title="Walmart" steps={sampleSteps} />
    )
    expect(getByText('Walmart')).toBeTruthy()
  })
})

describe('WaterfallChart resize redraw', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('redraws at the new container width after a debounced resize, and disconnects on unmount', () => {
    vi.useFakeTimers()
    let width = 900
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width)
    let fire: () => void = () => {}
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      constructor(cb: () => void) { fire = cb }
      observe() {}
      disconnect() { disconnect() }
    })

    const { container, unmount } = render(<WaterfallChart title="T" steps={sampleSteps} />)
    const svgWidth = () => container.querySelector('[data-chart-container] svg')?.getAttribute('width')
    expect(svgWidth()).toBe('900')

    width = 700
    act(() => { fire() })
    expect(svgWidth()).toBe('900') // debounced: not yet
    act(() => { vi.advanceTimersByTime(200) })
    expect(svgWidth()).toBe('700')

    unmount()
    expect(disconnect).toHaveBeenCalled()
  })
})
