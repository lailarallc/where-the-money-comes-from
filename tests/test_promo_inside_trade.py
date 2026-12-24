"""A billback inside the trade allowance is never added to trade (platform ruling 20261223-2316).

No database: the query text is checked here. The platform's
tests/test_consumer_claims_filter.py runs the same filter on Postgres.
"""
import re
from pathlib import Path

SRC = (Path(__file__).resolve().parent.parent / "scripts" / "00_export_snapshot.py").read_text(encoding="utf-8")


def test_deductions_by_type_and_by_quarter_leave_them_out():
    queries = [q for q in re.findall(r'query\((f?""".*?)"""', SRC, re.S) if "fd.deduction_amount" in q]
    assert len(queries) == 2
    for q in queries:
        halves = q.split("UNION ALL")
        assert q.startswith("f") and len(halves) == 2
        assert all("WHERE {NOT_INSIDE_TRADE}" in h for h in halves)


def test_filter_reads_the_platforms_flag():
    text = re.search(r'NOT_INSIDE_TRADE = """(.*?)"""', SRC, re.S).group(1)
    assert "(to_jsonb(a) ->> 'inside_trade_allowance') = 'true'" in text
