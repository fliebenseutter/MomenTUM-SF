"""Orbit numbers for the dromos own-satellite pitch.

Run: uv run python docs/research/fliebenseutter/2026-12-05-own-satellite/orbit.py

Computes, from first principles (two-body + J2 nodal precession, spherical Earth for
geometry), everything the pitch states about the orbit:

1. Why not GEO: elevation angle and slant range from a geostationary satellite to the
   Arctic corridors, and the latitude beyond which GEO cannot see the surface at all.
2. The dawn-dusk sun-synchronous orbit (SSO): inclination for a chosen altitude, period,
   orbits per day, the exact-repeat altitude near 600 km.
3. Revisit: a small propagation (circular orbit, J2 RAAN drift, Earth rotation) that
   counts how often a SAR satellite can image a point at given latitudes, for 1..N
   satellites. SAR access = ground distance from the sub-satellite point between the
   near and far edge of the accessible incidence-angle band, either side (left/right
   looking, as commercial smallsats can roll).
4. Downlink: share of orbits with a contact to a Svalbard ground station (78.2 N).

Assumptions are constants at the top; every printed number follows from them.
"""

from __future__ import annotations

import math

import numpy as np

# --- constants ---------------------------------------------------------------------
MU = 398_600.4418  # km^3/s^2, Earth GM
RE = 6_378.137  # km, equatorial radius (WGS84)
J2 = 1.082_626_68e-3
SIDEREAL_DAY = 86_164.0905  # s
OMEGA_E = 2 * math.pi / SIDEREAL_DAY  # rad/s Earth rotation
SSO_RATE = 2 * math.pi / (365.2422 * 86_400)  # rad/s, required RAAN drift for SSO
R_GEO = (MU / OMEGA_E**2) ** (1 / 3)  # km, geostationary radius

# --- assumptions (pitch design point) ------------------------------------------------
ALT_KM = 600.0  # nominal altitude, typical for SAR smallsats
# Accessible incidence band for a smallsat SAR in a wide/scan mode (both sides by rolling).
INC_MIN_DEG = 20.0
INC_MAX_DEG = 45.0
CORRIDOR_LATS = [60.0, 70.0, 75.0, 80.0]  # Baltic ~60 N; NWP/NSR 68-78 N; high Arctic 80 N
CORRIDOR_LON = 0.0  # one longitude only: fine for the mean gap; the worst gap varies somewhat with longitude
SVALBARD = (78.23, 15.41)  # SvalSat
MIN_ELEV_DEG = 5.0  # ground-station mask


def geo_view(lat_deg: float) -> tuple[float, float]:
    """Elevation angle (deg) and slant range (km) from a point at lat_deg to a GEO
    satellite on the same meridian (best case)."""
    phi = math.radians(lat_deg)
    # Earth-centred angle between point and sub-satellite point = phi.
    rng = math.sqrt(RE**2 + R_GEO**2 - 2 * RE * R_GEO * math.cos(phi))
    elev = math.degrees(math.atan2(math.cos(phi) - RE / R_GEO, math.sin(phi)))
    return elev, rng


def sso_inclination(alt_km: float) -> float:
    a = RE + alt_km
    n = math.sqrt(MU / a**3)
    cos_i = -SSO_RATE / (1.5 * J2 * (RE / a) ** 2 * n)
    return math.degrees(math.acos(cos_i))


def nodal_period(alt_km: float, inc_deg: float) -> float:
    """Draconic period (s) incl. first-order J2 terms."""
    a = RE + alt_km
    n0 = math.sqrt(MU / a**3)
    i = math.radians(inc_deg)
    k = 0.75 * J2 * (RE / a) ** 2
    c2 = math.cos(i) ** 2
    # circular orbit: du/dt = dM/dt + dω/dt
    #   dM/dt = n0 (1 + k (3 cos^2 i - 1)),  dω/dt = n0 k (5 cos^2 i - 1)
    du = n0 * (1 + k * (3 * c2 - 1) + k * (5 * c2 - 1))
    return 2 * math.pi / du


