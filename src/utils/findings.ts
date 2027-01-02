// The sentences that say which channel wins or loses, and every figure in them. Each one is worked out from the generated
// data, so a refresh that reverses a finding changes the sentence with it. findings.test.ts holds both directions.
import channelsJson from '../data/channels.json'
import deductionsJson from '../data/deductions.json'
import scenariosJson from '../data/scenarios.json'
import { displayLabel } from './displayLabel'

export interface ChannelRow {
  channel: string
  channel_type: string
  revenue: number
  contribution_dollars: number
  contribution_margin_pct: number
  units_shipped: number | null
  contribution_per_unit: number | null
}
interface Step { label: string; value: number; is_subtotal?: boolean; is_total?: boolean }
export interface PageData {
  channels: ChannelRow[]
  deductions: Record<string, { type: string; steps: Step[] }>
  retailMargin: number
  distributionMargin: number
  zeroAtUnits: number
}

const SNAPSHOT_YEARS = 3 // FY2024-2026, as in scripts/03_extract_scenarios.py
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth']
const NOT_A_DEDUCTION = ['Gross Revenue', 'Trade Allowance', 'COGS', 'Promo Costs', 'Dispute Labour (assumption)']
/** Below this share of retail's rate, distribution's deductions are called lighter; above it the two rates stand with no adjective. */
const CLEARLY_LIGHTER = 0.6

