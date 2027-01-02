import method from '../data/method.json'
import { ALLOWANCE_TERM, COUNTS_ALLOWANCE, COUNTS_CHARGEBACKS, PROMO_IN_DATA, type Basis } from '../utils/basis'
import './MethodNote.css'

// Every figure is computed by scripts/01_extract_channel_data.py (build_method);
// this component states none of its own.

const dollars = (v: number) =>
  `${Math.round(v) < 0 ? '−' : ''}$${Math.abs(Math.round(v)).toLocaleString('en-US')}`
const points = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`

export function MethodNote() {
  const rows = method.bridge
  const { margin_before_allowance_pct: before, canon_before_allowance_pct: companyBefore } = method as Basis
  const recorded = Math.round(method.recorded_dispute_hours_3yr)
  const assumed = Math.round(method.assumed_dispute_hours_3yr)
  return (
    <div className="method-note">
      <p className="method-note__prose prose">
        Contribution is revenue minus cost of goods, {ALLOWANCE_TERM}every retailer and distributor deduction{COUNTS_CHARGEBACKS ? ' and chargeback' : ''},
        {PROMO_IN_DATA ? ' promotional spend,' : ''} and, for direct-to-consumer, shipping and fulfilment, platform and payment fees, refunds and
        chargebacks. It then subtracts assumed labour on chargebacks. Deductions are counted before any money recovered
        through disputes.
      </p>
      {COUNTS_ALLOWANCE && (
        <p className="method-note__prose prose">
          The trade allowance is what retailers and distributors take off each order under their trade terms. The
          margin is {method.margin_pct.toFixed(2)}% after it and {before?.toFixed(2)}% before it. Cost of goods is
          the standard manufacturing cost, before inbound freight and overhead.
          {PROMO_IN_DATA ? '' : ' What promotions cost is not in this data, so nothing is subtracted for it.'}
        </p>
      )}
      <p className="method-note__prose prose">
        Labour on chargebacks is an assumption, not a recorded cost: {method.labour_hours_per_chargeback} hours at $
        {method.labour_rate} for every chargeback, whether or not it was disputed. Chapter 3 shows it as its
        own step. Across all channels, FY2024-2026, the margin is {method.margin_before_labour_pct.toFixed(2)}%
        before it and {method.margin_pct.toFixed(2)}% after it. Recorded dispute hours in the data run{' '}
        {recorded > assumed ? 'higher' : 'lower'}: {recorded.toLocaleString('en-US')} hours across all
        channels over FY2024-2026{COUNTS_ALLOWANCE ? '' : ', in an earlier pull of the data'}, against{' '}
        {assumed.toLocaleString('en-US')} assumed here. Labour here is
        therefore likely {recorded > assumed ? 'understated' : 'overstated'}.
      </p>
      <p className="method-note__prose prose">
        Figures were built from the {method.data_copy_date} data copy and not re-checked against the
        live database.
      </p>
      {COUNTS_ALLOWANCE ? (
        <p className="method-note__prose prose">
          Cinderhaven's company margin is {method.canon_pct.toFixed(2)}% after the trade allowance and{' '}
          {companyBefore?.toFixed(2)}% before the retailers' and distributors' share of it. Both are worked out
          from this data set for this page; neither is one of Cinderhaven's published reference figures. The company
          margin adds money recovered through disputes, counts no labour, and includes small accounts and Amazon. The bridge below, in three-year totals, goes from this piece to that figure. Points are of the
          company's revenue, and anything left over has its own line.
        </p>
      ) : (
        <p className="method-note__prose prose">
          The Cinderhaven canon reports a commercial contribution margin of {method.canon_pct}%. It nets
          dispute recoveries, subtracts chargeback dollars and counts no labour. The bridge below, in
          three-year totals, accounts for the difference. The last adjusting line could not be split further
          from the data this piece holds.
        </p>
      )}
      <table className="method-note__table">
        <thead>
          <tr>
            <th>Step</th>
            <th className="method-note__num">FY2024-2026 $</th>
            <th className="method-note__num">Points of revenue</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const isEnd = i === 0 || i === rows.length - 1
            return (
              <tr key={r.label} className={isEnd ? 'method-note__end' : undefined}>
                <td>{r.label}</td>
                <td className="method-note__num">{dollars(r.amount)}</td>
                <td className="method-note__num">{isEnd ? `${r.pts.toFixed(2)}%` : points(r.pts)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
