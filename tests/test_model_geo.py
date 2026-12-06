import numpy as np
import pytest

from dromos.model.data import block_centre, block_mean, resize_bilinear
from dromos.model.infer import grid_to_latlong, scene_date, tie_point_grid
from dromos.model.variants import VARIANTS, channels, split_grids


def test_variants_nest():
    assert set(VARIANTS["sar"]) < set(VARIANTS["sar_amsr2"]) < set(VARIANTS["sar_amsr2_thermal"])
    sar, coarse = split_grids("sar_amsr2_thermal")
    assert sar + coarse == channels("sar_amsr2_thermal")
    with pytest.raises(ValueError):
        channels("nope")


def test_block_ops():
    a = np.arange(36, dtype=np.float32).reshape(6, 6)
    assert block_mean(a, 3).shape == (2, 2) and block_mean(a, 3)[0, 0] == pytest.approx(7.0)
    assert block_centre(a, 3).tolist() == [[7, 10], [25, 28]]


def test_resize_bilinear_constant_and_shape():
    out = resize_bilinear(np.full((4, 5), 2.5, np.float32), (20, 25))
    assert out.shape == (20, 25) and np.allclose(out, 2.5)


def test_tie_point_grid_is_transposed_and_hits_corners():
    # tie array dims are (sample, line); image is (line, sample)
    tie = np.add.outer(np.arange(3) * 10.0, np.arange(4) * 1.0)  # (sample=3, line=4)
    img = tie_point_grid(tie, (7, 5))  # (lines=7, samples=5)
    assert img.shape == (7, 5)
    assert img[0, 0] == tie[0, 0] and img[-1, 0] == tie[0, -1] and img[0, -1] == tie[-1, 0]
    assert img[-1, -1] == tie[-1, -1]


def test_grid_to_latlong_mean_majority_and_fill():
    lat = np.array([[70.0, 70.0], [70.1, 70.1]])
    lon = np.array([[-100.0, -99.8], [-100.0, -99.8]])
    fields = {"sic_percent": np.array([[10.0, 30.0], [50.0, 70.0]]),
              "sod_class": np.array([[1, 2], [2, 2]])}
    valid = np.ones_like(lat, bool)
    la, lo, g, cov = grid_to_latlong(lat, lon, fields, valid, 0.1, 0.1, bbox=(70.0, 70.1, -100.0, -99.8))
    assert la.tolist() == [70.0, 70.1] and lo.tolist() == pytest.approx([-100.0, -99.9, -99.8])
    assert cov.tolist() == [[1, 0, 1], [1, 0, 1]]
    assert g["sic_percent"][0, 0] == 10 and g["sic_percent"][1, 2] == 70
    # middle column has no pixels: nearest-filled, never NaN
    assert np.isfinite(g["sic_percent"]).all()


def test_reference_for_finds_sibling(tmp_path):
    from dromos.model.data import list_test, reference_for

    (tmp_path / "test").mkdir()
    scene = tmp_path / "test" / "20180917T121813_cis_prep.nc"
    scene.touch()
    assert reference_for(scene) is None
    ref = tmp_path / "test" / "20180917T121813_cis_prep_reference.nc"
    ref.touch()
    assert reference_for(scene) == ref
    assert list_test(tmp_path) == [(scene, ref)]  # the reference file is not itself a scene


def test_scene_date():
    assert scene_date("20180311T111524_cis_prep.nc") == "2018-03-11"
