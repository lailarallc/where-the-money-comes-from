"""The margin counts the trade allowance, with the figure before it beside it, and a promotion with no cost in the data is
"not in this data", never $0 (owner, 2027-01-01). No database: the queries are stubbed."""
import importlib.util
import json
import sqlite3
from pathlib import Path

import pytest

SCRIPTS = Path(__file__).resolve().parent.parent / "scripts"


def _mod(name):
    spec = importlib.util.spec_from_file_location("m" + name, SCRIPTS / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


EXPORT, CHANNELS, WATERFALL, SCENARIOS, ECON = (
    _mod(n) for n in ("00_export_snapshot", "01_extract_channel_data", "02_extract_deductions", "03_extract_scenarios", "channel_economics"))


def _query(promo_cost):
    """Two partners and DTC. Walmart: 1,000 sold, 400 cost, 150 allowance, 20 charged back. UNFI: 500, 300, 50."""
    platform = [("Retailer", 1000, 5, 400, 550), ("Distributor", 500, 0, 140, 190), ("DTC", 100, 0, 50, 50),
                ("Small account", 40, 0, 10, 10), ("Amazon", 60, 0, 5, 5)]
    answers = {
        ECON.CHANNELS: [dict(channel=c, units=u, revenue=r, cogs=k, trade=t, lines_with_no_cost=0) for c, u, r, k, t in
                        (("Walmart", 300, 1000, 400, 150), ("UNFI", 200, 500, 300, 50), ("DTC", 10, 100, 20, 0))],
        ECON.QUARTERS: [dict(q="2024-01-01", channel="Walmart", revenue=1000, cogs=400, trade=150)],
        ECON.DTC_COSTS: [dict(q="2024-01-01", orders=10, shipping=8, fees=3, refunds=1, refunded=2, chargebacks=1, charged_back=1)],
        ECON.CHARGEBACK_DOLLARS: [dict(q="2024-01-01", channel="Walmart", amount=12), dict(q="2024-04-01", channel="Walmart", amount=8)],
        ECON.PROMOTIONS: [dict(q="2024-01-01", channel="Walmart", cost=promo_cost)],
        ECON.PLATFORM: [dict(zip(("channel", "gross_revenue", "total_recovered", "contribution_margin",
                                  "contribution_before_allowance"), row)) for row in platform],
        ECON.DISPUTE_HOURS: [dict(hours=9)],
    }

    def query(sql):
        if sql in answers:
            return [{k: None if v is None else str(v) for k, v in r.items()} for r in answers[sql]]
        if "fct_chargebacks" in sql:
            return [{"channel": "Walmart", "chargebacks": "1"}]
        if "quarter_start" in sql:
            return []
        return [{"channel": "Walmart", "deduction_type": "damaged_unsaleables", "event_count": "2", "total_amount": "30"}]
    return query


@pytest.fixture(params=[None, "25"], ids=["no promotion has a cost", "promotions are priced"])
def built(request):
    db = sqlite3.connect(":memory:")
    db.executescript(EXPORT.SCHEMA)
    EXPORT.live_export(db, _query(request.param), "test")
    data = [CHANNELS.compute(r) for r in CHANNELS.load_channels(db)]
    meta = {r["key"]: r["value"] for r in db.execute("SELECT key, value FROM snapshot_meta")}
    method = CHANNELS.company_method(CHANNELS.build_method(data), data, json.loads(meta["platform"]),
                                     json.loads(meta["promotions_priced"]), "2027-01-01",
                                     sum(r["dispute_events"] for r in CHANNELS.load_channels(db)))
    return float(request.param or 0), {c["channel"]: c for c in data}, method, db


def test_the_allowance_comes_off_and_the_figure_before_it_stands_beside_it(built):
    promo, data, method, _ = built
    # 1000 - 400 cost - 150 allowance - 30 deductions - 20 charged back - promo - 1 chargeback x 1.5 h x $35
    assert data["Walmart"]["contribution_dollars"] == 1000 - 400 - 150 - 30 - 20 - promo - 52.5
    assert data["Walmart"]["contribution_margin_before_allowance_pct"] == round((347.5 - promo + 150) / 1000, 4)
    assert "trade_allowance_dollars" not in data["DTC"]
    assert method["trade_allowance"] == 200
    assert round(method["margin_before_allowance_pct"] - method["margin_pct"], 2) == 12.5  # 200 of 1,600


def test_chargebacks_come_off_as_their_own_line_and_leave_the_bridge(built):
    _, data, method, db = built
    assert data["Walmart"]["chargeback_dollars"] == method["chargeback_dollars"] == 20
    assert "chargeback_dollars" not in data["UNFI"] and "chargeback_dollars" not in data["DTC"]
    channels, deductions = WATERFALL.load_data(db)
    steps = WATERFALL.build_waterfall("Walmart", channels["Walmart"], deductions["Walmart"])
    assert next(s["value"] for s in steps if s["label"] == "Chargebacks") == -20
    # both margins take the dollars off, so no step; the assumed labour on them is the one row that may name them
    assert [r["label"][:30] for r in method["bridge"] if "chargeback" in r["label"].lower()] == ["Add back labour on chargebacks"]


def test_a_promotion_with_no_cost_is_said_to_be_missing(built):
    promo, _, method, _ = built
    assert method["promo_in_data"] is bool(promo)


def test_the_waterfall_has_the_allowance_as_its_own_step_and_still_adds_up(built):
    promo, data, _, db = built
    channels, deductions = WATERFALL.load_data(db)
    for name, channel in channels.items():
        steps = WATERFALL.build_waterfall(name, channel, deductions.get(name, {}))
        WATERFALL.validate_waterfall(name, steps)
        labels = [s["label"] for s in steps]
        assert ("Trade Allowance" in labels) is (name != "DTC")
        assert ("Chargebacks" in labels) is (name in ("Walmart", "DTC"))  # DTC's own are one of its costs
        assert ("Promo Costs" in labels) is (name == "Walmart" and promo > 0)
        assert steps[-1]["cumulative"] == data[name]["contribution_dollars"]


def test_the_bridge_ends_on_the_platforms_margin_and_adds_up(built):
    _, _, method, _ = built
    *rows, total = method["bridge"]
    assert total["amount"] == 605 and method["canon_pct"] == total["pts"] == round(605 / 1700 * 100, 2)
    assert method["canon_before_allowance_pct"] == round(805 / 1700 * 100, 2)
    assert round(sum(r["amount"] for r in rows), 2) == total["amount"]
    assert round(sum(r["pts"] for r in rows), 2) == total["pts"]
    assert rows[-1]["label"] == "Not explained"


def test_a_bridge_with_a_forgotten_cost_does_not_close(built):
    from test_canonical_regression import bridge_closes
    _, data, _, db = built
    platform = json.loads(dict(db.execute("SELECT key, value FROM snapshot_meta").fetchall())["platform"])

    def bridge(rows):
        return CHANNELS.company_method(CHANNELS.build_method(rows), rows, platform, False, "2027-01-01", 1)
    rows = list(data.values())
    gap = next(r["amount"] for r in bridge(rows)["bridge"] if r["label"] == "Not explained")
    closed = {**platform, "contribution": platform["contribution"] - gap}
    platform = closed
    assert bridge_closes(bridge(rows))
    forgotten = [{**r, "contribution_dollars": r["contribution_dollars"] + r.get("trade_allowance_dollars", 0)} for r in rows]
    assert not bridge_closes(bridge(forgotten))


def test_scenarios_count_it_and_show_the_figure_before_it(built):
    _, data, _, db = built
    ca = SCENARIOS.capital_allocation(SCENARIOS.load_channels(db))
    assert ca["retailer"]["margin_pct"] == data["Walmart"]["contribution_margin_pct"]
    assert ca["distributor"]["margin_before_allowance_pct"] == data["UNFI"]["contribution_margin_before_allowance_pct"]


def test_a_sold_size_with_no_cost_stops_the_export():
    query = _query(None)

    def missing(sql):
        rows = query(sql)
        return [{**r, "lines_with_no_cost": "1"} for r in rows] if sql == ECON.CHANNELS else rows
    with pytest.raises(ValueError, match="no standard cost"):
        ECON.read(missing)


def test_the_two_tools_share_one_reading():
    """The same file sits in channel-profitability-analysis; its own test holds the same hash."""
    import hashlib
    text = (SCRIPTS / "channel_economics.py").read_text(encoding="utf-8")
    assert hashlib.sha256(text.encode()).hexdigest()[:16] == "1056a78daf585ce4"
