"""Back-of-envelope business case for the dromos own-satellite pitch.

Run: uv run python docs/research/fliebenseutter/2026-12-05-own-satellite/economics.py

Every input is either SOURCED (number from summary.md's source table, with its label) or an
ASSUMPTION (our speculation, chosen to be conservative). Change the assumptions here, not in
the slides: the pitch frames copy the printed base-case results.
"""

from __future__ import annotations

from dataclasses import dataclass

EUR_PER_USD = 0.92  # ASSUMPTION: rough FX, only used to convert the USD sources

# --- SOURCED (see summary.md, "Sources") ---------------------------------------------
BALTIC_SHIPS_IN_ICE = 1_475  # ships >= 5,000 GT in Baltic ice per year, avg 2009-19 (Traficom 32/2021, verified)
ARCTIC_SHIPS = 1_812  # unique ships in the Polar Code area, 2025 (PAME ASTD, verified)
ICE_FUEL_COST_PER_SHIP_EUR = (200_000, 490_000)  # extra fuel per ice-class ship per year, Finnish trade (Traficom, verified).
# ASSUMPTION: run() applies this Finnish figure to the whole addressable fleet, Arctic ships included.
ARCTIC_PREMIUM_USD = (50_000, 125_000)  # base insurance premium per Arctic voyage (Reuters 2020, verified, dated)
ARCTIC_UPLIFT = 0.40  # up to +40% for Arctic voyages (same)
SENTINEL_VALUE_BALTIC_EUR = (24e6, 116e6)  # value of Sentinel SAR to Baltic winter navigation per year (ESA page on the EARSC study, 2016, verified)
LAUNCH_USD_100KG = 350_000 + 50 * 7_000  # SpaceX rideshare to SSO, Feb 2026 (verified, secondary)
ICEYE_STRIP_USD_PER_KM2 = 0.46  # 3 m Strip catalog price (SkyWatch, reported)

# --- ASSUMPTIONS (speculation) -------------------------------------------------------
SAT_UNIT_EUR = 15e6  # build + SAR/TIR/AIS payload per ~100 kg smallsat; no public unit price found
GROUND_AND_OPS_EUR_PER_YEAR = 8e6  # ground-station-as-a-service, ops team, cloud/Chalk compute
MONITORED_KM2_PER_DAY = 1.0e6  # Baltic ice + NWP + NSR corridors at one look per day
INSURANCE_RECOVERABLE = 0.25  # share of the Arctic insurance uplift better ice data can earn back
# NOTE: the Baltic and Arctic ship counts may overlap (ships trading in both), so the
# addressable fleet (their sum) is an upper bound.


@dataclass
class Scenario:
    name: str
    routing_saving: float  # share of the ice fuel penalty our routing removes
    adoption: float  # share of addressable ships subscribed
    price_share: float  # share of the created value we charge
    data_revenue_eur: float  # ice services, coast guards, insurers per year
    satellites: int


SCENARIOS = [
    Scenario("low", routing_saving=0.05, adoption=0.15, price_share=0.30, data_revenue_eur=5e6, satellites=6),
    Scenario("base", routing_saving=0.10, adoption=0.30, price_share=0.40, data_revenue_eur=10e6, satellites=6),
    Scenario("high", routing_saving=0.15, adoption=0.45, price_share=0.50, data_revenue_eur=20e6, satellites=6),
]


def mid(r: tuple[float, float]) -> float:
    return sum(r) / 2


def run(s: Scenario) -> dict[str, float]:
    ships = BALTIC_SHIPS_IN_ICE + ARCTIC_SHIPS
    # Value per ship and year: avoided fuel (from the Baltic figure, applied to all ice ships)
    # plus, for Arctic ships, a share of the insurance uplift that better ice data can earn back
    # (assume 1 Arctic voyage per ship-year; recoverable share INSURANCE_RECOVERABLE: ASSUMPTION).
    fuel_value = mid(ICE_FUEL_COST_PER_SHIP_EUR) * s.routing_saving
    ins_value = mid(ARCTIC_PREMIUM_USD) * ARCTIC_UPLIFT * INSURANCE_RECOVERABLE * EUR_PER_USD
    value_per_ship = fuel_value + ins_value * ARCTIC_SHIPS / ships
    customers = ships * s.adoption
    saas = customers * value_per_ship * s.price_share
    revenue = saas + s.data_revenue_eur
    capex = s.satellites * (SAT_UNIT_EUR + LAUNCH_USD_100KG * EUR_PER_USD)
    net = revenue - GROUND_AND_OPS_EUR_PER_YEAR
    return {
        "addressable_ships": ships,
        "value_per_ship_eur": value_per_ship,
        "customer_value_total_eur": customers * value_per_ship,
        "customers": customers,
        "price_per_ship_eur": value_per_ship * s.price_share,
        "revenue_eur": revenue,
        "capex_eur": capex,
        "net_eur": net,
        "payback_years": capex / net if net > 0 else float("inf"),
    }


def main() -> None:
    buy = MONITORED_KM2_PER_DAY * ICEYE_STRIP_USD_PER_KM2 * 365 * EUR_PER_USD
    print(f"Buy instead of build: {MONITORED_KM2_PER_DAY:,.0f} km2/day at ${ICEYE_STRIP_USD_PER_KM2}/km2 "
          f"= EUR {buy / 1e6:,.0f}M per year (one look per day, catalog price)")
    print(f"Pathfinder (1 satellite + launch): EUR {(SAT_UNIT_EUR + LAUNCH_USD_100KG * EUR_PER_USD) / 1e6:,.1f}M")
    print(f"Sentinel SAR value to Baltic winter navigation alone: EUR {SENTINEL_VALUE_BALTIC_EUR[0] / 1e6:.0f}-"
          f"{SENTINEL_VALUE_BALTIC_EUR[1] / 1e6:.0f}M per year (sourced cross-check)\n")
    print(f"{'scenario':8} {'ships':>6} {'value/ship':>11} {'customers':>9} {'price/ship':>11} "
          f"{'value':>9} {'revenue':>10} {'capex':>8} {'net/yr':>9} {'payback':>8}")
    for s in SCENARIOS:
        r = run(s)
        print(f"{s.name:8} {r['addressable_ships']:6,.0f} {r['value_per_ship_eur'] / 1e3:7,.0f}kEUR "
              f"{r['customers']:9,.0f} {r['price_per_ship_eur'] / 1e3:7,.0f}kEUR "
              f"{r['customer_value_total_eur'] / 1e6:5,.0f}MEUR {r['revenue_eur'] / 1e6:6,.1f}MEUR {r['capex_eur'] / 1e6:6,.0f}MEUR "
              f"{r['net_eur'] / 1e6:6,.1f}MEUR {r['payback_years']:6,.1f} y")


if __name__ == "__main__":
    main()
