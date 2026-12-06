# Ice-aware ship route optimization: open-source tools, standards, papers, companies, business case

Researched 2026-12-05. Labels: [PR] = peer-reviewed, [PP] = preprint, [CO] = company/marketing claim, [NEWS] = press/trade press, [GOV] = regulator/intergovernmental, [UNVERIFIED] = from memory or a secondary source, not confirmed this session.

## 1. Open-source routing code (PolarRoute, MeshiPhi, IceNet, others): cost models, can we plug in our own ice map?

### Takeaway
PolarRoute + MeshiPhi (British Antarctic Survey, MIT license, `pip install polar-route`) is the closest thing to a drop-in, production-validated ice router. It has a 3-step CLI (mesh, then vessel, then route), a per-cell ice-resistance speed model driven by sea-ice concentration and thickness, and JSON outputs. It is the obvious thing to reuse: our satellite ice map becomes a MeshiPhi data source, and Chalk runs mesh building and route batches. IceNet (BAS) supplies monthly SIC *forecasts*, not routes.

### Cited Findings
- **PolarRoute** does long-distance route planning in polar waters. It builds a non-uniform (quadtree-like) environmental mesh, computes mesh-optimal paths between waypoints, then smooths them with "physics-informed" methods. License: **MIT** (the authors ask you to cite the paper). — [GitHub bas-amop/PolarRoute](https://github.com/bas-amop/PolarRoute) (the README's clone URL is now `github.com/bas-logist/PolarRoute`; docs are at [bas-logist.github.io/PolarRoute](https://bas-logist.github.io/PolarRoute/))
- **PolarRoute inputs and outputs:** an environment config goes to MeshiPhi to produce `mesh.json`; a vessel config (example: `SDA.config.json`) plus `add_vehicle` produce `vessel_mesh.json`; a route config (e.g. `traveltime.config.json`, optimising travel time or fuel) plus a waypoints CSV plus `optimise_routes` produce `routes.json`. The Python API classes are `MeshBuilder`, `VesselPerformanceModeller` and `RoutePlanner`. Gaussian Random Field test data can be generated without any real data. — [GitHub](https://github.com/bas-amop/PolarRoute)
- **Cost model:** the `SDA` vessel class (for RRS Sir David Attenborough) has `model_resistance`, `model_speed` (an "inversion" that caps speed so ice resistance stays under a threshold) and `model_fuel`. Ice resistance per cell is f(speed, SIC, ice thickness, ice density), following the Colbourne (2000) ice-resistance formulation (concentration, thickness, density, beam, speed). — [PolarRoute SDA API docs](https://bas-amop.github.io/PolarRoute/autoapi/polar_route/vessel_performance/vessels/SDA); [Autonomous Passage Planning for a Polar Vessel, arXiv 2209.02389](https://arxiv.org/pdf/2209.02389) [PP]
- **Reference paper:** Smith, Hall, Coombs, Fekry, Thorne, Long & Fox (2025), "Path-Planning on a Spherical Surface with Disturbances and Exclusion Zones", *JAIR* 82, [doi:10.1613/jair.1.16746](https://doi.org/10.1613/jair.1.16746) [PR]
- **MeshiPhi** (mesh builder) installs automatically with PolarRoute and has a dataloader overview listing the supported sources. — [MeshiPhi manual](https://bas-amop.github.io/MeshiPhi/) (the fetch returned 404 this session; the URL is referenced from the PolarRoute README)
- **IceNet:** Andersson et al. 2021, *Nature Communications* 12:5124 [PR]. It is a probabilistic U-Net ensemble (25 models) forecasting monthly sea-ice probability up to 6 months ahead at 25 km, and it beat ECMWF SEAS5 on seasonal summer forecasts. Code: [tom-andersson/icenet-paper](https://github.com/tom-andersson/icenet-paper) (Zenodo [5176573](https://zenodo.org/record/5176573)). — [paper PDF](https://nora.nerc.ac.uk/529437/1/s41467-021-25257-4.pdf)
- **52°North WeatherRoutingTool (WRT):** open-source Python library for fuel-optimal routing under weather (TwinShip/MariData projects). It is by 52°North, not DLR. — [GitHub 52North/WeatherRoutingTool](https://github.com/52North/WeatherRoutingTool), [docs](https://52north.github.io/WeatherRoutingTool/source/configuration.html)
- **VISIR-2:** open-source Python ship weather routing model from CMCC, Mannarini et al. 2024, *GMD* 17:4355 [PR]. — [paper](https://gmd.copernicus.org/articles/17/4355/2024/gmd-17-4355-2024.pdf)
- **SIMROUTE:** an open routing tool from UPC Barcelona using Copernicus Marine data. — [Copernicus use case](https://marine.copernicus.eu/services/use-cases/simroute-comprehensive-ship-weather-routing-system-using-copernicus-marine)
- **NRC Canada** has an ice-routing tool built on Canadian Ice Service charts. — [NRC](https://nrc.canada.ca/en/stories/breaking-ice-safer-more-efficient-arctic-navigation) [GOV]

### Inferences
- **Fastest credible demo:** our detector writes a NetCDF/GeoTIFF of SIC and thickness. A MeshiPhi custom dataloader (or a pre-gridded NetCDF) feeds it in. PolarRoute computes routes under both its Colbourne speed model and a POLARIS RIO cost (below). We then compare those routes with the great-circle/Suez baseline.
- **Chalk mapping:** sandbox, GPU function (ice segmentation), then a scaling group fanning out many origin–destination × ice-class × date routes, with Chalk features per route (distance, ETA, fuel, CO2, min RIO).
- **How to be "better" than PolarRoute:** it consumes gridded products but has no built-in satellite detection. Our differentiators could be ingesting fresh SAR/AI ice maps at high resolution, POLARIS-compliant cost layers per ice class, uncertainty (IceNet-style probabilistic) and fleet-scale batch routing.

### Gaps
- I did not inspect MeshiPhi's dataloader list or its exact custom-NetCDF schema (the docs URL returned 404). Check the [PolarRoute docs](https://bas-logist.github.io/PolarRoute/) or the repo `meshiphi/dataloaders`.
- I did not confirm operational use of PolarRoute on the RRS Sir David Attenborough beyond the SDA vessel config and the arXiv 2209.02389 title, "Autonomous Passage Planning for a Polar Vessel" [UNVERIFIED as "in operational use"].
- I did not find a GitHub link for the VISIR-2 code or an ice module in WRT/VISIR. As far as I could tell, neither models sea ice.

## 2. Regulatory cost model: IMO Polar Code / POLARIS (MSC.1/Circ.1519)

### Takeaway
POLARIS gives an exact, citable risk-cost function. RIO = Σ Cᵢ (tenths) × RIVᵢ(ice class, ice type). Below are the full RIV tables extracted from the IMO circular. We can map our detected ice type and concentration to the WMO egg-code stage, compute RIO per cell, then use it as a hard constraint (RIO < -10 forbidden) plus a speed cap (elevated risk). That is a strong "regulation-aware" story.

### Cited Findings (all from [MSC.1/Circ.1519, 6 June 2016, PAME copy](https://www.pame.is/images/03_Projects/POLARIS/MSC.1_Circ.1519.pdf) [GOV]; text extracted locally with pdftotext)
- **Formula:** `RIO = (C1×RIV1) + (C2×RIV2) + … + (Cn×RIVn)`, where Cᵢ is the concentration of ice type i in **tenths** and RIVᵢ is its Risk Index Value.
- **Table 1.1 thresholds:**

  | RIO | PC1–PC7 | Below PC7 or no ice class |
  |---|---|---|
  | RIO ≥ 0 | Normal operation | Normal operation |
  | -10 ≤ RIO < 0 | Elevated operational risk | Special consideration |
  | RIO < -10 | Special consideration | Special consideration |

  For voyage planning, special-consideration regimes "should be avoided" (§1.5.3), and elevated-risk areas should also be avoided where possible (§1.4.5).
- **Table 1.2, speed limits under elevated risk:** PC1 11 kn; PC2 8 kn; PC3–PC5 5 kn; below PC5 3 kn. The PDF columns were misaligned on extraction, so this alignment is my reading and should be double-checked.
- **Icebreaker escort (§1.6.4):** for planning with historical ice data, add **+10** to RIO. This is an average and "can vary significantly".
- **Table 1.3, RIVs (standard).** Columns: Ice-free | New | Grey | Grey-white | Thin FY 1st stage | Thin FY 2nd stage | Medium FY <1 m | Medium FY | Thick FY | Second-year | Light MY (<2.5 m) | Heavy MY

  | Class | IF | New | Grey | GW | TFY1 | TFY2 | MFY<1 | MFY | ThkFY | SY | LMY | HMY |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|
  | PC1 | 3 | 3 | 3 | 3 | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 1 |
  | PC2 | 3 | 3 | 3 | 3 | 2 | 2 | 2 | 2 | 2 | 1 | 1 | 0 |
  | PC3 | 3 | 3 | 3 | 3 | 2 | 2 | 2 | 2 | 2 | 1 | 0 | -1 |
  | PC4 | 3 | 3 | 3 | 3 | 2 | 2 | 2 | 2 | 1 | 0 | -1 | -2 |
  | PC5 | 3 | 3 | 3 | 3 | 2 | 2 | 1 | 1 | 0 | -1 | -2 | -2 |
  | PC6 | 3 | 2 | 2 | 2 | 2 | 1 | 1 | 0 | -1 | -2 | -3 | -3 |
  | PC7 | 3 | 2 | 2 | 2 | 1 | 1 | 0 | -1 | -2 | -3 | -3 | -3 |
  | IA Super | 3 | 2 | 2 | 2 | 2 | 1 | 0 | -1 | -2 | -3 | -4 | -4 |
  | IA | 3 | 2 | 2 | 2 | 1 | 0 | -1 | -2 | -3 | -4 | -5 | -5 |
  | IB | 3 | 2 | 2 | 1 | 0 | -1 | -2 | -3 | -4 | -5 | -6 | -6 |
  | IC | 3 | 2 | 1 | 0 | -1 | -2 | -3 | -4 | -5 | -6 | -7 | -8 |
  | Not ice-strengthened | 3 | 1 | 0 | -1 | -2 | -3 | -4 | -5 | -6 | -7 | -8 | -8 |

- **Table 1.4, decayed-ice RIVs:** the same as Table 1.3 except for these rows:
  - PC5: `3 3 3 3 2 2 2 2 1 -1 -2 -2`
  - PC6: `3 2 2 2 2 1 2 1 0 -2 -3 -3`
  - PC7: `3 2 2 2 1 1 1 0 -1 -3 -3 -3`
  - IA Super: `3 2 2 2 2 1 1 0 -1 -3 -4 -4`
  - IA: `3 2 2 2 1 0 0 -1 -2 -4 -5 -5`
  - IB: `3 2 2 1 0 -1 -1 -2 -3 -5 -6 -6`
  - IC: `3 2 1 0 -1 -2 -2 -3 -4 -6 -7 -8`
  - Not ice-strengthened: `3 1 0 -1 -2 -3 -3 -4 -5 -7 -8 -8`

  (PC1–PC4 are unchanged.)
- The circular references HELCOM Rec. 25/7 for Baltic winter navigation. Transport Canada's **AIRSS** (TP 12259) is the Canadian predecessor and alternative ("Ice Numerals"). — [TC AIRSS](https://tc.canada.ca/en/marine-transportation/marine-safety/tp-12259e-arctic-ice-regime-shipping-system-airss-standard) [GOV]

### Inferences
- **Worked example (illustrative arithmetic, not from a source):** an IA ship in 9/10 thick first-year ice gives 9 × (-3) = -27, which falls under special consideration, so the cell is blocked. Mixing 1/10 ice-free water (1 × 3 = +3) only brings it to -24. The cost function can be: block cells with RIO < -10 (or < 0 for non-PC classes); otherwise speed = min(open-water speed, Table 1.2 cap if RIO < 0, Colbourne speed). Time cost = distance / speed.
- **Thickness-to-stage mapping:** satellite thickness → WMO stage. Standard WMO thickness bins are new <10 cm, grey 10–15, grey-white 15–30, TFY1 30–50, TFY2 50–70, MFY 70–120, thick FY >120 cm [UNVERIFIED, from memory of WMO Sea-Ice Nomenclature; thicknesses are not in the circular].

### Gaps
- The season-selection rule (standard vs decayed table) is not captured verbatim. The circular mentions decayed ice during "higher ambient temperatures".

## 3. Research literature with reported savings

### Takeaway
The literature consistently says the NSR distance advantage is real, but fuel and CO2 savings shrink, sometimes to small or variant-dependent, once ice, sea-only paths and realistic speeds are modelled. Fuel-optimal ice routes are ice *detours*, not shortcuts. That supports a pitch of "honest, ice-aware ETAs and risk", not "40 % savings everywhere".

### Cited Findings
- Mohamed, Hendricks & Hu (Dec 2025): A* on a 0.5° grid comparing Suez, Cape and NSR. The NSR stays shortest, but fuel/CO2 savings versus Suez are small and variant-dependent under realistic speeds, and slow steaming can erase the advantage. — [arXiv 2512.01076](https://arxiv.org/abs/2512.01076v1) [PP]
- Companion paper (same group): enforcing sea-only feasibility adds about 10 % route length. Continuous ice-safe trans-Arctic routes appear only from mid-August, and with depth plus ice constraints together there was no continuous safe trans-Arctic route in the tested season. — [arXiv 2512.08434](https://arxiv.org/html/2512.08434v1) [PP]
- Yamaguchi & Matsuzawa (NIPR): an A* Arctic optimizer extended to minimise fuel. The fuel-optimal route is an ice-detour close to the fastest route, not the short-cut. — [NIPR PDF](https://nipr.repo.nii.ac.jp/record/15422/files/IA_Yamaguchi_00281_01.pdf) [PR/proceedings, venue unverified]
- Chalmers (Ringsberg group): a voyage planning tool for Arctic transits of cargo ships. Dijkstra minimises fuel with time and safety as constraints, together with an Arctic Ship Performance Model. That model's fuel predictions agree well with full-scale NSR measurements. — [Chalmers 515742](https://research.chalmers.se/en/publication/?id=515742), [ASPM](https://research.chalmers.se/en/publication/2f21a985-9148-4586-bb24-af0580a3ca93) [PR]
- Lehtola et al. (2019), "Sea captains' views on automated ship route optimization in ice-covered waters", *J. Navigation*. Of 11 reviewed ice-routing tools, many lack published full validation, and the core objectives are travel efficiency and safety. — [Cambridge PDF](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/170A6F251146BA86B9E30A05F9DF64E3/S0373463319000651a.pdf/sea_captains_views_on_automated_ship_route_optimization_in_icecovered_waters.pdf) [PR]
- Graph-based methods (A*/Dijkstra) dominate ice routing. — Schmitz (Cambridge 2024), via [Cambridge core reader](https://www.cambridge.org/core/product/85B8EA351E10E6B500F40BA4B7224F70/core-reader) [PR, details unverified]
- GIS-based automatic route planning from CIS ice data. — [ISPRS IJGI 5(3):36](https://mdpi.com/2220-9964/5/3/36/html) [PR]

### Inferences
- **A credible "better" angle:** fuse fresh satellite ice detection (most tools use daily 25 km SIC or weekly charts) with a POLARIS + resistance cost and IceNet-like uncertainty, then validate against AIS tracks. Lehtola notes validation is the field's weak spot.

### Gaps
- Not retrieved: Choi et al. 2015, Kuuliala et al., FMI "IBNet" (icebreaker assistance simulation), and RL-based ice routing papers.
- I have no exact savings percentages from full texts. The figures above come from abstracts and snippets.

## 4. Companies and products

### Takeaway
The market splits into three groups. (a) Satellite ice-information apps: Drift+Noise IcySea, national ice services, ICEYE/KSAT SAR. (b) General weather-routing and e-navigation vendors that bolt on ice layers: NAVTOR, StormGeo, Kongsberg. (c) Research prototypes with automated ice routing: DLR FAST-CAST 2, BAS PolarRoute, NRC. Truly automated, satellite-driven ice routing delivered to the bridge is still at pilot stage, which is the gap.

### Cited Findings
- **Drift+Noise IcySea** (an AWI spin-off founded in 2014, co-developed with MET Norway):
  - Low-bandwidth app tested over Iridium, covering the Arctic and Antarctic.
  - Combines Sentinel-1 SAR and optical imagery with SIC and drift, and adds Arctic-wide drift-forecast trajectories plus a route measurement tool.
  - Users include cargo ships, icebreakers, expedition cruise ships and research vessels.
  - Pricing not public; a free trial exists.

  — [Copernicus use case](https://marine.copernicus.eu/services/use-cases/icysea-new-ice-information-app-navigation-polar-regions), [ESA InCubed](https://incubed.esa.int/portfolio/esa-incubed-icysea/) [CO/GOV]
- **DLR FAST-CAST 2** (mFUND, about €1.4 M; partners Uni Bremen, Drift+Noise, EOMAP; support from AWI):
  - First automated routes through *drifting* ice. Ice age from TerraSAR-X and Sentinel-1 polarimetry is combined with drift forecasts and EOMAP satellite-derived bathymetry, at 160 m resolution with a 72 h forecast.
  - Routes are delivered to the bridge via IcySea.
  - Tested on Polarstern (22 Sep–2 Oct 2024) and a Royal Arctic Line vessel off West Greenland (spring 2024, static charts).
  - No savings quantified.

  This is the closest prior art to our concept. — [DLR news 2024](https://www.dlr.de/en/latest/news/2024/pilot-project-provides-automated-shipping-routes-through-drifting-sea-ice-for-first-time) [GOV]
- **DLR EOC** also does AI-supported sea-ice mapping (2025). — [DLR EOC](https://www.dlr.de/en/eoc/latest/news/2025/ai-supported-sea-ice-mapping)
- **NAVTOR NavStation:** waypoints over Copernicus Marine sea-ice forecasts plus wind, wave and current layers, on about 3,000 vessels. This is manual planning on ice layers, not automated ice optimisation. — [Copernicus use case](https://marine.copernicus.eu/services/use-cases/ship-routing-ice-covered-areas-navtor-services) [CO]
- **StormGeo + KSAT:** ESA-funded demonstration combining SAR sea-ice imagery with weather for Arctic risk management (shipping, cruise). — [StormGeo](https://www.stormgeo.com/solutions/oil-and-gas/articles/european-space-agency-funds-stormgeo-ksat/) [CO]. StormGeo does forecasting and advisory work, while Kongsberg owns the onboard technology stack (claims more than 3,000 vessels). — [Maritime Executive 2026](https://maritime-executive.com/article/time-not-distance) [NEWS]
- **ICEYE:** X-band SAR microsat constellation marketed for ice conditions, movement and iceberg tracking, with daily or several-times-daily revisits (Gulf of Bothnia example). FMI used ICEYE imagery in the ESA BalticAIMS project for drift and classification. — [ICEYE](https://www.iceye.com/applications/sea/iceberg-monitoring) [CO]; [BalticAIMS report](https://sykedata.ymparisto.fi/earthobservation-1/project/balticaims/BalticAIMS_CCN1_FinalReport_1.1.pdf) [GOV]
- **FMI ice service** makes Baltic SAR-based products pass by pass. Copernicus Marine publishes Baltic SIC and thickness charts (SEAICE_BAL_SEAICE_L4_NRT_OBSERVATIONS_011_004 / _011), which are free. — [CMEMS product](https://data.marine.copernicus.eu/product/SEAICE_BAL_SEAICE_L4_NRT_OBSERVATIONS_011_004/description) [GOV]

### Inferences
- **Positioning:**
  - "IcySea shows you the ice; we compute the POLARIS-compliant, fuel-optimal route and re-plan it as new SAR passes arrive, at fleet scale on Chalk."
  - Incumbent weather routers (StormGeo, NAVTOR, Kongsberg) treat ice as an overlay, which is the opening.

### Gaps
- Not researched this session: Polar View, Wärtsilä/NAPA polar routing, DTN, MDA/RADARSAT services, Rosatom NSR digital services, Planet, GHGSat, 2024–26 startups.
- No pricing found for any ice service.

## 5. Business case numbers and responsible framing

### Takeaway
- **Headlines:** Rotterdam–Yokohama via the NSR is about 27–55 % shorter than via Suez, depending on source and assumptions; "~40 %" is the common headline. That saves about 12–15 days (NSR Information Office, via FreightWaves).
- **Volumes are tiny:** 103 NSR transits in 2025 and about 3.2 Mt of transit cargo; 2026 had already passed 104 transits by 30 Sep. Northwest Passage complete transits were 41 (2023) and 38 (2024).
- **Downsides:** sanctions/geopolitics, below-cost Russian escort tariffs, a leaky Arctic HFO ban, black carbon.

### Cited Findings
- **Distance:**
  - "Rotterdam–Yokohama 40 % shorter, Rotterdam–Shanghai 30 %, Kirkenes–Yokohama 56 %" — [gCaptain](https://gcaptain.com/schudi-shipping-northern-sea-route/) [NEWS]
  - About 12,840 nm vs about 5,770 nm for Rotterdam–Yokohama — [Shipuniverse](https://www.shipuniverse.com/the-north-sea-route-nsr-advantage-10-big-cost-saving-insights-for-shipowners/) [NEWS, low reliability]
  - Yokohama 11,133 vs 7,010 nm (27 %) — [trans.info](https://trans.info/en/northern-sea-route-393940) [NEWS]
- **Time:** 12–15 days saved Asia–N. Europe — [FreightWaves citing the NSR Information Office](https://www.freightwaves.com/news/arctic-passage-presents-unique-opportunities-environmental-risks) [NEWS]
- **NSR 2025:**
  - 103 transits by 88 vessels (52 eastbound / 51 westbound) vs 97 in 2024. By type: 34 tankers, 23 bulkers (15 in 2024), a record 15 container transits (11 in 2024), 5 LNG.
  - Transit cargo about 3.2 Mt per Rosatom; CHNL concurs. Containers: Rosatom says about 400 kt, CHNL estimates about 287 kt.

  — [CHNL](https://chnl.no/news/main-results-of-nsr-transit-navigation-in-2025/), [High North News](https://en.highnorthnews.com/business/northern-sea-route-2025-season-concludes-with-stable-transit-traffic-amid-challenging-ice-conditions/1096859)
- **Total NSR cargo** (domestic plus transit) fell for a second straight year in 2025. — [Moscow Times Feb 2026](https://www.themoscowtimes.com/2026/02/09/russias-northern-sea-route-cargo-volumes-fall-for-second-straight-year-a91895) [NEWS]
- **NSR 2026:** 104 confirmed transits by 30 Sep 2026 (already above all of 2025), about 3.7 Mt. — [gCaptain](https://gcaptain.com/northern-sea-route-transits-surpass-2025-total-as-arctic-shipping-gains-momentum/) [NEWS]
- **Northwest Passage:** complete transits 41 (2023) and 38 (2024), 117 over 2020–24 (SPRI data). — [Belfer Center](https://www.belfercenter.org/research-analysis/explainer-northwest-passages-shipping-potential-legal-status-and-whats-stake). 430 vessels cumulative through the 2024 season — [USNI/SNAME PDF](https://higherlogicdownload.s3.amazonaws.com/SNAME/3383113f-3070-4ddd-acd4-504418eb35a9/UploadedImages/USNI_Oceans_21_NWP_Published.pdf)
- **Icebreaker escort:**
  - Tariffs are a regulated natural monopoly, differentiated by GT, ice class, distance and season, and are currently below cost.
  - Proposed levy: RUB 20.07 (~$0.24) per tonne on exports; an earlier idea was $1.5/t on NSR cargo from 2027.
  - Russian icebreaker cost to clients is quoted at RUB 52 M (~$612 k) per day without the levy [NEWS, figure context unclear].

  — [Arctic Today](https://www.arctictoday.com/russia-seeks-to-raise-funds-to-build-two-new-icebreakers/), [Interfax](https://interfax.com/newsroom/top-stories/112067/), [MarineLink](https://www.marinelink.com/news/russia-raise-b-arctic-icebreaker-543252)
- **Arctic HFO ban (IMO, effective July 2024) has loopholes:**
  - Waivers and exemptions mean it is fully effective only from 2029 — [WWF Canada](https://wwf.ca/stories/reducing-black-carbon-in-the-arctic/)
  - About 74 % of HFO-using ships can continue (ICCT, via news); Arctic HFO use rose 75 % over 2015–19 — [ICCT](https://theicct.org/publication/the-international-maritime-organizations-proposed-arctic-heavy-fuel-oil-ban-likely-implications-and-opportunities-for-improvement/) [PR-ish white paper]
  - Black carbon from Arctic shipping rose 85 % over 2015–19, and the ban cuts it by only about 5 % (Clean Arctic Alliance, advocacy) — [Yahoo/Conversation](https://au.news.yahoo.com/world-most-polluting-fuel-banned-140039043.html)
  - IMO voluntary Arctic black-carbon guidelines were agreed at MEPC in Oct 2024
  - Russia is reportedly not implementing the ban

### Inferences
- **Framing for the pitch:** not "everyone will take the NSR". Instead, every ship already operating in ice (Baltic winter traffic, Canadian Arctic resupply, Antarctic logistics, about 100 NSR and about 40 NWP transits a year, plus Arctic cruise ships) needs safer, POLARIS-compliant, fuel-optimal routes. Avoiding heavy ice saves fuel and CO2 and reduces hull risk.
- **Baltic winter navigation** is the largest and least geopolitically fraught market. Note: no traffic count for it was retrieved this session.
- **CO2 savings:** use ΔCO2 = Δfuel × 3.114 t CO2/t HFO [UNVERIFIED this session; it is the IMO MEPC/4th GHG Study carbon factor for HFO as commonly cited]. LFO is about 3.151 and MGO/MDO about 3.206 [UNVERIFIED].

### Gaps
- No sourced fuel-per-day figures for container or bulk ships were retrieved. Search IMO 4th GHG Study or Clarksons; [UNVERIFIED] ballpark is tens of tonnes per day depending on size and speed.
- No Arctic insurance premium data was found.
- No official Transport Canada/NORDREG 2025 NWP counts were found.
- No Baltic winter traffic numbers were retrieved; check Traficom/SMHI winter navigation statistics.

## 6. Validation data

### Takeaway
- **AIS:** PAME's ASTD is the authoritative Arctic AIS dataset, but access requires an application and fees for non-Arctic-state users, so it is unlikely to be available within 15 h.
- **Ice:** free gridded ice (Copernicus Marine SIC and Baltic charts, plus national ice charts) is readily available. For a hackathon, use public ice charts plus a few public AIS tracks or known voyage reports (e.g. Polarstern, SDA cruise tracks) for qualitative validation.

### Cited Findings
- **PAME ASTD:**
  - Arctic AIS plus ship characteristics, with about 350 users across 80+ affiliations.
  - Three access levels: Level II/III strip MMSI, IMO and name; Level III also groups ship types coarsely.
  - Apply via pame@pame.is; there is a fee structure for non-Arctic-state applicants.
  - AIS does not cover 100 % of traffic.

  — [PAME ASTD](https://pame.is/ourwork/arctic-shipping/astd/), [ASTD data doc Mar 2026](https://pame.is/site/assets/files/3307/astd_data_document_-_23_march_2026.pdf), [Access doc](https://pame.is/images/03_Projects/ASTD/Access/Access_to_ASTD_June_2024.pdf) [GOV]
- **Copernicus Marine Baltic SIC/thickness charts** (NRT L4, free). — [CMEMS](https://data.marine.copernicus.eu/product/SEAICE_BAL_SEAICE_L4_NRT_OBSERVATIONS_011_004/description) [GOV]
- **Canadian Ice Service charts** are used by NRC's routing tool. — [NRC](https://nrc.canada.ca/en/stories/breaking-ice-safer-more-efficient-arctic-navigation) [GOV]

### Inferences
- **Fast validation recipe:**
  1. Pick a historical date with a public ice chart (CIS, or US NIC/NSIDC SIGRID-3 egg codes, which map directly to POLARIS stages).
  2. Route an IA vessel through it.
  3. Show the RIO along our route vs the great-circle route.
  4. Overlay a known transit track if one is available.

### Gaps
- Not verified this session: download endpoints for US NIC/NSIDC SIGRID-3 archives, CIS archive, DMI/MET Norway charts, Global Fishing Watch or other free AIS sources covering the Arctic, and Polarstern/SDA public cruise tracks.
