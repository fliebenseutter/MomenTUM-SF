# Own satellites: why, where, and why it pays

**Run:** 2026-12-05 · fliebenseutter, with Claude Code (grill-me session, two web research subagents, own orbit and economics scripts).

**Purpose:** the "future" part of the dromos pitch. Today dromos runs on public satellite data. That is the demonstrator. Next, we launch our own satellites, so we own the full data stack. That data is then fused with the public sources to make the routes better. This page backs that claim with an orbit design, a business case and an outlook. It is high level, because the pitch has three minutes for everything.

**Claim labels:**
- *verified*: we read it on the cited page, or computed it with the scripts here.
- *reported*: a secondary source that we did not check ourselves.
- *speculation*: our own assumption.

## 1. Decisions (grill-me, 2026-12-05)

| Topic | Decision | Why |
|---|---|---|
| Orbit | **Polar LEO, dawn-dusk sun-synchronous, ~600 km, 97.8°.** Not geostationary, which was the original idea | GEO cannot see our corridors usefully, and radar is not practical from GEO (§3) |
| Payload | "**Every sensor whose data we take from public satellites today, on our own satellites**": SAR radar as the core, plus thermal IR and an AIS receiver. Passive microwave too, as far as a small satellite allows | High-level pitch line. The technical split comes later |
| Market | **All ice-affected shipping:** Baltic, Arctic (NSR/NWP and destination traffic), Gulf of St. Lawrence, Okhotsk/Bohai, Antarctic resupply. Plus data sales to ice services, coast guards and insurers | About 140 Arctic transits a year cannot pay for a satellite. The ice-going fleet as a whole can |
| Staging | **Pathfinder (1 satellite) → constellation (6 satellites in 3 planes)** | The pathfinder (≈ €16M, *speculation*) proves the savings before the big spend |
| Deliverable | This page plus `orbit.py` and `economics.py`, and pitch frames 07–09 in `pitch/` | — |

## 2. Why our own satellites (the intuitive version)

| | Public data today | Own satellites |
|---|---|---|
| **Fresh** | Sentinel-1 repeats its orbit every 12 days per satellite (*verified*, ESA SentiWiki). Over the Arctic that means roughly one look a day, and the near-real-time product arrives within 3 h, with 1 h as the goal (*reported*) | A look every **≈1 h** at 70–75°N with 6 satellites (*verified*, `orbit.py`). Svalbard downlink on **96%** of orbits, so data can be on Chalk minutes after the pass |
| **Safe** | We depend on others' satellites and policies. **Sentinel-1B** failed in Dec 2021, and Europe flew a single radar satellite until 1C became operational in May 2025 (*verified*, ESA). Replacement data could not fully cover sea-ice drift (*reported*). In 2026 **Planet** withheld regional imagery indefinitely at a government's request (*verified*, Al Jazeera) | We decide what gets imaged, when, and who sees it. Customer routes and fleet positions never leave our stack, which is the data-security argument |
| **Better** | Our model learns from sensors built for other missions: mixed modes, mixed calibration | One sensor stack built for sea ice, with every image in the same calibration. The model is trained on exactly the data it runs on. AIS from the same satellites gives the validation data we lack today (no free Arctic AIS, `docs/hackathon/PLAN.md` §8) |
| **Cheaper than buying** | Buying commercial SAR for 1M km² a day at the $0.46/km² catalog strip price costs ≈ **€154M a year** (*reported* price; *speculation*: the area, and that six smallsats can image that much a day given their duty cycle; `economics.py`) | The full constellation costs ≈ €94M once (*speculation*) |

Pitch line: ***"We stop renting the eyes our safety depends on."***

## 3. Orbit (computed, `orbit.py`)

Run `uv run python docs/research/fliebenseutter/2026-12-05-own-satellite/orbit.py`. The model uses two-body motion plus J2 nodal precession and a spherical Earth for the geometry. The sanity check passes: it reproduces Sentinel-1's 175 orbits in 12 days at 692.8 km against the official 693 km (*verified*).

**Why not geostationary (*verified*, computed):**

| Latitude | Elevation of a GEO satellite | Ground pixel stretch |
|---|---|---|
| 60°N (Baltic) | 21.9° | 2.7× |
| 70°N | 11.5° | 5.0× |
| 75°N | **6.4°** | **9.0×** |
| 78°N | 3.3° | 17.3× |