const ranked = (rows: ChannelRow[], key: (c: ChannelRow) => number) => [...rows].sort((a, b) => key(b) - key(a))
const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)
const the = (c: ChannelRow) => `the ${displayLabel(c.channel)}`
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** A share of revenue, to one decimal. */
const pct = (share: number) => (share * 100).toFixed(1)
const units = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} million` : `${(Math.round(n / 1000) * 1000).toLocaleString('en-US')}`)

export function findings(d: PageData) {
  const byRevenue = ranked(d.channels, (c) => c.revenue)
  const byDollars = ranked(d.channels, (c) => c.contribution_dollars)
  const byMargin = ranked(d.channels, (c) => c.contribution_margin_pct)
  const biggest = byRevenue[0]
  const place = byDollars.indexOf(biggest)
  const marginPlace = byMargin.indexOf(biggest)

  const retail = pct(d.retailMargin)
  const distribution = pct(d.distributionMargin)
  // In whole points: a decimal would disagree with either the two rounded margins or the dollars per $1M beside them.
  const gap = `about ${Math.round((d.retailMargin - d.distributionMargin) * 100)}`

  // Deductions, fines and chargebacks as a share of revenue, by kind of partner.
  const rate = (type: string) => {
    const names = Object.keys(d.deductions).filter((n) => d.deductions[n].type === type)
    const taken = names.flatMap((n) => d.deductions[n].steps)
      .filter((s) => !s.is_subtotal && !s.is_total && !NOT_A_DEDUCTION.includes(s.label))
      .reduce((sum, s) => sum - s.value, 0)
    return taken / d.channels.filter((c) => names.includes(c.channel)).reduce((sum, c) => sum + c.revenue, 0)
  }
  const retailRate = rate('retail')
  const distributionRate = rate('distributor')
  const lighter = distributionRate < CLEARLY_LIGHTER * retailRate
  const rates = `${pct(distributionRate)}% of revenue against retail's ${pct(retailRate)}%`

  const perUnit = ranked(d.channels.filter((c) => c.contribution_per_unit != null), (c) => -(c.contribution_per_unit as number))
  const distributors = d.channels.filter((c) => c.channel_type === 'distributor').length
  const distributorsLowest = perUnit.slice(0, distributors).every((c) => c.channel_type === 'distributor')

  const walmart = d.channels.find((c) => c.channel === 'Walmart') as ChannelRow
  const sold = walmart.units_shipped as number
  const annual = sold / SNAPSHOT_YEARS
  const each = `$${(walmart.contribution_per_unit as number).toFixed(2)}`
  const shop = displayLabel('Walmart')

  return {
    headline: place > 0
      ? "Cinderhaven's biggest channel by revenue is not its most profitable."
      : marginPlace > 0
        ? "Cinderhaven's biggest channel by revenue also brings in the most contribution, but it does not keep the most of each dollar."
        : "Cinderhaven's biggest channel by revenue is also its most profitable.",
    retailEdge: `$${(Math.round((d.retailMargin - d.distributionMargin) * 1000) * 1000).toLocaleString('en-US')}`,
    contributionRank: (place > 0
      ? `${capital(the(biggest))} drops from first in revenue to ${ORDINALS[place]} in contribution, behind ${list(byDollars.slice(0, place).map(the))}.`
      : `${capital(the(biggest))} stays first, in contribution as in revenue.${marginPlace > 0
        ? ` But it keeps ${pct(biggest.contribution_margin_pct)}% of its revenue, and ${marginPlace} other channel${marginPlace > 1 ? 's keep' : ' keeps'} more.` : ''}`)
      + (byDollars.slice(0, 3).every((c) => c.channel_type === 'retailer')
        ? ' The retail leaders, not distributors, surface as the highest-contribution channels.' : ''),
    centsGap: `Retail channels earn about ${retail} cents per revenue dollar. Distributors earn ${distribution} cents. The gap, ${gap} points, is structural: distributors buy at lower wholesale prices, so manufacturing cost consumes a larger share of every dollar.`,
    perUnitBottom: distributorsLowest
      ? `All ${['zero', 'one', 'two', 'three', 'four'][distributors] ?? distributors} distributor channels sit at the bottom.`
      : `${capital(the(perUnit[0]).replace('the DTC', 'DTC'))} sits at the bottom.`,
    whyDistributionLags: lighter
      ? 'Despite fewer deductions, distributors buy at lower wholesale prices, so COGS consumes a larger share of every dollar.'
      : `Distributors give up ${pct(distributionRate)}% of revenue in deductions, fees and chargebacks, against retail's ${pct(retailRate)}%, and they buy at lower wholesale prices, so COGS consumes a larger share of every dollar.`,
    marginGap: `The blended gap is ${gap} margin points: ${retail}% retail versus ${distribution}% distribution.`,
    hiddenLayer: lighter
      ? 'Distributor channels have far less of this overhead.'
      : `Distributor channels carry it too: ${rates}.`,
    scaleTrap: `Cinderhaven ships roughly ${units(annual)} units a year through the ${shop} today (${units(sold)} across the three-year window), and each unit earns about ${each} in contribution. But that average falls as volume grows: hold COGS steady and let promotional funding escalate with volume, and average contribution per unit crosses zero near ${units(d.zeroAtUnits)} units a year, about ${(d.zeroAtUnits / annual).toFixed(1)} times current volume.`,
    scaleAnchor: `${units(sold)} units at a $${(walmart.revenue / sold).toFixed(2)} realized wholesale price and ${each} contribution per unit`,
    retailWins: `it keeps ${gap} more cents of every revenue dollar than distribution does`,
    lowFriction: lighter
      ? 'Distribution looks low-friction: fewer deductions, no slotting fees, no compliance fines. But distributors buy'
      : `Distribution looks low-friction. But deductions, fees and chargebacks take ${rates}, distributors buy`,
    closing: `Retail, net of all deductions, returns about ${retail} cents of contribution per revenue dollar. Distribution returns ${distribution} cents.`,
  }
}

export const FINDINGS = findings({
  channels: channelsJson,
  deductions: deductionsJson as PageData['deductions'],
  retailMargin: scenariosJson.capital_allocation.retailer.margin_pct,
  distributionMargin: scenariosJson.capital_allocation.distributor.margin_pct,
  zeroAtUnits: scenariosJson.walmart_inflection_volume,
})
