import * as Plot from '@observablehq/plot'
import scenariosData from '../../data/scenarios.json'
import { PlotChart } from '../../components/PlotChart'
import { DataTable } from '../../components/DataTable'
import { formatDollars, formatUnits } from '../../utils/format'
import { displayLabel, displayName } from '../../utils/displayLabel'
import { COUNTS_CHARGEBACKS } from '../../utils/basis'
import { FINDINGS } from '../../utils/findings'
import './Chapter4.css'

const { walmart_volume_curve, walmart_inflection_volume } = scenariosData

export function Chapter4() {
  const renderChart = (_container: HTMLDivElement) => {
    return Plot.plot({
      marks: [
        // Main declining line
        Plot.lineY(walmart_volume_curve, {
          x: 'volume_units',
          y: 'marginal_contribution_per_unit',
          stroke: 'var(--color-navy)',
          strokeWidth: 2.5,
          curve: 'monotone-x',
        }),
        // Dots at each data point
        Plot.dot(walmart_volume_curve, {
          x: 'volume_units',
          y: 'marginal_contribution_per_unit',
          fill: 'var(--color-navy)',
          r: 4,
        }),
        // Zero line (break-even reference)
        Plot.ruleY([0], {
          stroke: 'var(--color-reference)',
          strokeDasharray: '4 3',
          strokeWidth: 1.5,
        }),
        // Inflection point reference line
        Plot.ruleX([walmart_inflection_volume], {
          stroke: 'var(--color-red)',
          strokeDasharray: '4 3',
          strokeWidth: 1.5,
        }),
        // Hover tooltip
        Plot.tip(walmart_volume_curve, Plot.pointerX({
          x: 'volume_units',
          y: 'marginal_contribution_per_unit',
          title: (d) => `${formatUnits(d.volume_units)} units\n${formatDollars(d.marginal_contribution_per_unit)}/unit`,
        })),
      ],
      x: {
        label: `Annual ${displayLabel('Walmart')} volume (units shipped)`,
        tickFormat: (v: number) => formatUnits(v),
      },
      y: {
        label: 'Average contribution per unit ($)',
        tickFormat: (v: number) => formatDollars(v),
      },
      style: {
        fontFamily: 'var(--font-sans)',
        fontSize: '13px',
        background: 'transparent',
      },
      marginLeft: 80,
      height: 420,
      // Room for the axis title below the 13px tick labels; Plot's default 30px puts the title on top of them.
      marginBottom: 46,
    })
  }

  return (
    <div className="ch4">
      <p className="ch4-framing prose">
        More {displayLabel('Walmart')} volume does not mean more contribution. Trade spend and chargebacks scale faster than revenue. {FINDINGS.scaleTrap} The {displayLabel('Walmart')}'s velocity requirements push brands up that curve year over year.
      </p>
      <div className="ch4-chart-container">
        <PlotChart
          render={renderChart}
          ariaLabel={`Line chart showing ${displayLabel('Walmart')} average contribution per unit declining as volume increases`}
        />
      </div>
      <div className="ch4-annotation">
        <span className="ch4-annotation__line" /> Scale trap threshold: ~{formatUnits(walmart_inflection_volume)} units
      </div>
      <p className="ch4-footnote prose">
        Anchored to Cinderhaven's observed FY2024-2026 economics with the {displayLabel('Walmart')}: {FINDINGS.scaleAnchor}. Volumes above current are modeled: trade-deduction{COUNTS_CHARGEBACKS ? ' and chargeback' : ''} rates escalate with volume at an assumed 1.8× promotional elasticity, while COGS and fixed costs are held constant per unit. Average contribution per unit includes trade spend, chargebacks, slotting amortization, and swell at the applicable volume tier.
      </p>

      {/* Screen-reader data table */}
      <DataTable
        caption={`${displayName('Walmart')} average contribution per unit at each volume tier`}
        columns={[
          { key: 'volume_units', label: 'Volume (units)', format: (v) => formatUnits(v as number) },
          { key: 'marginal_contribution_per_unit', label: 'Average Contribution per Unit ($)', format: (v) => formatDollars(v as number) },
        ]}
        data={walmart_volume_curve as Record<string, unknown>[]}
      />
    </div>
  )
}