- Above **81.3°N** a GEO satellite cannot see the surface at all.
- At 75°N it is **68×** farther away than a 600 km LEO satellite, so the same antenna gives about that much coarser resolution.
- SAR from 36,000 km needs enormous power and antenna size. No operational system exists (*speculation*, consistent with the state of the art).

**Our orbit:** 600 km circular, sun-synchronous, **inclination 97.79°**, period 96.8 min, 14.87 orbits/day. The dawn-dusk plane (local time of ascending node 06:00 or 18:00) keeps the solar panels in sunlight, which radar needs for power. It is also how Sentinel-1 flies (*verified*: 18:00 ascending node). The ground track reaches 82.2°N; with a 45° far-incidence edge, the radar reaches **86.9°N**, which leaves a small polar gap (radius ≈ 340 km) well north of every shipping corridor (*verified*, computed).

**Exact repeat options:**
- 15 orbits/day at 561 km
- 44 orbits in 3 days at 666 km
- 175 orbits in 12 days at 693 km (the Sentinel-1 orbit)

**Revisit** (do not quote equator numbers: one longitude is sampled)**:** imaging chances for a SAR with 20–45° incidence that can look to either side (an accessible band 199–527 km from nadir). Polar orbits cross every Arctic pass, which is why the Arctic gets more looks than the equator.

| Configuration | 60°N looks/day · worst gap | 70°N | 75°N | 80°N |
|---|---|---|---|---|
| Pathfinder, 1 satellite | 2.2 · 24 h | 3.3 · 15 h | 5.3 · 16 h | 8.8 · 16 h |
| 2 planes × 2 | 9.5 · 7.7 h | 13.8 · 8.4 h | 20.7 · 8.4 h | 36.7 · 9.2 h |
| **3 planes × 2 (6 satellites)** | 13.5 · 5.4 h | **20.5 · 6.1 h** (mean gap 1.2 h) | **30 · 6.8 h** (mean gap 0.8 h) | 55.8 · 7.6 h |

The three planes have ascending nodes at 06:00, 10:00 and 14:00 local time. Only the 06:00 plane is dawn-dusk; the other two need bigger batteries (*speculation*).

**Caveat:** "a look every ~1 h" is the *mean* gap; the worst gap is 6–7 h. The script samples one longitude; the worst gap varies somewhat with longitude. These are also imaging *opportunities*. A smallsat SAR images only a few minutes per orbit (duty cycle), so tasking decides which corridor each pass covers.

**Downlink:** a Svalbard (78.2°N) station with a 5° elevation mask sees 43 of 45 orbits over 3 days, **96%** (*verified*, computed). ESA calls SvalSat the only station that can contact a polar-orbiting satellite on all of its 14 daily passes (*verified*).

## 4. Why it pays (business case, `economics.py`)

**The cost of ice is large and well documented:**
- About **1,475** ships of ≥ 5,000 GT sail in Baltic ice every year, roughly one in three Baltic ships of that size (*verified*, Traficom 32/2021).
- About **1,812** unique ships sailed in the Arctic Polar Code area in 2025, +40% since 2013 (*verified*, PAME).
- Icebreakers assist **~4,000** ships in an average Baltic winter and **~11,000** in a harsh one (*verified*, Traficom).
- Fuel use rises **20–60%** in ice. That is **€200–490k** of extra fuel per ice-class ship per year in Finnish trade (*verified*, Traficom).
- Ice costs Finnish business about **€200M a year**, and Finnish icebreaking costs **€60M a year**, rising to ≥ €100M by the end of the decade (*verified*, Traficom).
- Arctic voyages pay up to **+40%** insurance on a $50–125k base premium per voyage (*verified* on the page, but dated 2020).

