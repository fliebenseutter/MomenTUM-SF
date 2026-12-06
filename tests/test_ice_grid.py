from pathlib import Path

import numpy as np
import pytest

from dromos.ice_grid import (
    IceGrid,
    IceGridError,
    ice_grid_filename,
    polaris_from_ai4arctic_sod,
    sic_percent_from_ai4arctic,
    thickness_from_polaris,
)

FIXTURE = Path(__file__).resolve().parents[1] / "data" / "fixtures" / "ice_nwp_20240915_synthetic.nc"
LAT = np.arange(67.0, 68.01, 0.25)
LONG = np.arange(-70.0, -68.99, 0.25)
SHAPE = (LAT.size, LONG.size)


def model_grid(**overrides):
    kw = dict(
        lat=LAT, long=LONG, date="2024-09-15",
        sic_percent=np.full(SHAPE, 55.0), sic_std_percent=np.full(SHAPE, 4.0),
        sod_polaris=np.full(SHAPE, 5, dtype=np.int8),
        model_version="unet-v1", scene_ids=["S1A_x"], corridor="nwp",
    )
    kw.update(overrides)
    return IceGrid.from_model(**kw)


def test_sod_mapping_is_safe_side():
    assert polaris_from_ai4arctic_sod(np.arange(6)).tolist() == [0, 1, 3, 5, 8, 11]
    with pytest.raises(IceGridError):
        polaris_from_ai4arctic_sod(np.array([6]))
    with pytest.raises(IceGridError):
        polaris_from_ai4arctic_sod(np.array([1.0]))


def test_sic_class_to_percent():
    assert sic_percent_from_ai4arctic(np.array([0, 5, 10, 12])).tolist() == [0, 50, 100, 100]


def test_thickness_lookup():
    assert thickness_from_polaris(np.array([0, 8, 11])).tolist() == pytest.approx([0.0, 1.6, 3.5])


def test_model_grid_valid_and_attrs():
    g = model_grid()
    assert g.attrs["source"] == "model" and g.attrs["synthetic"] == "false"
    assert g.SOD.dtype == np.int8 and g.SIC.dtype == np.float32
    assert g.thickness[0, 0] == pytest.approx(0.6)


@pytest.mark.parametrize(
    "override, msg",
    [
        ({"sic_percent": np.full(SHAPE, 120.0)}, "percent"),
        ({"sod_polaris": np.full(SHAPE, 12, dtype=np.int8)}, "POLARIS"),
        ({"sic_std_percent": np.full(SHAPE, -1.0)}, "SIC_std"),
        ({"sic_percent": np.full((2, 2), 50.0)}, "shape"),
        ({"lat": LAT[::-1]}, "ascending"),
    ],
)
def test_rejects_bad_input(override, msg):
    with pytest.raises(IceGridError, match=msg):
        model_grid(**override)


def test_near_ice_free_grid_is_valid():
    g = model_grid(sic_percent=np.full(SHAPE, 0.4), sod_polaris=np.zeros(SHAPE, dtype=np.int8))
    assert g.SIC.max() == pytest.approx(0.4)


def test_coverage_marks_filled_cells_unknown():
    cov = np.zeros(SHAPE, bool)
    cov[0, 0] = True
    g = model_grid(coverage=cov)
    assert g.coverage.dtype == np.int8 and g.coverage.sum() == 1
    assert g.SIC_std[0, 0] == pytest.approx(4.0) and g.SIC_std[1, 1] == pytest.approx(100.0)
    with pytest.raises(IceGridError, match="coverage"):
        model_grid(coverage=np.ones((2, 2), bool))


def cmems_like(**overrides):
    land = np.zeros(SHAPE, bool)
    land[0, :] = True
    sic = np.full(SHAPE, 40.0)
    sic[land] = np.nan
    sod = np.full(SHAPE, 4, np.int8)
    sod[land] = -1
    kw = dict(lat=LAT, long=LONG, time="2025-08-20", SIC=sic, SOD=sod, SIC_std=None, land=land,
              attrs={"source": "cmems", "model_version": "x", "scene_ids": "", "created_utc": "", "synthetic": "false"})
    kw.update(overrides)
    return IceGrid(**kw)


