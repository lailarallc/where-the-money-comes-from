import method from '../data/method.json'
import { COUNTS_ALLOWANCE, PROMO_IN_DATA, type Basis } from '../utils/basis'
import './MethodNote.css'

/** Under every chapter that shows a contribution figure: what it counts, and the margin before the trade allowance. */
export function BasisNote({ detail }: { detail?: string }) {
  if (!COUNTS_ALLOWANCE) return null
  const before = (method as Basis).margin_before_allowance_pct as number
  return (
    <p className="method-note__prose prose" data-testid="basis-note">
      Contribution here counts the trade allowance retailers and distributors take. Across these channels the margin is{' '}
      {method.margin_pct.toFixed(1)}% after the allowance and {before.toFixed(1)}% before it.
      {detail ? ` ${detail}` : ''} Cost of goods is the standard manufacturing cost, before inbound freight and overhead.
      {PROMO_IN_DATA ? '' : ' What promotions cost is not in this data.'}
    </p>
  )
}
