"""routing/api/server.py (standard library only): record loading, error sanitizing and filters."""

import importlib.util
import json
from pathlib import Path

import pytest

SERVER = Path(__file__).resolve().parents[1] / "routing" / "api" / "server.py"


@pytest.fixture
def server(tmp_path, monkeypatch):
    spec = importlib.util.spec_from_file_location("dromos_route_api", SERVER)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    monkeypatch.setattr(mod, "ROOT", tmp_path)
    run = tmp_path / "r1"
    run.mkdir()
    ok = {"status": "ok", "seconds": 5.0, "feature": {"type": "Feature", "geometry": None, "properties": {
        "route_id": "nwp-PC7-ice_aware-2025-08-20", "corridor": "nwp", "ship_class": "PC7",
        "variant": "ice_aware", "date": "2025-08-20"}}}
    (run / "nwp-PC7-ice_aware-2025-08-20.json").write_text(json.dumps(ok))
    (run / "nwp-none-ice_aware-2025-08-20.json").write_text(json.dumps(
        {"status": "no_path", "route_id": "nwp-none-ice_aware-2025-08-20", "seconds": 3.0,
         "error": "RuntimeError: no path found in /tmp/dromos_work/mesh.json"}))
    (run / "nwp-PC3-naive-2025-08-20.json").write_text(json.dumps(
        {"status": "failed", "route_id": "nwp-PC3-naive-2025-08-20", "seconds": 1.0,
         "error": "FileNotFoundError: C:\\data\\ice.nc"}))
    (run / "broken.json").write_text("{not json")
    return mod


def test_load_run_splits_records_and_skips_malformed(server):
    features, no_route, failed = server.load_run("r1")
    assert [f["properties"]["route_id"] for f in features] == ["nwp-PC7-ice_aware-2025-08-20"]
    assert features[0]["properties"]["compute_s"] == 5.0
    assert [r["route_id"] for r in no_route] == ["nwp-none-ice_aware-2025-08-20"]
    assert no_route[0]["error"] == "no path found in <path>"  # public endpoint: no exception type, no paths
    # A crash is not evidence that the passage is closed: it goes to `failed`, never to `no_route`.
    assert [(r["route_id"], r["error"]) for r in failed] == [("nwp-PC3-naive-2025-08-20", "<path>")]


def test_public_error_keeps_message_text_without_exception_type(server):
    assert server.public_error("no path found: PolarRoute returned no path") == "no path found: PolarRoute returned no path"
    assert server.public_error("polar_route.exceptions.NoRouteFoundError: none") == "none"
    assert server.public_error(None) == ""
    assert server.public_error("[Errno 2] No such file: '/tmp/x.nc'") == "[Errno 2] No such file: '<path>'"
    assert server.public_error("cap 3 km/h") == "cap 3 km/h"
    assert len(server.public_error("x" * 500)) == 160


def test_route_filters_apply_to_features_no_route_and_failed(server):
    body = server.routes_response("r1", {"ship_class": "PC7"})
    assert len(body["features"]) == 1 and body["properties"]["no_route"] == [] and body["properties"]["failed"] == []
    body = server.routes_response("r1", {"ship_class": "none", "date": "2025-08-20"})
    assert body["features"] == [] and len(body["properties"]["no_route"]) == 1
    body = server.routes_response("r1", {"variant": "naive"})
    assert body["features"] == [] and [r["route_id"] for r in body["properties"]["failed"]] == ["nwp-PC3-naive-2025-08-20"]


def test_list_runs_only_names_the_api_accepts(server, tmp_path):
    (tmp_path / ".chalk-volume").mkdir()
    (tmp_path / "r 1").mkdir()
    assert server.list_runs() == ["r1"]


def test_missing_run_is_empty(server):
    assert server.load_run("nope") == ([], [], [])
