import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "routing"))

from dromos_routing.ice_model import axis_index, fuse_arrays  # noqa: E402


def test_axis_index_nearest_and_inside():
    idx, inside = axis_index(np.array([70.0, 70.5, 71.0]), np.array([69.0, 70.2, 70.3, 71.0, 72.0]))
    assert idx.tolist() == [0, 0, 1, 2, 2]
    assert inside.tolist() == [False, True, True, True, False]


def test_fuse_uses_model_only_where_observed_and_at_sea():
    bg_lat, bg_lon = np.array([70.0, 71.0, 72.0]), np.array([-100.0, -99.0, -98.0])
    land = np.zeros((3, 3), bool)
    land[0, 0] = True
    bg = {"SIC": np.full((3, 3), 10.0), "SOD": np.full((3, 3), 1, np.int8),
          "SIC_std": np.full((3, 3), np.nan), "thickness": np.full((3, 3), 0.1)}
    bg["SIC"][0, 0], bg["SOD"][0, 0] = np.nan, -1
    # model covers only lat 70-71, lon -100..-99; its (71, -99) cell was not observed
    m_lat, m_lon = np.array([70.0, 71.0]), np.array([-100.0, -99.0])
    model = {"SIC": np.full((2, 2), 90.0), "SOD": np.full((2, 2), 8, np.int8),
             "SIC_std": np.full((2, 2), 5.0), "thickness": np.full((2, 2), 1.6)}
    cov = np.array([[1, 1], [1, 0]])
    out, use = fuse_arrays(bg, bg_lat, bg_lon, land, model, m_lat, m_lon, cov)
    assert use.tolist() == [[False, True, False], [True, False, False], [False, False, False]]
    assert np.isnan(out["SIC"][0, 0]) and out["SOD"][0, 0] == -1  # land stays background
    assert out["SIC"][0, 1] == 90.0 and out["SOD"][1, 0] == 8 and out["SIC_std"][0, 1] == 5.0
    assert out["SIC"][1, 1] == 10.0  # model cell not observed -> background
    assert out["SIC"][2, 2] == 10.0 and np.isnan(out["SIC_std"][2, 2])  # outside model bbox
