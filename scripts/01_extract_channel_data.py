#!/usr/bin/env python3
"""
01_extract_channel_data.py — Generate src/data/channels.json from data/snapshot.db.

Reads the local SQLite snapshot (no network required).
Run 00_export_snapshot.py first if you need to refresh the snapshot.

Output shape per channel:
  channel            str   — display name
  channel_type       str   — 'retailer' | 'distributor' | 'dtc'
  revenue            float — gross revenue
  contribution_dollars  float — revenue - cogs - trade allowance - deductions - chargebacks - promo - dispute labour
  contribution_margin_pct  float — contribution / revenue
  dispute_labour_dollars  float — assumed dispute labour (1.5 h x $35 per chargeback)
  contribution_margin_before_labour_pct  float — margin before that assumption
  trade_allowance_dollars, contribution_margin_before_allowance_pct — only when the data has an allowance
  chargeback_dollars — what the partner charged back; only when it did (DTC's are with its deductions)

Contribution definition R (owner ruling 2026-12-05), shared with
channel-profitability-analysis: deductions are gross, BEFORE dispute
recoveries; for DTC they are shipping and fulfilment, platform and payment
fees, refunds and chargebacks. Also writes src/data/method.json: totals before
and after the labour assumption and a bridge to the company margin. Since
2027-01-01 the margin counts the trade allowance (owner), with the figure before
it beside it.
  units_shipped      int | null — null until live export populates units_sold
  contribution_per_unit  float | null — null until units_shipped is populated
"""

import json
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import channel_economics

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "data" / "snapshot.db"
OUT_PATH = ROOT / "src" / "data" / "channels.json"
METHOD_PATH = ROOT / "src" / "data" / "method.json"
CANON_PATH = ROOT / "reference" / "canonical_values.json"

LABOUR_HOURS_PER_CHARGEBACK = 1.5  # the assumption 00_export_snapshot.py applies
LABOUR_RATE = 35.00

# Canon bridge inputs, 3-yr totals. The canon (mart_channel_contribution) nets
# dispute recoveries and subtracts chargeback dollars; R does neither. Read
# from the retailer replica (retailer-deduction-recovery/data/
# cinderhaven_deductions.db, 2026-06-30 pull, whose deduction, promo and
# chargeback-count totals match this snapshot to the cent).
# Distributor recoveries and chargeback dollars were not available offline;
# they fall into the bridge's unseparated residual.
RETAILER_RECOVERIES = 158982.75
RETAILER_CHARGEBACK_DOLLARS = 446200.06

# Recorded dispute hours, all channels, FY2024-2026: SUM(dispute_labor_hours)
# over retailer and distributor deductions with a dispute, from the earlier
# pull embedded in channel-profitability-analysis before definition R
# (the hours field of DISPUTE_DATA on origin/main, 6,565 disputes, about 1.8 h each). The
# 2026-06-30 copy holds retailer hours only (9,798.87 h on 5,247 disputes), so
# the all-channel figure comes from that earlier pull. Owner ruling 2026-12-05:
# keep the 1.5 h assumption; the note says labour is likely understated.
RECORDED_DISPUTE_HOURS_3YR = 12094.78
DATA_COPY_DATE = "2026-06-30"

REQUIRED_FIELDS = {
    "channel", "channel_type", "revenue",
    "contribution_dollars", "contribution_margin_pct",
}


def load_channels(db: sqlite3.Connection) -> list[dict]:
    db.row_factory = sqlite3.Row
    cur = db.cursor()
    cur.execute("""
        SELECT channel, channel_type, gross_revenue, cogs_amount,
               total_deductions, promo_costs, trade_allowance, chargeback_dollars, overhead_cost, units_sold, dispute_events
        FROM channels
        ORDER BY gross_revenue DESC
    """)
    rows = cur.fetchall()
    if not rows:
        print("ERROR: channels table is empty. Run 00_export_snapshot.py first.", file=sys.stderr)
        sys.exit(1)
    return [dict(r) for r in rows]


def compute(row: dict) -> dict:
    revenue = row["gross_revenue"]
    contribution = round(
        revenue
        - row["cogs_amount"]
        - row["trade_allowance"]
        - row["total_deductions"]
        - row["chargeback_dollars"]
        - row["promo_costs"]
        - row["overhead_cost"],
        2,
    )
    margin_pct = round(contribution / revenue, 4) if revenue else 0.0
    labour = row["overhead_cost"]
    before_labour_pct = round((contribution + labour) / revenue, 4) if revenue else 0.0

    units = row["units_sold"]
    per_unit = round(contribution / units, 2) if (units and units > 0) else None

    allowance = row["trade_allowance"]
    return {
        "channel": row["channel"],
        "channel_type": row["channel_type"],
        "revenue": revenue,
        "contribution_dollars": contribution,
        "contribution_margin_pct": margin_pct,
        "dispute_labour_dollars": labour,
        "contribution_margin_before_labour_pct": before_labour_pct,
        "units_shipped": units,
        "contribution_per_unit": per_unit,
        **({"trade_allowance_dollars": allowance,
            "contribution_margin_before_allowance_pct": round((contribution + allowance) / revenue, 4)} if allowance else {}),
        **({"chargeback_dollars": row["chargeback_dollars"]} if row["chargeback_dollars"] else {}),
    }


