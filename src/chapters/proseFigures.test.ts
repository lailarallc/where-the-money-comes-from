// Guards the figures typed into chapter prose against the generated JSON.
// The prose is hand-written, so a pipeline refresh can move a number in
// channels.json / scenarios.json / method.json and leave the copy stale.
// Each test recomputes the figure from the data and looks for it, as
// written, in the chapter source.
import { describe, it, expect } from 'vitest'
import channels from '../data/channels.json'
import scenarios from '../data/scenarios.json'
import method from '../data/method.json'
import ch1Src from './Chapter1/Chapter1.tsx?raw'
import ch2Src from './Chapter2/Chapter2.tsx?raw'
import ch3Src from './Chapter3/Chapter3.tsx?raw'
import ch4Src from './Chapter4/Chapter4.tsx?raw'
import ch5Src from './Chapter5/Chapter5.tsx?raw'

const SNAPSHOT_YEARS = 3 // FY2024-2026, as in scripts/03_extract_scenarios.py

const retailCents = Math.round(scenarios.capital_allocation.retailer.margin_pct * 100)
const distCents = Math.round(scenarios.capital_allocation.distributor.margin_pct * 100)

const walmart = channels.find((c) => c.channel === 'Walmart')!
const millions = (n: number) => (n / 1_000_000).toFixed(1)

describe('chapter prose figures match the generated data', () => {
  it('Chapter 1 retail vs distributor cents and gap', () => {
    expect(ch1Src).toContain(`roughly ${retailCents} cents per revenue dollar`)
    expect(ch1Src).toContain(`Distributors earn ${distCents} cents`)
    expect(ch1Src).toContain(`The ${retailCents - distCents}-point gap`)
  })

  it('Chapter 2 blended margin points', () => {
    expect(ch2Src).toContain(`${retailCents}% retail versus ${distCents}% distribution`)
  })

  it('Chapter 3 dispute labour assumption', () => {
    const phrase = `${method.labour_hours_per_chargeback} hours at $${method.labour_rate}`
    expect(ch3Src).toContain(phrase)
  })

  it('Chapter 4 Walmart volume, price, contribution and threshold', () => {
    const annualThousands = Math.round(walmart.units_shipped / SNAPSHOT_YEARS / 1000)
    expect(ch4Src).toContain(`roughly ${annualThousands.toLocaleString('en-US')},000 units a year`)
    expect(ch4Src).toContain(`${millions(walmart.units_shipped)} million across the three-year window`)
    expect(ch4Src).toContain(`${millions(walmart.units_shipped)}M units`)
    expect(ch4Src).toContain(`$${(walmart.revenue / walmart.units_shipped).toFixed(2)} realized wholesale price`)
    expect(ch4Src).toContain(`about $${walmart.contribution_per_unit.toFixed(2)} in contribution`)
    expect(ch4Src).toContain(`$${walmart.contribution_per_unit.toFixed(2)} contribution per unit`)
    expect(ch4Src).toContain(`crosses zero near ${millions(scenarios.walmart_inflection_volume)} million units`)
  })

  it('Chapter 5 retail vs distribution cents', () => {
    expect(ch5Src).toContain(`roughly ${retailCents} cents of contribution`)
    expect(ch5Src).toContain(`Distribution returns ${distCents} cents`)
  })
})
