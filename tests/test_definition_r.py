"""Contribution definition R (owner ruling 2026-12-05), shared with
channel-profitability-analysis.

R = revenue - COGS - all deductions (before recoveries) - promo (fct_promotions)
    - DTC shipping, platform fees, refunds, chargebacks - dispute labour,
where dispute labour is an assumption: 1.5 h x $35 on every chargeback.
Figures here are FY2024-2026 three-year totals.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "data"
CHANNELS = {c["channel"]: c for c in json.loads((DATA / "channels.json").read_text())}
DEDUCTIONS = json.loads((DATA / "deductions.json").read_text())
METHOD = json.loads((DATA / "method.json").read_text())
CANON = json.loads((ROOT / "reference" / "canonical_values.json").read_text(encoding="utf-8"))


def _step(channel, label):
    return next(s for s in DEDUCTIONS[channel]["steps"] if s["label"] == label)


def test_mass_retailer_matches_the_channel_tool():
    # channel-profitability-analysis: $1,739,446.34/yr x 3
    assert CHANNELS["Walmart"]["contribution_dollars"] == 5218339.02


def test_dtc_subtracts_shipping_fees_refunds_and_chargebacks():
    labels = [s["label"] for s in DEDUCTIONS["DTC"]["steps"]]
    for label in ("Shipping & Fulfillment", "Platform & Payment Fees", "Returns & Refunds", "Chargebacks"):
        assert label in labels
    assert CHANNELS["DTC"]["contribution_margin_pct"] == 0.5218


def test_promo_sums_to_the_canon_promotional_spend():
    if METHOD.get("promo_in_data") is False:  # no promotion in the data has a cost: no step, and no figure in the canon
        assert not any(s["label"] == "Promo Costs" for c in DEDUCTIONS.values() for s in c["steps"])
        assert "promotional_spend" not in CANON["trade"]
        return
    promo = sum(-_step(c, "Promo Costs")["value"] for c in DEDUCTIONS
                if any(s["label"] == "Promo Costs" for s in DEDUCTIONS[c]["steps"]))
    assert round(promo, 2) == CANON["trade"]["promotional_spend"]["trailing_36m"]


def test_labour_is_its_own_assumption_step_with_margin_before_and_after():
    for name, ch in CHANNELS.items():
        if not ch["dispute_labour_dollars"]:  # no chargeback, so no labour and no step
            assert not any("Dispute Labour" in s["label"] for s in DEDUCTIONS[name]["steps"]), name
            assert ch["contribution_margin_before_labour_pct"] == ch["contribution_margin_pct"], name
            continue
        labour = _step(name, "Dispute Labour (assumption)")["value"]
        before = _step(name, "Before Dispute Labour")["cumulative"]
        assert round(before + labour, 2) == ch["contribution_dollars"], name
        assert labour == -ch["dispute_labour_dollars"], name
        assert ch["contribution_margin_before_labour_pct"] >= ch["contribution_margin_pct"], name


def test_method_bridge_sums_to_the_canon():
    bridge = METHOD["bridge"]
    canon_pct = CANON["margin"]["contribution_commercial_pct"]["all_time"]
    assert METHOD["canon_pct"] == canon_pct == bridge[-1]["pts"]
    assert round(sum(r["pts"] for r in bridge[:-1]), 2) == canon_pct
    assert round(sum(r["amount"] for r in bridge[:-1]), 2) == bridge[-1]["amount"]
    assert METHOD["deductions_basis"] == "before recoveries"


def test_method_note_states_recorded_hours_and_data_copy():
    if "trade_allowance" in METHOD:  # a refreshed copy dates itself and carries its own hours
        assert METHOD["recorded_dispute_hours_3yr"] > 0 and METHOD["data_copy_date"] >= "2027-01-01"
        labour = sum(c["dispute_labour_dollars"] for c in CHANNELS.values())
        assert METHOD["assumed_dispute_hours_3yr"] == METHOD["chargebacks_3yr"] * 1.5 == round(labour / 35, 2)
        return
    assert METHOD["recorded_dispute_hours_3yr"] > METHOD["assumed_dispute_hours_3yr"]
    assert METHOD["assumed_dispute_hours_3yr"] == 5142.0  # 3,428 chargebacks x 1.5 h
    assert METHOD["data_copy_date"] == "2026-06-30"