**Better ice information is already worth money:**
- Sentinel SAR was valued at **€24–116M a year** for Baltic winter navigation alone (*verified* on ESA's page about the EARSC study, 2016; the per-country split is in the EARSC report, which we did not read).
- Ice information cut icebreaker travel time by **up to 34%** in complex ice (*verified*: simulation, Schmitz et al. 2024).

**Model, three scenarios** (all assumptions are *speculation*; see the constants in `economics.py`):
- The addressable fleet is 3,287 ships (Baltic ice-going plus Arctic).
- The two ship counts may overlap (ships trading in both), so 3,287 is an upper bound.
- Value per ship = a share of the ice fuel penalty we remove, plus a share (25%) of the Arctic insurance uplift.
- We charge a share of that value, and add data sales to ice services, coast guards and insurers.
- Capex is 6 satellites at €15M each (*speculation*: no public unit price found), plus rideshare launch at ≈ $0.7M each (*verified*, secondary: $350k for 50 kg + $7k/kg). Ground and operations cost €8M a year.

| Scenario | Fuel saving | Adoption | Value created/yr | Revenue/yr | Payback on €94M |
|---|---|---|---|---|---|
| Low | 5% | 15% | €11M | €8M | does not pay back → stop after the pathfinder |
| **Base** | **10%** | **30%** | **€38M** | **€25M** | **≈ 5.4 years** |
| High | 15% | 45% | €83M | €62M | ≈ 1.8 years |

**Pitch reading:**
- The pathfinder costs **≈ €16M** and settles the one uncertain input: the measured fuel and time savings.
- The constellation is built only if the base case holds.
- The 10% base saving is cautious: weather routing alone saves 5–15% (*reported*), and ice information cut travel time by up to 34% in complex ice (*verified*, simulation).
- Benchmarks:
  - ICEYE has launched 84 radar satellites of about 85 kg each, builds 50 a year and has raised over €1B (*verified*, company claim). Smallsat SAR is a proven industry, not a science project.
  - A government paid about **€200M for 3 ICEYE satellites plus ground segment** (*verified*, 2025). That is a defence ceiling price, not a unit cost.

## 5. Outlook: the problem grows

- **The paper you named:** Zhao et al., "Arctic Sea Route access reshapes global shipping carbon emissions", *Nat Commun* 16:8431, 29 Sep 2025 (*verified*, Crossref).
  - Under SSP2-4.5 there will be **197** navigable days a year by 2030, **208** by 2050 and **247** by 2100. Under SSP5-8.5 there will be **more than 320** by 2100 (*verified*, Peking Univ. press release).
  - **More than 20,000** Northeast Passage voyages a year by mid-century, about 10× today (*verified*, press release).
  - Arctic routes' share of global shipping emissions rises from **0.22%** to **2.72%** by 2100. Global shipping CO2 rises **8.2%** (*verified*, RePEc abstract). That is why fuel-optimal routing matters more as traffic grows.
- **"Ice-free" means September, not all year:**
  - The first ice-free September could come in the 2030s and is most likely in the 2040s, even under low emissions (*verified* press coverage of Kim et al. 2023, *Nat Commun*).
  - Even under high emissions, only some winter months become ice-free (*verified*, Jahn et al. 2024).
  - Longer seasons on some routes depend on ships accepting "marginally unsafe conditions" (*verified*, Mudryk et al. 2021, *Nat Clim Change*).
- **Our inference (*speculation*, not stated by these sources):** more ships will meet thinner, more mobile and more variable ice, in longer shoulder seasons. That raises the value of fresh ice data rather than reducing it.
- **Traffic is already rising:** ships in the Arctic grew 40% from 2013 to 2025, and distance sailed nearly doubled (*verified*, PAME).

## 6. Three-minute pitch: the 30–40 s for this part

> "Today dromos runs on public satellites. That is the demonstrator you just saw. But public radar sees the Arctic about once a day, a single failure took half of Europe's radar fleet offline for three years, and others decide what we can see.
> So we launch our own: radar smallsats in a polar, dawn-dusk orbit at 600 kilometres. Not geostationary: from there the Arctic is a sliver six degrees above the horizon. Six satellites give us a fresh look at every corridor about once an hour, downlinked in Svalbard and turned into routes on Chalk within minutes.
> Ice already costs Finland alone 200 million euros a year, and fifteen hundred ships sail through Baltic ice every winter, before the Arctic opens up to 20,000 voyages by mid-century. Our base case pays back in about five years, and a 16-million-euro pathfinder proves the savings first."

**Frames:**
- **07 "Why our own satellites":** fresh, safe, better, and build vs buy.
- **08 "Where it flies":** the orbit animation, with GEO for contrast.
- **09 "Why it pays":** the cost of ice, the scenarios and the outlook.

The code is in `pitch/src/frames/own/`. Every number on these frames comes from this page.

## 7. Gaps and open questions

- **No public unit price** for a SAR smallsat. The €15M figure is our assumption. Ask a manufacturer (ICEYE, Capella, Open Cosmos) for a quote.
- **Measured fleet-scale ice-routing savings:** none found. The 34% figure is a simulation, and our own savings are what the pathfinder must prove.
- **Data not found:** Gulf of St. Lawrence, Okhotsk and Bohai traffic counts; NSR escort tariffs; ice-class charter premiums; ice-service budgets (CIS, NIC, FMI); KSAT prices.
- **Dated sources:** the insurance figures are from 2020 and the ESA/EARSC value from 2016. Present them as historical.
- **PAME data conflict:** PAME reports 12.9M nm sailed in 2023 but 11.9M nm in 2025. We could not resolve the conflict, so the pitch quotes ship counts only.
- **Passive microwave on a smallsat** gives coarse resolution. Realistically, we keep using AMSR2/AMSR3 alongside our own satellites.
- **The "buy" price:** $0.46/km² is a catalog price for strip imagery. Prices for tasking at scale are negotiable, so the €154M a year is an order of magnitude, not a quote.
- **Regulation (out of scope):** spectrum and licensing (ITU filing, national licence), plus export control for SAR.

## Sources

- Zhao et al. 2025, *Nat Commun* 16:8431: https://www.nature.com/articles/s41467-025-64437-4 · metadata https://api.crossref.org/works/10.1038/s41467-025-64437-4 · abstract https://ideas.repec.org/a/nat/natcom/v16y2025i1d10.1038_s41467-025-64437-4.html · press release https://urban.pkusz.edu.cn/en/info/1007/1285.htm
- Kim et al. 2023 (coverage): https://phys.org/news/2023-06-arctic-ice-free-decade-earlier-thought.html
- Jahn et al. 2024 (CU Boulder): https://colorado.edu/today/2024/03/05/arctic-could-become-ice-free-within-decade
- Mudryk et al. 2021: https://ideas.repec.org/a/nat/natcli/v11y2021i8d10.1038_s41558-021-01087-6.html
- PAME Arctic shipping: https://pame.is/ourwork/arctic-shipping/astd/ · https://pame.is/news/arctic-shipping-update-37-increase-in-ships-in-the-arctic-over-10-years/
- Traficom 32/2021, effect of sea ice on fuel consumption: https://traficom.fi/sites/default/files/media/publication/Effect%20of%20sea%20ice%20on%20fuel%20consumption%20-%2016-12-2021.pdf
- Traficom, "Shipping in ice conditions in the Baltic Sea": https://traficom.fi/sites/default/files/media/file/Shipping%20%20in%20ice%20conditions.pdf
- CHNL, NSR transits 2025: https://chnl.no/news/main-results-of-nsr-transit-navigation-in-2025/
- Insurance Journal / Reuters 2020: https://www.insurancejournal.com/news/international/2020/10/27/588320.htm
- ESA / EARSC, value of Sentinel data: https://www.esa.int/About_Us/Business_with_ESA/Global_Space_Economic_Forum/Sentinel_data_bring_significant_economic_benefits
- Schmitz et al. 2024, *Annals of Glaciology*: https://www.cambridge.org/core/journals/annals-of-glaciology/article/estimation-of-travel-time-reduction-for-icebreaking-ships-when-considering-ice-information-data/85B8EA351E10E6B500F40BA4B7224F70
- ESA SentiWiki, Sentinel-1 mission: https://sentiwiki.copernicus.eu/web/s1-mission
- ESA, end of Sentinel-1B: https://www.esa.int/Applications/Observing_the_Earth/Copernicus/Sentinel-1/Mission_ends_for_Copernicus_Sentinel-1B_satellite
- ESA, KSAT SvalSat: https://www.esa.int/ESA_Multimedia/Images/2024/08/KSAT_ground_station_in_Svalbard · KSATlite: https://www.ksat.no/ground-network-services/ksatlite/
- ICEYE, Poland contract: https://www.iceye.com/newsroom/press-releases/iceye-to-provide-sar-satellites-for-the-armed-forces-of-poland · company history: https://www.iceye.com/company/history
- SpaceX rideshare pricing (secondary): https://newspaceeconomy.ca/2026/02/27/spacex-rideshare-pricing-as-of-february-2026-what-it-costs-whats-included-and-how-buyers-budget-a-mission/
- Planet imagery hold, 2026: https://www.aljazeera.com/news/2026/4/5/us-satellite-firm-planet-labs-announces-blackout-on-war-on-iran-images
