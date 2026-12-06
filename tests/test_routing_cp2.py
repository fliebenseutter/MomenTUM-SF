"""CP2 (WS B): real thickness input, POLARIS speed caps and the route API's record loading/filters."""

import importlib.util
import json
import sys
from pathlib import Path

import numpy as np
import pytest

xr = pytest.importorskip("xarray")
pd = pytest.importorskip("pandas")
ROUTING = Path(__file__).resolve().parents[1] / "routing"
sys.path.insert(0, str(ROUTING))

from dromos_routing import polaris, route  # noqa: E402


def grid(sic, sod=1, thickness=None):
    n, m = sic.shape
    data = {"SIC": (("time", "lat", "long"), sic[None].astype("float32")),
            "SOD": (("time", "lat", "long"), np.full((1, n, m), sod, np.int8)),
            "land": (("lat", "long"), np.zeros((n, m), "int8"))}
    if thickness is not None:
        data["thickness"] = (("time", "lat", "long"), thickness[None].astype("float32"))
    return xr.Dataset(data, coords={"time": np.array(["2025-08-20"], "datetime64[ns]"),
                                    "lat": 70 + 0.1 * np.arange(n), "long": -100 + 0.1 * np.arange(m)})


def loaders(workdir):
    env = json.loads((workdir / "env.json").read_text())
    return {s["params"]["data_name"]: s["loader"] for s in env["data_sources"]}


def test_build_inputs_uses_real_thickness_mean_coarsened(tmp_path):
    thick = np.zeros((4, 4))
    thick[0, 0] = 2.0  # one thick cell in the first 2x2 block
    route.build_inputs(grid(np.zeros((4, 4)), thickness=thick), "PC7", "ice_aware", tmp_path)
    t = pd.read_csv(tmp_path / "thickness.csv")
    assert t["thickness"].max() == pytest.approx(0.5)  # mean of 2, 0, 0, 0
    assert loaders(tmp_path)["thickness"] == "scalar_csv"


def test_build_inputs_naive_zeroes_thickness(tmp_path):
    route.build_inputs(grid(np.zeros((4, 4)), thickness=np.full((4, 4), 2.0)), "PC7", "naive", tmp_path)
    assert pd.read_csv(tmp_path / "thickness.csv")["thickness"].max() == 0


def test_build_inputs_without_thickness_falls_back_to_climatology(tmp_path):
    route.build_inputs(grid(np.zeros((4, 4))), "PC7", "ice_aware", tmp_path)
    assert loaders(tmp_path)["thickness"] == "thickness"


def fake_routes(coords, traveltime_days):
    return {"paths": {"features": [{"geometry": {"coordinates": coords},
                                    "properties": {"traveltime": traveltime_days, "fuel": [0.0, 1.0, 2.0]}}]}}


def test_speed_caps_stretch_only_elevated_share_of_segments():
    ds = grid(np.zeros((4, 4)))
    lon, lat = ds.long.values, ds.lat.values
    coords = [[lon[0], lat[0]], [lon[3], lat[0]], [lon[3], lat[3]]]  # east along row 0, then north
    elevated = np.zeros((4, 4), bool)
    elevated[0, :] = True  # all of segment 1; the first 3 of 20 samples of segment 2 (nearest row 0)
    layers = {"rio": np.zeros((4, 4)), "blocked": np.zeros((4, 4), bool), "elevated": elevated}
    fast = [0.0, 0.001, 0.002]  # days: 0.024 h per segment, far faster than any cap
    f = route.to_feature(fake_routes(coords, fast), ds, layers, "nwp", "PC7", "ice_aware")["properties"]
    seg1 = route._haversine_nm(lat[0], lon[0], lat[0], lon[3])
    seg2 = route._haversine_nm(lat[0], lon[3], lat[3], lon[3])
    cap = polaris.SPEED_CAP_KN["PC7"]
    assert f["speed_capped_nm"] == pytest.approx(seg1 + 0.15 * seg2, abs=0.1)
    assert f["duration_h"] == pytest.approx(seg1 / cap + 0.15 * seg2 / cap + 0.85 * 0.024, abs=0.1)

    no_ice = {**layers, "elevated": np.zeros((4, 4), bool)}
    f = route.to_feature(fake_routes(coords, fast), ds, no_ice, "nwp", "PC7", "ice_aware")["properties"]
    assert f["speed_capped_nm"] == 0 and f["duration_h"] == pytest.approx(0.048, abs=0.1)

    naive = route.to_feature(fake_routes(coords, fast), ds, layers, "nwp", "PC7", "naive")["properties"]
    assert naive["speed_capped_nm"] is None  # caps are not applied to the ice-free estimate
    assert naive["duration_h"] == pytest.approx(0.048, abs=0.1)


@pytest.fixture
def server(tmp_path, monkeypatch):
    spec = importlib.util.spec_from_file_location("dromos_route_api", ROUTING / "api" / "server.py")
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
    (run / "broken.json").write_text("{not json")
    return mod


def test_load_run_splits_records_and_skips_malformed(server):
    features, no_route = server.load_run("r1")
    assert [f["properties"]["route_id"] for f in features] == ["nwp-PC7-ice_aware-2025-08-20"]
    assert features[0]["properties"]["compute_s"] == 5.0
    assert [r["route_id"] for r in no_route] == ["nwp-none-ice_aware-2025-08-20"]
    assert no_route[0]["error"] == "no path found in <path>"  # public endpoint: no exception type, no paths


def test_route_filters_apply_to_features_and_no_route(server):
    body = server.routes_response("r1", {"ship_class": "PC7"})
    assert len(body["features"]) == 1 and body["properties"]["no_route"] == []
    body = server.routes_response("r1", {"ship_class": "none", "date": "2025-08-20"})
    assert body["features"] == [] and len(body["properties"]["no_route"]) == 1
    assert server.routes_response("r1", {"variant": "naive"})["features"] == []
