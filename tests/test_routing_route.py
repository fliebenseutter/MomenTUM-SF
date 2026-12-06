import sys
from pathlib import Path

import numpy as np
import pytest

xr = pytest.importorskip("xarray")
pytest.importorskip("pandas")
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "routing"))

from dromos_routing import route  # noqa: E402


def grid(sic, land=None):
    n, m = sic.shape
    land = np.zeros((n, m), bool) if land is None else land
    return xr.Dataset(
        {"SIC": (("time", "lat", "long"), sic[None].astype("float32")),
         "SOD": (("time", "lat", "long"), np.full((1, n, m), 1, np.int8)),
         "land": (("lat", "long"), land.astype("int8"))},
        coords={"time": np.array(["2025-08-20"], "datetime64[ns]"),
                "lat": 70 + 0.1 * np.arange(n), "long": -100 + 0.1 * np.arange(m)},
    )


def test_blocked_in_mesh_uses_coarsened_cell():
    ds = grid(np.zeros((4, 5)))
    blk = np.zeros((4, 5), bool)
    blk[1, 1] = True
    lat, lon = ds.lat.values, ds.long.values
    assert route.blocked_in_mesh(blk, ds, lat[0], lon[0])          # same 2x2 block as (1, 1)
    assert not route.blocked_in_mesh(blk, ds, lat[0], lon[0], coarsen=1)
    assert not route.blocked_in_mesh(blk, ds, lat[2], lon[2])
    assert not route.in_mesh_input(ds, lat[0], lon[4])              # trimmed last column
    assert route.in_mesh_input(ds, lat[3], lon[3])
    assert not route.blocked_in_mesh(blk, ds, lat[0], lon[4])       # outside, reported separately


def test_run_polarroute_decodes_non_ascii_stderr(tmp_path, monkeypatch):
    """A failing PolarRoute step that writes UTF-8 to stderr raises RuntimeError with readable text."""
    import subprocess

    real_run = subprocess.run
    seen = {}

    def fake_run(cmd, **kw):
        seen.update(kw)
        # Stand-in for create_mesh: write UTF-8 text (undecodable as cp1252) plus one invalid byte
        # (0xff, exercises errors="replace") to stderr and fail.
        child = [sys.executable, "-c",
                 "import sys; sys.stderr.buffer.write('mesh \\u2192 \\u0394 \\u2713 \\x81'.encode('utf-8') + b' \\xff');"
                 " sys.exit(1)"]
        return real_run(child, **kw)

    monkeypatch.setattr(route.subprocess, "run", fake_run)
    with pytest.raises(RuntimeError) as exc:
        route.run_polarroute(tmp_path, (70.0, -90.0), (71.0, -95.0))
    assert "create_mesh failed" in str(exc.value)
    assert "→ Δ ✓" in str(exc.value)
    assert "�" in str(exc.value)  # the invalid byte was replaced, not raised
    assert seen["encoding"] == "utf-8" and seen["errors"] == "replace"
    assert seen["env"]["PYTHONUTF8"] == "1" and seen["env"]["PYTHONIOENCODING"] == "utf-8"


def test_build_inputs_averages_sic_and_keeps_land(tmp_path):
    sic = np.zeros((4, 4))
    sic[0, 0] = 80.0  # one icy cell in the first 2x2 block
    land = np.zeros((4, 4), bool)
    land[3, 3] = True
    route.build_inputs(grid(sic, land), "PC7", "ice_aware", tmp_path)
    import pandas as pd

    s = pd.read_csv(tmp_path / "sic.csv")
    e = pd.read_csv(tmp_path / "elevation.csv")
    assert s["SIC"].max() == pytest.approx(20.0)  # mean of 80, 0, 0, 0 (was 80 with max)
    assert (e["elevation"] > 0).sum() == 1        # the land block still raised by max
