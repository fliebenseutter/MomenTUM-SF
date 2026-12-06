"""scripts/ws_b/launch_routes.py: picking the newest job record across volume versions."""

import argparse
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


def test_run_name_accepts_only_names_the_api_serves():
    assert launch_routes.run_name("r1_cp2-b") == "r1_cp2-b"
    for bad in ("r 1", "../x", "", "a" * 65):
        with pytest.raises(argparse.ArgumentTypeError):
            launch_routes.run_name(bad)


def test_sandbox_name_is_dns_safe_for_any_valid_run_name():
    import re

    for run in ("r1", "R1_cp2-B", "_" * 64, "a" * 64):
        name = launch_routes.sandbox_name(launch_routes.run_name(run), "2025-08-20", "none", "ice_aware")
        assert len(name) <= 63 and re.fullmatch(r"[a-z0-9]([a-z0-9-]*[a-z0-9])?", name), name


def test_select_jobs_applies_only_before_max_and_rejects_unmatched_triples():
    sel = launch_routes.select_jobs
    assert sel(["2025-08-20"], ["PC3", "PC7"], ["naive"], ["2025-08-20:PC7:naive"], 1) == [("2025-08-20", "PC7", "naive")]
    assert len(sel(["2025-08-20"], ["PC3", "PC7"], ["naive", "ice_aware"], None, 3)) == 3
    with pytest.raises(ValueError, match="2026-12-05:PC7:naive"):
        sel(["2025-08-20"], ["PC7"], ["naive"], ["2026-12-05:PC7:naive"], 24)


def test_is_quota_error_uses_typed_error_and_message_fallback():
    assert launch_routes.is_quota_error(launch_routes.QuotaExceededError("cpu"))
    assert launch_routes.is_quota_error(RuntimeError("Quota exceeded: cpu"))
    assert not launch_routes.is_quota_error(RuntimeError("image build failed"))


def test_split_records_keeps_crashes_out_of_no_route():
    ts = datetime(2026, 12, 6, tzinfo=timezone.utc)
    records = {
        "b": (ts, {"status": "failed", "route_id": "b", "error": "boom"}),
        "a": (ts, {"status": "no_path", "route_id": "a", "error": "no path"}),
        "c": (ts, {"status": "ok", "seconds": 2.0, "feature": {"properties": {"route_id": "c"}}}),
    }
    features, no_route, failed = launch_routes.split_records(records)
    assert [f["properties"] for f in features] == [{"route_id": "c", "compute_s": 2.0}]
    assert [r["route_id"] for r in no_route] == ["a"]
    assert [r["route_id"] for r in failed] == ["b"]
