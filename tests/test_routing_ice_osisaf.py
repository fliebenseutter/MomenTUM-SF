import sys
from pathlib import Path

import numpy as np
import pytest

xr = pytest.importorskip("xarray")
pytest.importorskip("scipy")

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "routing"))

from dromos.ice_grid import POLARIS_NOMINAL_THICKNESS_M, IceGrid, ice_grid_filename  # noqa: E402
from dromos_routing import ice_model, ice_osisaf  # noqa: E402

DATE = "2018-09-17"


def fake_raw(land_lon_max=-120.0):
    """A small OSI SAF-like file: 2-D lat/lon, SIC rising eastward, land flag west of land_lon_max."""
    lat, lon = np.meshgrid(np.arange(66.0, 79.01, 0.25), np.arange(-140.0, -54.9, 0.5), indexing="ij")
    conc = np.clip((lon + 140.0) * 1.5 - 20.0, 0.0, 100.0)  # 0 % in the west, 100 % in the east
    flag = np.zeros(lat.shape, np.int16)
    land = lon < land_lon_max
    flag[land] = 1
    conc[land] = np.nan
    unc = np.where(land, np.nan, 5.0 + conc / 10)
    t = lambda a: (("time", "yc", "xc"), a[None])  # noqa: E731
    return xr.Dataset(
        {"ice_conc": t(conc), "total_standard_uncertainty": t(unc), "status_flag": t(flag.astype("float32"))},
        coords={"lat": (("yc", "xc"), lat), "lon": (("yc", "xc"), lon)},
    )


def test_product_for_picks_cdr_then_icdr():
    pid, url = ice_osisaf.product_for(DATE)
    assert pid == "osi-450-a"
    assert url == ("https://thredds.met.no/thredds/fileServer/osisaf/met.no/reprocessed/ice/conc_450a_files/"
                   "2018/09/ice_conc_nh_ease2-250_cdr-v3p0_201809171200.nc")
    pid, url = ice_osisaf.product_for("2021-06-01")
    assert pid == "osi-430-a"
    assert url.endswith("conc_cra_files/2021/06/ice_conc_nh_ease2-250_icdr-v3p0_202106011200.nc")
    with pytest.raises(ValueError):
        ice_osisaf.product_for("1975-01-01")


def test_thickness_table_matches_shared_format():
    np.testing.assert_array_equal(ice_osisaf.POLARIS_NOMINAL_THICKNESS_M, POLARIS_NOMINAL_THICKNESS_M)


def test_osisaf_is_an_allowed_source():
    assert ice_grid_filename("nwp", DATE, "osisaf") == "ice_nwp_20180917_osisaf.nc"


def test_to_shared_grid_conventions_land_from_flag():
    ds = ice_osisaf.to_shared_grid(fake_raw(), DATE, step=(0.5, 1.0), ice_sod=11)
    land = ds["land"].values.astype(bool)
    sic, sod, std = ds["SIC"].values[0], ds["SOD"].values[0], ds["SIC_std"].values[0]
    assert land.any() and (~land).any()
    assert np.all(np.isnan(sic[land])) and np.all(sod[land] == -1) and np.all(np.isnan(std[land]))
    assert np.all(np.isfinite(sic[~land])) and sic[~land].min() >= 0 and sic[~land].max() == 100
    assert np.all(sod[~land] == np.where(sic[~land] >= ice_osisaf.ICE_MIN_SIC, 11, 0))
    np.testing.assert_allclose(std[~land], 5.0 + sic[~land] / 10, atol=1e-4)  # from total_standard_uncertainty
    assert ds.attrs["source"] == "osisaf" and ds.attrs["model_version"] == "osi-450-a"
    assert str(ds.time.values[0])[:10] == DATE
    grid = IceGrid.from_dataset(ds)  # validates the shared format
    assert grid.attrs["source"] == "osisaf"


def test_external_land_mask_fills_sea_from_nearest_valid_pixel():
    lat, lon = ice_osisaf.target_axes("nwp", (0.5, 1.0))
    land = np.zeros((lat.size, lon.size), bool)  # all sea, although the product flags the west as land
    ds = ice_osisaf.to_shared_grid(fake_raw(), DATE, land=land, step=(0.5, 1.0), ice_sod=8)
    sic = ds["SIC"].values[0]
    assert np.all(np.isfinite(sic)) and np.all(ds["SOD"].values[0][sic > 0] == 8)
    assert np.nanmax(ds["src_distance_km"].values) > 50  # western cells borrow from pixels east of the land
    with pytest.raises(ValueError):
        ice_osisaf.to_shared_grid(fake_raw(), DATE, land=land[:-1], step=(0.5, 1.0))


def test_background_fuses_with_ws_a_model_fixture():
    model = xr.open_dataset(REPO / "data" / "fixtures" / "ice_nwp_20180917_model.nc")
    bg = ice_osisaf.to_shared_grid(fake_raw(land_lon_max=-200.0), DATE)  # default grid, aligned with the model
    fused = ice_model.fuse(bg, model)
    use = fused["model_coverage"].values.astype(bool)
    assert use.any()
    # aligned grids: fused cells inside the footprint carry the model's own values
    i = np.searchsorted(model.lat.values, fused.lat.values[np.where(use)[0][0]])
    j = np.searchsorted(model.long.values, fused.long.values[np.where(use)[1][0]])
    assert np.isclose(model.lat.values[i], fused.lat.values[np.where(use)[0][0]])
    assert fused["SIC"].values[0][use][0] == model["SIC"].values[0][i, j]
    assert fused.attrs["background"] == "osisaf:osi-450-a"