def company_method(method: dict, data: list[dict], platform: dict, promo_in_data: bool, pulled_on: str, chargebacks: int) -> dict:
    """The same note on data that carries the trade allowance: the basis, the figure before it, and a bridge the platform's
    own margin table closes."""
    allowance = round(sum(c.get("trade_allowance_dollars", 0) for c in data), 2)
    bridge = channel_economics.bridge(method["contribution"], method["labour"], platform)
    return {
        **method,
        "trade_allowance": allowance,
        "chargeback_dollars": round(sum(c.get("chargeback_dollars", 0) for c in data), 2),
        "margin_before_allowance_pct": round((method["contribution"] + allowance) / method["revenue"] * 100, 2),
        "promo_in_data": promo_in_data,
        "chargebacks_3yr": chargebacks,
        "recorded_dispute_hours_3yr": platform["recorded_hours"],
        "data_copy_date": pulled_on,
        "canon_pct": bridge[-1]["pts"],
        "canon_before_allowance_pct": round(platform["before_allowance"] / platform["revenue"] * 100, 2),
        "bridge": bridge,
    }


def build_method(data: list[dict]) -> dict:
    """Method-note figures, 3-yr totals. The page renders these; it states none."""
    canon = json.loads(CANON_PATH.read_text(encoding="utf-8"))
    canon_pct = canon["margin"]["contribution_commercial_pct"]["all_time"]
    revenue = round(sum(c["revenue"] for c in data), 2)
    contribution = round(sum(c["contribution_dollars"] for c in data), 2)
    labour = round(sum(c["dispute_labour_dollars"] for c in data), 2)
    canon_dollars = round(revenue * canon_pct / 100, 2)
    residual = round(canon_dollars - (contribution + labour + RETAILER_RECOVERIES - RETAILER_CHARGEBACK_DOLLARS), 2)

    def pts(x: float) -> float:
        return round(x / revenue * 100, 2)

    return {
        "revenue": revenue,
        "contribution": contribution,
        "margin_pct": pts(contribution),
        "labour": labour,
        "margin_before_labour_pct": pts(contribution + labour),
        "labour_hours_per_chargeback": LABOUR_HOURS_PER_CHARGEBACK,
        "labour_rate": LABOUR_RATE,
        "recorded_dispute_hours_3yr": RECORDED_DISPUTE_HOURS_3YR,
        "assumed_dispute_hours_3yr": round(labour / LABOUR_RATE, 2),
        "data_copy_date": DATA_COPY_DATE,
        "deductions_basis": "before recoveries",
        "canon_pct": canon_pct,
        "bridge": [
            {"label": "This tool: total contribution (definition R)", "amount": contribution, "pts": pts(contribution)},
            {"label": "Add back labour on chargebacks (an assumption here; the canon counts no labour)", "amount": labour, "pts": pts(labour)},
            {"label": "Add retailer dispute recoveries (the canon nets recoveries; R uses deductions before recoveries)", "amount": RETAILER_RECOVERIES, "pts": pts(RETAILER_RECOVERIES)},
            {"label": "Subtract retailer chargeback dollars (the canon subtracts them; R charges only the labour on them)", "amount": -RETAILER_CHARGEBACK_DOLLARS, "pts": -pts(RETAILER_CHARGEBACK_DOLLARS)},
            # Residual points close the column exactly, so the lines sum to the canon
            {"label": "Not separated: distributor recoveries and chargebacks, COGS basis, rounding of the canon figure", "amount": residual,
             "pts": round(canon_pct - (pts(contribution) + pts(labour) + pts(RETAILER_RECOVERIES) - pts(RETAILER_CHARGEBACK_DOLLARS)), 2)},
            {"label": "Canon: contribution_commercial_pct", "amount": canon_dollars, "pts": canon_pct},
        ],
    }


def reconcile(data: list[dict]) -> None:
    if not data:
        raise ValueError("No channel records to reconcile.")

    seen = set()
    for ch in data:
        missing = REQUIRED_FIELDS - ch.keys()
        if missing:
            raise ValueError(f"{ch.get('channel', '?')}: missing fields {missing}")

        name = ch["channel"]
        if name in seen:
            raise ValueError(f"Duplicate channel: {name}")
        seen.add(name)

        if ch["revenue"] <= 0:
            raise ValueError(f"{name}: revenue must be positive, got {ch['revenue']}")

        if ch["contribution_dollars"] < 0:
            print(f"WARN: {name} has negative contribution ({ch['contribution_dollars']:.0f}). "
                  "Verify COGS and deduction data.", file=sys.stderr)


def main() -> None:
    if not DB_PATH.exists():
        print(
            f"ERROR: {DB_PATH} not found.\n"
            "Run: python scripts/00_export_snapshot.py --seed",
            file=sys.stderr,
        )
        sys.exit(1)

    with sqlite3.connect(DB_PATH) as db:
        rows = load_channels(db)
        meta = {r["key"]: r["value"] for r in db.execute("SELECT key, value FROM snapshot_meta")}

    data = [compute(r) for r in rows]
    reconcile(data)

    null_units = [ch["channel"] for ch in data if ch["units_shipped"] is None]
    if null_units:
        print(
            f"NOTE: units_shipped is null for: {', '.join(null_units)}\n"
            "      contribution_per_unit will be null in the output.\n"
            "      Run: python scripts/00_export_snapshot.py (live mode) to populate.",
            file=sys.stderr,
        )

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_PATH, "w") as f:
        json.dump(data, f, indent=2)
    print(f"Written: {OUT_PATH} ({len(data)} channels)")

    method = build_method(data)
    if "platform" in meta:
        method = company_method(method, data, json.loads(meta["platform"]), json.loads(meta["promotions_priced"]), meta["exported_at"][:10],
                                sum(r["dispute_events"] for r in rows))
    with open(METHOD_PATH, "w") as f:
        json.dump(method, f, indent=2)
    print(f"Written: {METHOD_PATH}")


if __name__ == "__main__":
    main()
