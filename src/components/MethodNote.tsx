import method from '../data/method.json'
import './MethodNote.css'

// Every figure is computed by scripts/01_extract_channel_data.py (build_method);
// this component states none of its own.

const dollars = (v: number) =>
  `${v < 0 ? '−' : ''}$${Math.abs(Math.round(v)).toLocaleString('en-US')}`
const points = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`

export function MethodNote() {
  const rows = method.bridge
  return (
    <div className="method-note">
      <p className="method-note__prose prose">
        Contribution is revenue minus cost of goods, every retailer and distributor deduction, promotional
        spend, and, for direct-to-consumer, shipping and fulfilment, platform and payment fees, refunds and
        chargebacks. It then subtracts dispute labour. Deductions are counted before any money recovered
        through disputes.
      </p>
      <p className="method-note__prose prose">
        Dispute labour is an assumption, not a recorded cost: {method.labour_hours_per_chargeback} hours at $
        {method.labour_rate} for every chargeback, whether or not it was disputed. Chapter 3 shows it as its
        own step. Across all channels, FY2024–2026, the margin is {method.margin_before_labour_pct.toFixed(2)}%
        before it and {method.margin_pct.toFixed(2)}% after it. Recorded dispute hours in the data run higher: {Math.round(method.recorded_dispute_hours_3yr).toLocaleString('en-US')} hours across all
        channels over FY2024–2026, in an earlier pull of the data, against{' '}
        {Math.round(method.assumed_dispute_hours_3yr).toLocaleString('en-US')} assumed here. Labour here is
        therefore likely understated.
      </p>
      <p className="method-note__prose prose">
        Figures were built from the {method.data_copy_date} data copy and not re-checked against the
        live database.
      </p>
      <p className="method-note__prose prose">
        The Cinderhaven canon reports a commercial contribution margin of {method.canon_pct}%. It nets
        dispute recoveries, subtracts chargeback dollars and counts no labour. The bridge below, in
        three-year totals, accounts for the difference. The last adjusting line could not be split further
        from the data this piece holds.
      </p>
      <table className="method-note__table">
        <thead>
          <tr>
            <th>Step</th>
            <th className="method-note__num">FY2024–2026 $</th>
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
