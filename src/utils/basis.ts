// What the margins on this page count. Both facts come from the data: a copy pulled before the trade allowance was
// counted has neither field, and the page then reads as it always has.
import methodJson from '../data/method.json'

export interface Basis {
  trade_allowance?: number
  margin_before_allowance_pct?: number
  canon_before_allowance_pct?: number
  promo_in_data?: boolean
}

const method = methodJson as Basis

export const COUNTS_ALLOWANCE = (method.trade_allowance ?? 0) > 0
export const PROMO_IN_DATA = method.promo_in_data ?? true

/** The costs a formula line names, with the trade allowance and promotion costs only where the figures hold them. */
export const ALLOWANCE_TERM = COUNTS_ALLOWANCE ? 'trade allowance, ' : ''
export const PROMO_TERM = PROMO_IN_DATA ? 'promo costs, ' : ''

export interface ChannelAllowance {
  channel: string
  contribution_margin_before_allowance_pct?: number
}

/** A table column for the margin before the allowance, or none when the data has no allowance. */
export const BEFORE_ALLOWANCE_COLUMN = COUNTS_ALLOWANCE
  ? [{
      key: 'contribution_margin_before_allowance_pct',
      label: 'Margin before trade allowance',
      format: (v: unknown) => (v == null ? 'No trade allowance' : `${((v as number) * 100).toFixed(1)}%`),
    }]
  : []
