"""Deploy the dromos route API (routing/api/server.py) as a Chalk ScalingGroup.

The `dromos-routes` volume is mounted at /routes (read access only by convention; not enforced). A mount shows the volume version from when
the replica started, so redeploy after new route runs to serve them.

    uv run python scripts/ws_b/deploy_route_api.py deploy      # prints the public web_url
    uv run python scripts/ws_b/deploy_route_api.py url
    uv run python scripts/ws_b/deploy_route_api.py delete

Owner: fliebenseutter (demo deployment owner per docs/hackathon/PROJECT.md). The endpoint is unauthenticated so
the UI can fetch from a browser. It only serves route GeoJSON, nothing sensitive.
"""

from __future__ import annotations

import argparse
import sys
import tarfile
import tempfile
from pathlib import Path

from chalkcompute import Image, ScalingGroup

ROOT = Path(__file__).resolve().parents[2]
NAME = "dromos-route-api"


def archive() -> Path:
    folder = Path(tempfile.mkdtemp(prefix="dromos_api_"))
    out = folder / "dromos_api.tar.gz"
    with tarfile.open(out, "w:gz") as tar:
        src = ROOT / "routing" / "api" / "server.py"
        tar.add(src, arcname=src.relative_to(ROOT).as_posix())
    return out


def deploy() -> int:
    pkg = archive()
    img = Image.base("python:3.12-slim").add_local_dir(str(pkg.parent), "/pkg")
    cmd = ("mkdir -p /app && tar -xzf /pkg/dromos_api.tar.gz -C /app && cd /app && "
           "python -u routing/api/server.py --root /routes --port 8080")
    sg = ScalingGroup(
        image=img,
        name=NAME,
        cpu="500m",  # allowed values: 250m, 500m or a power of two; memory >= 2Gi per core
        memory="1Gi",
        volumes=[("dromos-routes", "/routes")],
        entrypoint=["sh", "-c", cmd],
        port=8080,
        authenticated=False,
        min_replicas=1,
        max_replicas=1,
        tags={"owner": "fliebenseutter", "purpose": "ws-b-route-api"},
    )
    sg.deploy()  # builds, uploads and waits for a ready replica
    print("route API ready:", sg.web_url)
    return 0


def url() -> int:
    print(ScalingGroup.from_name(NAME).web_url)
    return 0


def delete() -> int:
    # Safe for the route data: ScalingGroup.delete() only removes volumes the SDK created itself
    # (chalkcompute._volume.cleanup_owned_volumes skips volumes referenced via volumes=), and a group
    # loaded with from_name() owns none, so `dromos-routes` survives.
    ScalingGroup.from_name(NAME).delete()
    print("deleted", NAME)
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["deploy", "url", "delete"])
    return {"deploy": deploy, "url": url, "delete": delete}[ap.parse_args().cmd]()


if __name__ == "__main__":
    sys.exit(main())
