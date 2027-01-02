"""Cinderhaven canonical data regression tests for where-the-money-comes-from.

Verifies the baked JSON and SQLite artifacts match the Cinderhaven data contract.

Canonical contract (target):
    - 50 SKUs, 5 product lines, 6 retailers
    - Retailers: Walmart, Costco, Whole Foods, Sprouts, Kroger, Regional Group

This repo's scope:
    - 10 channels: 6 retailers + 3 distributors + DTC.
    - Channel-level revenue/contribution view.
    - Overall blended contribution ~50 cents per dollar (CPG economics; regen 2026-06-30).
"""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "src" / "data"
SNAPSHOT_DB = ROOT / "data" / "snapshot.db"


@pytest.fixture(scope="module")
def channels():
    return json.loads((DATA_DIR / "channels.json").read_text())


@pytest.fixture(scope="module")
def deductions():
    return json.loads((DATA_DIR / "deductions.json").read_text())


# data/snapshot.db is gitignored and rebuilt locally, so a fresh clone or CI
# runner has none. Skip the snapshot checks there instead of failing them.
@pytest.fixture(scope="module")
def snapshot_db():
    if not SNAPSHOT_DB.exists():
        pytest.skip("data/snapshot.db is gitignored; run python scripts/00_export_snapshot.py --seed")
    conn = sqlite3.connect(f"file:{SNAPSHOT_DB}?mode=ro", uri=True)
    yield conn
    conn.close()


def bridge_closes(method):
    """The tool's margin reaches the platform's own, row by row, with nothing left over but rounding."""
    *rows, total = method["bridge"]
    left_over = next(r for r in rows if r["label"] == "Not explained")
    return abs(left_over["amount"]) <= 1 and abs(left_over["pts"]) <= 0.05 and total["pts"] == method["canon_pct"]


class TestCinderhavenCanonicalRegression:
    """Guard-rails for the baked Cinderhaven channel dataset."""

    # ------------------------------------------------------------------
    # Channel counts
    # ------------------------------------------------------------------

    def test_channel_count(self, channels):
        """10 channels total."""
        assert len(channels) == 10, f"Expected 10 channels, got {len(channels)}"

    def test_retailer_count(self, channels):
        retailers = [c for c in channels if c["channel_type"] == "retailer"]
        assert len(retailers) == 6, f"Expected 6 retailers, got {len(retailers)}"

    def test_distributor_count(self, channels):
        distributors = [c for c in channels if c["channel_type"] == "distributor"]
        assert len(distributors) == 3, f"Expected 3 distributors, got {len(distributors)}"

    # ------------------------------------------------------------------
    # Canonical 6 retailers present
    # ------------------------------------------------------------------

    def test_canonical_retailers_present(self, channels):
        names = {c["channel"] for c in channels}
        for retailer in ("Walmart", "Costco", "Whole Foods", "Sprouts", "Kroger", "Regional Group"):
            assert retailer in names, f"Canonical retailer {retailer!r} missing"

    # ------------------------------------------------------------------
    # Revenue and contribution sanity
    # ------------------------------------------------------------------

    def test_total_revenue_matches_canonical(self, channels):
        """Total revenue vs the canon's retailers, distributors and DTC, trailing_36m, ±2%.

        Those three are this tool's scope. combined_invoiced is the same sum until the data holds small accounts and
        Amazon, which the page leaves out and says so.

        SSOT: reference/canonical_values.json, vendored from
        MsShawnP/cinderhaven-data-platform@7533264 (VERIFIED-AGAINST-PRODUCTION
        2026-07-29). Tolerance matches check_canonical.py (2% dollars).
        """
        canon = json.loads(
            (Path(__file__).resolve().parent.parent / "reference" / "canonical_values.json").read_text()
        )
        target = sum(canon["revenue"][k]["trailing_36m"] for k in ("wholesale_retailer", "wholesale_distributor", "dtc_gross"))
        total = sum(c["revenue"] for c in channels)
        assert abs(total - target) / target < 0.02, (
            f"Total revenue ${total:,.0f} drifted >2% from canonical "
            f"retailers, distributors and DTC trailing_36m ${target:,.0f}"
        )

    def test_blended_contribution_margin(self, channels):
        """Blended contribution ~50 cents per dollar (45%-55% range; CPG economics, regen 2026-06-30).

        Reference: canonical margin.contribution_commercial_pct (all_time) is
        49.01% on mart_channel_contribution's basis; this tool's five-layer
        waterfall uses a wider cost scope, so the band stays, cited not pinned.
        """
        total_rev = sum(c["revenue"] for c in channels)
        total_contrib = sum(c["contribution_dollars"] for c in channels)
        margin = total_contrib / total_rev
        method = json.loads((Path(__file__).resolve().parent.parent / "src" / "data" / "method.json").read_text())
        if "trade_allowance" in method:
            # The band was set on a margin that left out the allowance and retailers' and distributors' chargeback dollars, so it
            # holds that same margin. The one after both is held to the platform's own by the bridge.
            before = total_contrib + sum(c.get("trade_allowance_dollars", 0) for c in channels)
            assert round(before / total_rev * 100, 2) == method["margin_before_allowance_pct"]
            margin = (before + sum(c.get("chargeback_dollars", 0) for c in channels)) / total_rev
            assert bridge_closes(method), method["bridge"]
        assert 0.45 < margin < 0.55, (
            f"Blended contribution margin {margin:.4f} outside 45%-55% range"
        )

    # ------------------------------------------------------------------
    # Deductions waterfall completeness
    # ------------------------------------------------------------------

    def test_deductions_cover_all_channels(self, deductions, channels):
        """Deductions waterfall should have entries for all channels."""
        channel_names = {c["channel"] for c in channels}
        deduction_keys = set(deductions.keys())
        missing = channel_names - deduction_keys
        assert not missing, f"Channels missing from deductions waterfall: {missing}"

    # ------------------------------------------------------------------
    # Snapshot DB tables
    # ------------------------------------------------------------------

    def test_snapshot_db_channel_count(self, snapshot_db):
        (count,) = snapshot_db.execute("SELECT COUNT(*) FROM channels").fetchone()
        assert count == 10, f"Expected 10 channels in snapshot.db, got {count}"

    # ------------------------------------------------------------------
    # Data file existence
    # ------------------------------------------------------------------

    def test_data_files_exist(self):
        for name in ("channels.json", "deductions.json", "scenarios.json"):
            path = DATA_DIR / name
            assert path.exists(), f"Data file missing: {path}"
