"""scripts/ws_b/launch_routes.py: picking the newest job record across volume versions."""

import sys
from datetime import datetime, timezone
from pathlib import Path

import pytest

pytest.importorskip("chalkcompute")
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "ws_b"))

import launch_routes  # noqa: E402


def test_record_time_compares_finished_at_and_updated_at():
    t = launch_routes.record_time
    naive_updated = datetime(2026, 12, 6, 12, 0)  # volume timestamps may be naive: treated as UTC
    assert t({"finished_at": "2026-12-06T13:00:00+00:00"}, naive_updated) > t({}, naive_updated)
    assert t({}, naive_updated) == datetime(2026, 12, 6, 12, 0, tzinfo=timezone.utc)
    assert t({"finished_at": "garbage"}, None) < t({}, naive_updated)
