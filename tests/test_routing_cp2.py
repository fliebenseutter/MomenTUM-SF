"""CP2 (WS B): real thickness input, POLARIS speed caps, no-path classification.
Route API tests (standard library only) are in tests/test_route_api.py, so they run without xarray."""

import json
import subprocess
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


def test_build_inputs_naive_without_thickness_uses_zero_csv_not_climatology(tmp_path):
    route.build_inputs(grid(np.zeros((4, 4))), "PC7", "naive", tmp_path)
    assert loaders(tmp_path)["thickness"] == "scalar_csv"
    assert pd.read_csv(tmp_path / "thickness.csv")["thickness"].max() == 0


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


def test_speed_caps_warn_when_traveltime_does_not_match_path():
    ds = grid(np.zeros((4, 4)))
    lon, lat = ds.long.values, ds.lat.values
    coords = [[lon[0], lat[0]], [lon[3], lat[0]], [lon[3], lat[3]]]
    layers = {"rio": np.zeros((4, 4)), "blocked": np.zeros((4, 4), bool), "elevated": np.ones((4, 4), bool)}
    with pytest.warns(RuntimeWarning, match="speed caps skipped"):
        f = route.to_feature(fake_routes(coords, [0.0, 0.002]), ds, layers, "nwp", "PC7", "ice_aware")["properties"]
    assert f["speed_capped_nm"] is None


def test_empty_paths_raise_no_path_error():
    with pytest.raises(route.NoPathError):
        route.to_feature({"paths": {"features": []}}, grid(np.zeros((4, 4))), {}, "nwp", "PC7", "ice_aware")


@pytest.mark.parametrize("stderr, exc", [
    ("Traceback ...\npolar_route.exceptions.NoRouteFoundError: x", route.NoPathError),
    ("Traceback ...\nValueError: bad mesh", RuntimeError),
    ("OSError: no path to config dir", RuntimeError),  # a crash that mentions "no path" is not a no-route
])
def test_run_polarroute_classifies_no_path(tmp_path, monkeypatch, stderr, exc):
    monkeypatch.setattr(route.subprocess, "run",
                        lambda cmd, **kw: subprocess.CompletedProcess(cmd, 1, stdout="", stderr=stderr))
    with pytest.raises(RuntimeError) as info:
        route.run_polarroute(tmp_path, (73.5, -68.0), (71.0, -130.0))
    assert type(info.value) is exc


