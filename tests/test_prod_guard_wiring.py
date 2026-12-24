"""The Postgres read in scripts/00_export_snapshot.py: the prod guard sits in front of it, and it signs in
with --dsn or DATABASE_URL only, never through `flyctl postgres connect` (which signs in as the administrator).

DATABASE_URL reaches a `fly proxy` tunnel to production when one is open. These tests fake a flyctl listener
and psycopg2; no database is opened.
"""

import importlib.util
import subprocess
import sys
from decimal import Decimal
from pathlib import Path

import pytest

SCRIPTS = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS) not in sys.path:
    sys.path.insert(0, str(SCRIPTS))

import prod_guard  # noqa: E402

psycopg2 = pytest.importorskip("psycopg2")

_spec = importlib.util.spec_from_file_location("export_snapshot", SCRIPTS / "00_export_snapshot.py")
export_snapshot = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(export_snapshot)


@pytest.fixture(autouse=True)
def no_program_runs(monkeypatch):
    """No test here may start a program: run against a script that calls flyctl, it would reach production."""
    monkeypatch.setattr(subprocess, "run", lambda *a, **kw: pytest.fail("ran a program"))
    monkeypatch.setattr(subprocess, "Popen", lambda *a, **kw: pytest.fail("ran a program"))


@pytest.fixture
def fly_tunnel(monkeypatch):
    for var in ("ALLOW_PROD_DB", "PGHOST", "PGPORT"):
        monkeypatch.delenv(var, raising=False)
    seen = []
    monkeypatch.setattr(prod_guard, "_listener", lambda port: seen.append(port) or "flyctl")
    monkeypatch.setattr(psycopg2, "connect", lambda *a, **kw: pytest.fail("connected"))
    return seen


def test_dsn_refuses_fly_tunnel(fly_tunnel):
    with pytest.raises(prod_guard.ProdDatabaseError):
        export_snapshot._make_query("postgresql://localhost:5432/db")
    assert fly_tunnel == [5432]


@pytest.mark.parametrize("flags", [[], ["--local"]])
def test_without_a_url_it_stops_before_touching_the_snapshot(fly_tunnel, monkeypatch, tmp_path, capsys, flags):
    monkeypatch.setenv("DATABASE_URL", "")
    monkeypatch.setattr(export_snapshot, "DB_PATH", tmp_path / "data" / "snapshot.db")
    monkeypatch.setattr(sys, "argv", ["00_export_snapshot.py", *flags])
    with pytest.raises(SystemExit):
        export_snapshot.main()
    assert "no login is guessed" in capsys.readouterr().err
    assert fly_tunnel == [] and not (tmp_path / "data").exists()


class _Conn:
    """A stand-in connection: records whether it was made read-only, and answers one row."""
    description = [("channel",), ("revenue",), ("missing",)]

    def set_session(self, readonly):
        self.readonly = readonly

    def cursor(self):
        return self

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def execute(self, sql):
        assert self.readonly

    def fetchall(self):
        return [("Walmart", Decimal("1.50"), None)]

    def close(self):
        pass


def test_the_default_run_signs_in_as_the_projects_own_login_and_runs_no_program(monkeypatch, tmp_path):
    own = "postgresql://own_reader@localhost:5432/cinderhaven"
    used, sources = [], []
    monkeypatch.setenv("DATABASE_URL", own)
    monkeypatch.setattr(prod_guard, "check", lambda dsn: used.append(("guard", dsn)))
    monkeypatch.setattr(psycopg2, "connect", lambda dsn: used.append(("connect", dsn)) or _Conn())
    monkeypatch.setattr(export_snapshot, "DB_PATH", tmp_path / "data" / "snapshot.db")
    monkeypatch.setattr(export_snapshot, "live_export",
                        lambda db, query, source: sources.append((source, query("select 1"))))
    monkeypatch.setattr(sys, "argv", ["00_export_snapshot.py"])
    export_snapshot.main()
    assert used == [("guard", own), ("connect", own)]
    assert sources == [("live — Postgres export", [{"channel": "Walmart", "revenue": "1.50", "missing": None}])]