def orbits_per_day(alt_km: float) -> float:
    inc = sso_inclination(alt_km)
    T = nodal_period(alt_km, inc)
    return 86_400 / T  # SSO: node returns to the same local time after 1 solar day


def find_repeat_alt(revs: int, days: int, lo: float = 450, hi: float = 750) -> float:
    target = revs / days
    for _ in range(80):
        mid = (lo + hi) / 2
        if orbits_per_day(mid) > target:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def incidence_to_ground_km(alt_km: float, inc_deg: float) -> float:
    """Ground distance from nadir for a given local incidence angle (spherical Earth)."""
    rs = RE + alt_km
    theta_i = math.radians(inc_deg)
    look = math.asin(RE * math.sin(theta_i) / rs)  # off-nadir look angle
    central = theta_i - look
    return RE * central


def unit(lat, lon):
    return np.stack(
        [np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)], axis=-1
    )


def subsat_track(alt_km: float, inc_deg: float, days: float, dt: float, u0: float, raan0: float):
    """Sub-satellite unit vectors in an Earth-fixed frame for a circular J2 orbit."""
    a = RE + alt_km
    i = math.radians(inc_deg)
    T = nodal_period(alt_km, inc_deg)
    t = np.arange(0, days * 86_400, dt)
    u = u0 + 2 * math.pi * t / T
    raan = raan0 + SSO_RATE * t - OMEGA_E * t  # Earth-fixed node longitude
    x = np.cos(raan) * np.cos(u) - np.sin(raan) * np.sin(u) * math.cos(i)
    y = np.sin(raan) * np.cos(u) + np.cos(raan) * np.sin(u) * math.cos(i)
    z = np.sin(u) * math.sin(i)
    del a
    return t, np.stack([x, y, z], axis=-1)


def constellation(planes: int, per_plane: int) -> list[tuple[float, float]]:
    """(u0, raan0) per satellite. Planes are spread evenly over 180 deg of RAAN, i.e.
    evenly over 12 h of local time (1 plane = dawn-dusk; 2 planes = 06:00 + 12:00 LTAN;
    3 planes = 06:00, 10:00, 14:00). Satellites are evenly phased within a plane."""
    sats = []
    for p in range(planes):
        raan0 = math.pi * p / planes
        for k in range(per_plane):
            sats.append((2 * math.pi * k / per_plane + math.pi * p / (planes * per_plane), raan0))
    return sats


def access_gaps(alt_km, inc_deg, sats, lat_deg, days=6.0, dt=10.0):
    """Mean and max gap (h) between imaging opportunities of a point."""
    d_min = incidence_to_ground_km(alt_km, INC_MIN_DEG) / RE
    d_max = incidence_to_ground_km(alt_km, INC_MAX_DEG) / RE
    target = unit(np.radians(lat_deg), np.radians(CORRIDOR_LON))
    visible = None
    for u0, raan0 in sats:
        t, ss = subsat_track(alt_km, inc_deg, days, dt, u0=u0, raan0=raan0)
        ang = np.arccos(np.clip(ss @ target, -1, 1))
        v = (ang >= d_min) & (ang <= d_max)
        visible = v if visible is None else (visible | v)
    # start times of visibility windows
    starts = t[1:][visible[1:] & ~visible[:-1]]
    if len(starts) < 2:
        return float("nan"), float("nan"), len(starts) / days
    gaps = np.diff(starts) / 3600
    return float(gaps.mean()), float(gaps.max()), len(starts) / days


