import { describe, expect, it } from 'vitest'
import deductions from '../data/deductions.json'
import scenarios from '../data/scenarios.json'
import channels from '../data/channels.json'
import { FINDINGS, findings, type PageData } from './findings'

const row = (channel: string, channel_type: string, revenue: number, margin: number, perUnit: number) => ({
  channel, channel_type, revenue, contribution_dollars: revenue * margin, contribution_margin_pct: margin,
  units_shipped: channel === 'Walmart' ? 9_000_000 : 1, contribution_per_unit: perUnit,
})
const taken = (type: string, amount: number) => ({
  type, steps: [{ label: 'Gross Revenue', value: 100 }, { label: 'Trade Allowance', value: -15 }, { label: 'Chargebacks', value: -amount },
    { label: 'Net Revenue', value: 0, is_subtotal: true }, { label: 'COGS', value: -40 }],
})
// Every number here is made up. The biggest channel leads on dollars, one channel keeps more of each, and distribution's deductions are close to retail's.
const now: PageData = {
  channels: [row('Walmart', 'retailer', 100, 0.3, 1.2), row('Kroger', 'retailer', 50, 0.4, 1.1), row('Costco', 'retailer', 49, 0.2, 3),
    row('UNFI', 'distributor', 20, 0.25, 0.9), row('DTC', 'dtc', 5, 0.1, 1.5)],
  deductions: { Walmart: taken('retail', 5), UNFI: taken('distributor', 1) },
  retailMargin: 0.7004, distributionMargin: 0.6096, zeroAtUnits: 12_000_000,
}
const change = (over: Partial<PageData>) => findings({ ...now, ...over })

describe('the sentences follow the data', () => {
  it('the biggest channel: behind on dollars, ahead on dollars only, or ahead on both', () => {
    const channel = (margin: number) => change({ channels: [row('Walmart', 'retailer', 100, margin, 1.2), ...now.channels.slice(1)] })
    expect(channel(0.1).contributionRank).toContain('The national mass retailer drops from first in revenue to second in contribution, behind the conventional grocer.')
    expect(channel(0.1).headline).toContain('is not its most profitable')
    expect(findings(now).contributionRank).toContain('stays first, in contribution as in revenue. But it keeps 30.0% of its revenue, and 1 other channel keeps more.')
    expect(findings(now).headline).toContain('does not keep the most of each dollar')
    expect(channel(0.9).headline).toContain('is also its most profitable')
    expect(channel(0.9).contributionRank).not.toContain('But')
  })

  it('retail leads only when the three highest are retailers', () => {
    expect(findings(now).contributionRank).toContain('The retail leaders, not distributors')
    const big = [...now.channels.slice(0, 3), row('UNFI', 'distributor', 90, 0.25, 0.9)]
    expect(change({ channels: big }).contributionRank).not.toContain('The retail leaders')
  })

  it('distribution: close to retail on deductions, or far lighter', () => {
    const close = findings(now)
    expect(close.hiddenLayer).toBe("Distributor channels carry nearly as much of it: 5.0% of revenue against retail's 5.0%.")
    expect(close.lowFriction).not.toContain('no compliance fines')
    const light = change({ deductions: { Walmart: taken('retail', 5), UNFI: taken('distributor', 0.2) } })
    expect(light.hiddenLayer).toContain('far less')
    expect(light.whyDistributionLags).toContain('Despite fewer deductions')
    expect(light.lowFriction).toContain('no compliance fines')
  })

  it('the bottom of the per-unit chart', () => {
    expect(findings(now).perUnitBottom).toBe('All one distributor channels sit at the bottom.')
    expect(change({ channels: [...now.channels.slice(0, 4), row('DTC', 'dtc', 5, 0.1, 0.1)] }).perUnitBottom).toBe('DTC sits at the bottom.')
  })

  it('the gap is given in whole points, so it agrees with the dollars per $1M', () => {
    const f = findings(now)
    expect(f.marginGap).toBe('The blended gap is about 9 margin points: 70.0% retail versus 61.0% distribution.')
    expect(f.centsGap).toContain('The gap, about 9 points, is structural')
    expect(f.retailWins).toContain('about 9 more cents')
    expect(f.retailEdge).toBe('$91,000')
  })

  it('volume reads in thousands below a million and in millions above it', () => {
    expect(findings(now).scaleTrap).toContain('roughly 3.0 million units a year')
    expect(findings(now).scaleTrap).toContain('near 12.0 million units a year, about 4.0 times current volume')
    const small = { ...now.channels[0], units_shipped: 2_801_000 }
    expect(change({ channels: [small, ...now.channels.slice(1)] }).scaleTrap).toContain('roughly 934,000 units a year')
  })
})

describe('the page reads the generated data', () => {
  it('uses the committed files', () => {
    const c = scenarios.capital_allocation
    expect(FINDINGS).toEqual(findings({
      channels, deductions: deductions as PageData['deductions'], retailMargin: c.retailer.margin_pct,
      distributionMargin: c.distributor.margin_pct, zeroAtUnits: scenarios.walmart_inflection_volume,
    }))
  })

  it('no manufacturing-cost claim the data does not hold: distribution pays more of its revenue for cost of goods', () => {
    const share = (type: string) => {
      const names = Object.entries(deductions).filter(([, v]) => v.type === type)
      const sum = (label: string) => names.reduce((s, [, v]) => s + Math.abs(v.steps.find((x) => x.label === label)!.value), 0)
      return sum('COGS') / sum('Gross Revenue')
    }
    expect(share('distributor')).toBeGreaterThan(share('retail'))
    const price = (type: string) => {
      const rows = channels.filter((x) => x.channel_type === type)
      return rows.reduce((s, x) => s + x.revenue, 0) / rows.reduce((s, x) => s + x.units_shipped, 0)
    }
    expect(price('distributor')).toBeLessThan(price('retailer'))
  })
})