def test_land_convention_nan_and_minus_one_only_on_land():
    g = cmems_like()
    assert np.isnan(g.SIC_std).all() and g.land.sum() == SHAPE[1]
    assert g.thickness[0, 0] == 0  # SOD -1 does not wrap to the heavy-MY thickness
    bad = g.SIC.copy()
    bad[1, 1] = np.nan  # NaN on a sea cell
    with pytest.raises(IceGridError, match="sea cells"):
        cmems_like(SIC=bad)
    sod = g.SOD.copy()
    sod[1, 1] = -1  # -1 on a sea cell
    with pytest.raises(IceGridError, match="sea cells"):
        cmems_like(SOD=sod)


def test_model_grid_needs_sic_std():
    with pytest.raises(IceGridError, match="SIC_std"):
        model_grid(sic_std_percent=np.full(SHAPE, np.nan))


def test_rejects_nan():
    sic = np.full(SHAPE, 50.0)
    sic[0, 0] = np.nan
    with pytest.raises(IceGridError, match="NaN"):
        model_grid(sic_percent=sic)


def test_filename():
    assert ice_grid_filename("nwp", "2024-09-15", "model") == "ice_nwp_20240915_model.nc"
    with pytest.raises(IceGridError):
        ice_grid_filename("nwp", "2024-09-15", "foo")
    with pytest.raises(ValueError):
        ice_grid_filename("nwp", "2024-13-40", "model")


def test_fixture_matches_format():
    xr = pytest.importorskip("xarray")
    pytest.importorskip("netCDF4")
    with xr.open_dataset(FIXTURE) as ds:
        g = IceGrid.from_dataset(ds.load())
    assert g.SIC.max() <= 100 and g.SOD.max() <= 11


CMEMS_FIXTURE = FIXTURE.with_name("ice_nwp_20250820_cmems_coarse.nc")  # WS B, arrives with PR #17


@pytest.mark.skipif(not CMEMS_FIXTURE.exists(), reason="WS B CMEMS fixture not on this branch")
def test_cmems_fixture_matches_format():
    xr = pytest.importorskip("xarray")
    pytest.importorskip("netCDF4")
    with xr.open_dataset(CMEMS_FIXTURE) as ds:
        g = IceGrid.from_dataset(ds.load())
    assert g.attrs["source"] == "cmems" and g.land is not None and g.land.any()


def test_model_fixture_matches_format():
    xr = pytest.importorskip("xarray")
    pytest.importorskip("netCDF4")
    with xr.open_dataset(FIXTURE.with_name("ice_nwp_20180917_model.nc")) as ds:
        g = IceGrid.from_dataset(ds.load())
    assert g.attrs["source"] == "model" and g.coverage is not None and 0 < g.coverage.mean() < 1
    assert np.all(g.SIC_std[g.coverage == 0] == 100)


def test_cmems_like_roundtrip(tmp_path):
    pytest.importorskip("xarray")
    pytest.importorskip("netCDF4")
    from dromos.ice_grid import read

    g = cmems_like()
    back = read(g.write(tmp_path, corridor="nwp"))
    np.testing.assert_array_equal(back.land, g.land)
    assert back.SOD[0, 0] == -1 and np.isnan(back.SIC[0, 0])


def test_write_read_roundtrip(tmp_path):
    pytest.importorskip("xarray")
    pytest.importorskip("netCDF4")
    from dromos.ice_grid import read

    cov = np.ones(SHAPE, bool)
    cov[-1, -1] = False
    g = model_grid(coverage=cov)
    path = g.write(tmp_path)
    assert path.name == "ice_nwp_20240915_model.nc"
    back = read(path)
    np.testing.assert_array_equal(back.SOD, g.SOD)
    np.testing.assert_allclose(back.SIC, g.SIC)
    assert back.attrs["source"] == "model" and back.extra_attrs["corridor"] == "nwp"
    np.testing.assert_array_equal(back.coverage, g.coverage)
    assert back.SIC_std[-1, -1] == pytest.approx(100.0)