def station_contacts(alt_km, inc_deg, days=3.0, dt=10.0):
    a = RE + alt_km
    t, ss = subsat_track(alt_km, inc_deg, days, dt, 0.0, 0.0)
    gs = unit(np.radians(SVALBARD[0]), np.radians(SVALBARD[1]))
    ang = np.arccos(np.clip(ss @ gs, -1, 1))
    # max central angle for elevation >= MIN_ELEV_DEG
    e = math.radians(MIN_ELEV_DEG)
    lam = math.acos(RE / a * math.cos(e)) - e
    vis = ang <= lam
    passes = int((vis[1:] & ~vis[:-1]).sum())
    revs = days * orbits_per_day(alt_km)
    return passes, revs


def main() -> None:
    print("=== 1. Why not GEO ===")
    print(f"GEO radius {R_GEO:,.0f} km (altitude {R_GEO - RE:,.0f} km)")
    for lat in [60, 70, 75, 78]:
        el, rng = geo_view(lat)
        print(f"  lat {lat:>2} N: elevation {el:5.1f} deg, slant range {rng:,.0f} km, "
              f"ground-pixel stretch 1/sin(el) = {1 / math.sin(math.radians(el)):.1f}x")
    lim = math.degrees(math.acos(RE / R_GEO))
    print(f"  GEO cannot see the surface at all above {lim:.1f} deg latitude")
    print(f"  distance ratio GEO slant (75 N) / LEO {ALT_KM:.0f} km: "
          f"{geo_view(75)[1] / ALT_KM:.0f}x -> same antenna, ~that much coarser resolution")

    print("\n=== 2. Dawn-dusk sun-synchronous orbit ===")
    inc = sso_inclination(ALT_KM)
    T = nodal_period(ALT_KM, inc)
    print(f"  altitude {ALT_KM:.0f} km -> inclination {inc:.2f} deg, nodal period {T / 60:.1f} min, "
          f"{orbits_per_day(ALT_KM):.2f} orbits/day, LTAN 06:00 or 18:00 (terminator orbit)")
    far_deg = math.degrees(incidence_to_ground_km(ALT_KM, INC_MAX_DEG) / RE)
    reach = min(90.0, 180 - inc + far_deg)
    gap_km = (90 - reach) * math.pi / 180 * RE
    print(f"  ground track reaches {180 - inc:.1f} deg latitude; with a {INC_MAX_DEG:.0f} deg far "
          f"incidence edge the SAR reaches {reach:.1f} deg (polar gap radius ~{gap_km:.0f} km)")
    for revs, days in [(15, 1), (29, 2), (44, 3), (161, 11), (175, 12)]:
        h = find_repeat_alt(revs, days)
        print(f"  exact repeat {revs} revs / {days} d at {h:.1f} km (i = {sso_inclination(h):.2f} deg)")

    print(f"\n=== 3. SAR access ({INC_MIN_DEG:.0f}-{INC_MAX_DEG:.0f} deg incidence, both sides) ===")
    near = incidence_to_ground_km(ALT_KM, INC_MIN_DEG)
    far = incidence_to_ground_km(ALT_KM, INC_MAX_DEG)
    print(f"  accessible ground band {near:.0f}-{far:.0f} km from nadir, each side")
    print("  lat   planes x sats  passes/day  mean gap h  max gap h")
    configs = [(1, 1), (1, 2), (2, 1), (2, 2), (3, 2), (4, 2)]
    for lat in CORRIDOR_LATS + [0.0]:
        for planes, per_plane in configs:
            mean, mx, per_day = access_gaps(ALT_KM, inc, constellation(planes, per_plane), lat)
            print(f"  {lat:4.0f}  {planes:6d} x {per_plane:<4d}  {per_day:10.1f}  {mean:10.1f}  {mx:9.1f}")

    print("\n=== 4. Downlink via Svalbard (78.2 N, 5 deg mask) ===")
    passes, revs = station_contacts(ALT_KM, inc)
    print(f"  {passes} contacts in {revs:.1f} orbits over 3 days -> {passes / revs:.0%} of orbits")


if __name__ == "__main__":
    main()
