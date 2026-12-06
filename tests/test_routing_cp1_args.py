import argparse
import importlib.util
import sys
from pathlib import Path

import pytest

pytest.importorskip("xarray")
pytest.importorskip("pandas")
ROUTING = Path(__file__).resolve().parents[1] / "routing"
sys.path.insert(0, str(ROUTING))


def load_cp1():
    spec = importlib.util.spec_from_file_location("cp1_route", ROUTING / "scripts" / "cp1_route.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_latlon_parses_negative_longitude():
    assert load_cp1().latlon("68.9,-106.0") == (68.9, -106.0)


@pytest.mark.parametrize("bad", ["68.9", "68.9;-106", "a,b", "1,2,3"])
def test_latlon_rejects_malformed(bad):
    with pytest.raises(argparse.ArgumentTypeError):
        load_cp1().latlon(bad)
