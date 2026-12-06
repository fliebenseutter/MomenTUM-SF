# Satellite-for-society reviews: open problems → multi-edge inference chains ending in non-market decisions

Scope note: citation counts were pulled live from the OpenAlex API on 2026-12-05 (`api.openalex.org/works?search=...`). Full text was read for **Burke et al. (NBER WP version of the Science review)** only. Everything else is abstract, press, or search-summary level, and is marked as such. Statements tagged "(unverified tonight)" come from background knowledge and were not checked in this session.

## Q1. Which highly cited reviews define the open problems, and what do they say?

### Takeaway
The best-sourced list of open problems is Burke et al.'s nine "directions for future work". Read alongside Proctor et al. (measurement-error bias downstream), Benami et al. (basis risk in index insurance) and Tellman et al. (flood exposure with optical gaps), they share one theme: per-pixel accuracy is no longer the bottleneck. The bottlenecks are (a) measuring *change over time*, (b) evaluating against the *downstream decision* rather than against noisy ground truth, and (c) error that propagates into decisions.

### Cited Findings
**Citation counts (OpenAlex, 2026-12-05)**
| Paper | Venue | Cites | Seen |
|---|---|---|---|
| Zhu et al. 2017, Deep Learning in RS: comprehensive review | IEEE GRSM [doi](https://doi.org/10.1109/mgrs.2017.2762307) | 4,542 | abstract |
| Rolnick et al. 2022, Tackling Climate Change with ML | ACM Comput. Surv. [doi](https://doi.org/10.1145/3485128) | 2,351 | abstract |
| Jean et al. 2016, satellite + ML predict poverty | Science [doi](https://doi.org/10.1126/science.aaf7894) | 2,111 | abstract |
| Tellman et al. 2021, flood exposure | Nature [doi](https://doi.org/10.1038/s41586-021-03695-w) | 1,872 | abstract/press |
| Zhou et al. 2019, Satellite RS of surface urban heat islands: progress, challenges, perspectives | Remote Sens. [doi](https://doi.org/10.3390/rs11010048) | 1,281 | title only |
| Burke, Driscoll, Lobell, Ermon 2021 | Science [doi](https://doi.org/10.1126/science.abe8628) (+35 for the NBER version) | 638 | **full text (NBER w27879)** |
| Yeh et al. 2020, economic well-being in Africa | Nat. Comms [doi](https://doi.org/10.1038/s41467-020-16185-w) | 629 | title |
| Kalluri et al. 2007, RS surveillance of arthropod vector-borne disease: review | PLoS Pathog [doi](https://doi.org/10.1371/journal.ppat.0030116) | 349 | title |
| Benami et al. 2021, RS + crop modelling + economics for agri risk mgmt | Nat Rev Earth Env [doi](https://doi.org/10.1038/s43017-020-00122-y) | 342 | abstract/summaries |
| Staley et al. 2016/17, post-fire debris-flow rainfall thresholds (USGS M1 model) | Geomorphology [doi](https://doi.org/10.1016/j.geomorph.2016.10.019) | 319 | title |
| Rolf et al. 2021, MOSAIKS | Nat. Comms [doi](https://doi.org/10.1038/s41467-021-24638-z) | 269 | title |
| Tuia et al. 2024, AI to Advance EO: models, trends, pathways forward | IEEE GRSM [doi](https://doi.org/10.1109/mgrs.2024.3425961) | 204 | abstract ([arXiv 2305.08413](https://arxiv.org/abs/2305.08413)) |
| de Leeuw et al. 2014, Potential and uptake of RS in insurance: review | Remote Sens. [doi](https://doi.org/10.3390/rs61110888) | 198 | title |
| Hay et al. 1998, mosquito habitat → malaria seasons from RS: problems & perspectives | Parasitol Today [doi](https://doi.org/10.1016/s0169-4758(98)01285-x) | 191 | title |
| Witmer 2015, Remote sensing of violent conflict: eyes from above | IJRS [doi](https://doi.org/10.1080/01431161.2015.1035412) | 133 | title |
| Ratledge et al. 2022, ML to assess livelihood impact of electricity access | Nature [doi](https://doi.org/10.1038/s41586-022-05322-8) | 116 | title |
| OpenDengue (Clarke et al. 2024), global dengue case-count dataset | Sci Data [doi](https://doi.org/10.1038/s41597-024-03120-7) | 82 | title |

Other source counts: not checked (OpenAlex only). Google Scholar counts typically run higher (unverified tonight).

**Burke et al. (full text read, [NBER w27879](https://www.nber.org/papers/w27879))**
- Nine directions for future work. The ones that matter here:
  - **#1** "Particularly needed are datasets that track outcomes over time so that models can be optimized to detect changes."
  - **#2** "Fewer studies have then gone the next step to evaluate the actual application of the outcome measure… [define] meaningful loss functions for the specific task at hand."
  - **#4** creative fusion, e.g. "optical + radar."
  - **#6** "Measuring changes over time… temporal evaluation at a local level is difficult because there exist few ground datasets."
  - **#8** pitfalls in causal inference: "can poverty predictions… be used to study the impact of new road construction on poverty, if… the model looks for a road?"
  - The remaining items are #3 interpretability, #5 scaling, #7 sampling and #9 privacy. — [NBER PDF](https://www.nber.org/system/files/working_papers/w27879/w27879.pdf)
- Noise in the test data makes measured performance look worse than it is. In Uganda, a maize model "performed twice as well when evaluated on high-quality test data" as on noisy held-out data. — [NBER PDF](https://www.nber.org/system/files/working_papers/w27879/w27879.pdf)
- Satellite features "could always explain more than half, and often more than 75%" of survey asset-wealth variation. Consumption is predicted worse. — same
- Gridded population products agree only modestly: r=0.62–0.78 globally and r≈0.45 on average across 47 African countries. Agreement nears r=1 only at 100 km aggregation. — same. *This matters for any chain with an "exposure = population × hazard" edge.*
- Operational adoption is limited. "there exist no updated, global-scale estimates of smallholder crop productivity, economic wellbeing, or informal settlements that a decision-maker could immediately use." Users are urged to "transparently define the counterfactual." — same

**Measurement error downstream**
- Proctor, Carleton & Sum (NBER w30861, 2023) compared remotely sensed variables with co-located US ground truth. In regressions, "more than three-quarters of the 95% confidence intervals… fail to contain the true coefficient." Differential measurement error is the largest driver. Their fix is multiple imputation. — [NBER w30861](https://nber.org/papers/w30861) (search summary). A related arXiv paper shows that map-only regression is attenuated toward zero for error-in-X — [arXiv 2407.13659](https://arxiv.org/pdf/2407.13659)

**Insurance**
- Benami et al.: "reliably and cheaply assessing production losses remains challenging in complex landscapes." A contract's value depends on capturing losses "when people suffer most." They recommend better ground-reference data and "audits to account for inevitable misestimation." — [Stanford FSI summary](https://fse.fsi.stanford.edu/node/22164) (abstract-level only)
- Basis risk decomposes into zonal risk (heterogeneity within a zone) and design risk (an index that predicts poorly). — [arXiv 2111.08601](https://ar5iv.labs.arxiv.org/html/2111.08601)

**Floods**
- Tellman 2021 mapped 913 of 3,054 Dartmouth Flood Observatory events (2000–2018), keeping the ones with mostly cloud-free 250 m MODIS views. Population in observed-inundation areas grew by 58–86 M from 2000 to 2015. 255–290 M people were exposed. Dam breaks are under 2% of events but had a +177% increase in exposure proportion. — [CSDMS PDF mirror](https://csdms.colorado.edu/pub/users/kettner/paper/s41586-021-03695-w.pdf), [UMich release](https://news.umich.edu/new-satellite-data-reveal-increasing-proportion-of-worlds-population-exposed-to-floods). The cloud-free selection means flash, urban and cloudy floods are under-sampled, which is the opening for SAR.

**Health**
- Lowe et al. 2021 (Lancet Planet Health) studied 558 Brazilian microregions, 2001–2019. Dengue relative risk peaks 1 month after extreme wet conditions (RR 1.56, 95% CI 1.41–1.73) and 4 months after drought (RR 1.43, 1.22–1.67). Drought risk is higher in urbanised areas because of water storage. — [doi](https://doi.org/10.1016/s2542-5196(20)30292-8) (search summary)
- A search found no study linking Sentinel-1 surface water to InfoDengue cases. The closest found uses Landsat/Sentinel-2 indices. — [OSTI](https://www.osti.gov/servlets/purl/1832339)

**AI-for-EO (Tuia 2024)**
- From the abstract: the challenges sit under computer vision, ML, knowledge-based AI, "explainable AI and causal inference," "physics-aware models," "user-centric approaches," and ethics. Specific statements were not seen. — [arXiv 2305.08413](https://arxiv.org/abs/2305.08413)

### Inferences
- The strongest *stated* gaps that a 15 h team can attack are Burke #2 (evaluate on the decision), #6 (change detection with temporal ground truth) and #4 (SAR + optical), plus Proctor's error propagation. A chain that **carries error bars edge by edge and scores itself against a decision-relevant ground truth** answers three stated problems at once. That is the pitch.
- The oil-tank failure mode, where measurement error exceeds the weekly signal, maps onto Proctor's differential-error finding. Every chain below therefore uses **event-scale signals** (fire, flood, decades of channel migration). Gradual drifts are avoided, because satellite SNR is high for large step changes.

### Gaps
- No full text read for Rolnick, Tuia, Jean, Rolf, Yeh, Benami, Tellman or Zhou, so their "future directions" sections are not quoted directly.
- Only OpenAlex counts. No Google Scholar or Semantic Scholar comparison.
- No highly cited humanitarian/conflict RS review with explicit open problems was found beyond Witmer 2015 (133 cites).

## Q2. Which open problems are still open in 2026 and attackable in 15 h with free data?

### Takeaway
Attackable tonight: (1) post-fire debris-flow triage, because USGS publishes both the model and the assessments; (2) SAR flood extent vs insurance claims, because OpenFEMA NFIP claims are public; (3) multi-decade channel migration vs bridge risk. Health and conflict chains have weaker spatial ground truth, so their kill tests are likely to fail.

### Cited Findings
- USGS post-fire debris-flow hazard assessments are public. They come as a 2025+ PWFDF collection with Python/CLI access, plus releases for 2024 (doi 10.5066/P13GTMAX) and 2013–2023 (doi 10.5066/P142R8E2). — [USGS data page](https://www.usgs.gov/programs/landslide-hazards/science/postfire-debris-flow-hazard-assessment-data), [PWFDF collection](https://catalog.data.gov/dataset/post-wildfire-debris-flow-hazard-assessment-pwfdf-collection), [2013–2023](https://www.usgs.gov/data/2013-2023-post-wildfire-debris-flow-hazard-assessments)
- OpenFEMA NFIP redacted claims are available via the API (`/api/open/v2/FimaNfipClaims`). v2 is reportedly frozen as of 2026-06-01, and v3 is at [fema.gov/openfema-data-page/nfip-redacted-claims-v3](https://www.fema.gov/openfema-data-page/nfip-redacted-claims-v3). Files are large, so page through the API. — [data.gov](https://catalog.data.gov/dataset/fima-nfip-redacted-claims-openfema), [mebauer/nfip-datasets](https://github.com/mebauer/nfip-datasets)
- NOAA Storm Events bulk CSV runs 1950 to at least Oct 2025. A details file dated 2026-03-23 exists. — [NCEI ftp page](https://www.ncei.noaa.gov/stormevents/ftp.jsp), [CSV dir](https://www.ncei.noaa.gov/pub/data/swdi/stormevents/csvfiles/)
- Burke #6 (temporal ground truth) is still open because local panel ground truth is scarce — [NBER](https://www.nber.org/system/files/working_papers/w27879/w27879.pdf). The USGS assessments, NFIP claims (with dateOfLoss) and Storm Events records are *event-dated* ground truth in the US, which partly sidesteps that scarcity.
- InfoDengue is Brazil's arbovirus early-warning system for health departments — [TGHN pathfinder PDF](https://media.tghn.org/medialibrary/2026/05/Pathfinder_InfoDengue_EN.pdf). OpenDengue provides global case counts — [Sci Data](https://doi.org/10.1038/s41597-024-03120-7).

### Inferences
- Sentinel-1/2 and Landsat via Microsoft Planetary Computer STAC (no key), Copernicus DEM, Microsoft/Overture building footprints, FHWA National Bridge Inventory, JRC Global Surface Water, ERA5 and MRMS precipitation are all free and anonymous or near-anonymous (unverified tonight).
- ACLED needs registration and terms acceptance, so it is risky for tonight (unverified tonight).

### Gaps
- The NFIP v3 schema was not checked. v2 had censusTract, rounded lat/lon, dateOfLoss and amounts (unverified tonight).
- The InfoDengue public API endpoint was not verified (background knowledge: `info.dengue.mat.br/api/alertcity`).

## Q3. Proposed chains (4–6, each ≥3 edges, each combining ≥2 stated open problems)

### Takeaway
Ranked by expected signal survival: **A (fire → debris flow → road triage)** > **B (SAR flood → buildings → NFIP claims → adjuster/uninsured outreach and parametric basis-risk audit)** > **C (channel migration → bridge scour → inspection triage)** > D (water anomaly → dengue → vector-control allocation, built as an *ablation* kill test) > E (roof/LST heat → ED visits) > F (drought → herd movement → conflict early warning). Shared design for all of them: Chalk carries **per-edge uncertainty**, using Proctor-style multiple imputation, and evaluates on the **decision** (Burke #2).

### Cited Findings (per chain; evidence links above unless new)

**Chain A: burn severity + slope → debris-flow likelihood → rain-triggered probability → road-segment closure and crew staging**
- **Edges**
  1. Sentinel-2/Landsat dNBR → burn severity.
  2. Severity + DEM slope + soil → Staley M1 likelihood per drainage basin ([Staley 2016, 319 cites](https://doi.org/10.1016/j.geomorph.2016.10.019)).
  3. MRMS/NWS QPF 15-min intensity → P(debris flow) per basin per storm.
  4. Intersect with OSM road segments and downstream population → ranked closure list.
- **Open problems combined:** Burke #2 (decision loss: a false negative on an evacuation road costs far more than a false positive), #6 (change: pre/post-fire), and Tuia's physics-aware models.
- **Signal vs error**
  - Edge 1: dNBR contrast after high-severity burns is large relative to sensor noise (unverified quantitatively).
  - Edge 2: the error is model error, but USGS has published outputs, so you can test your reproduction against them.
  - Edge 3: rainfall intensity error is the dominant term, so propagate an ensemble.
- **Ground truth:** USGS assessments; NOAA Storm Events "Debris Flow" event type with locations; USGS debris-flow inventories (unverified tonight).
- **Smallest kill test (≤3 h):** For one 2024/2025 fire with a published USGS assessment, compute your own dNBR → M1 likelihood per basin. Report the Spearman correlation with the USGS basin likelihoods. **Kill if ρ<0.6.** Then backtest: did basins ranked in the top decile produce the Storm Events debris-flow reports?
- **Demo:** Slide a storm-intensity control and the road-closure map and crew-staging list re-rank live.
- **Chalk role:** GPU functions for tile mosaicking and dNBR over many fires. A feature pipeline keyed by `basin_id` and `road_segment_id`, with point-in-time features (fire date, storm time) so the backtest has no leakage. Sandboxes fetch STAC.

**Chain B: Sentinel-1 flood extent → flooded-building counts → expected NFIP claims per tract → (i) adjuster/IHP outreach to the "uninsured gap", (ii) parametric-trigger basis-risk audit**
- **Edges**
  1. S1 VV change detection → flood mask. SAR is used because Tellman's MODIS approach drops cloudy events.
  2. Mask ∩ building footprints → flooded buildings per census tract.
  3. Flooded buildings × policy-in-force (OpenFEMA policies) → expected claims.
  4. Residual (flooded − claimed) → tracts where uninsured households likely need FEMA IHP outreach.
  5. Alt decision: simulate a parametric payout on the tract flooded fraction, then measure zonal vs design basis risk against claims ([arXiv 2111.08601](https://ar5iv.labs.arxiv.org/html/2111.08601)).
- **Open problems combined:** Tellman's optical gaps; Benami's basis risk and "audits"; Proctor's error propagation; Burke #4 (SAR + optical).
- **Signal vs error**
  - Edge 1: SAR under-detects urban and vegetated flooding because of double bounce and canopy (unverified tonight). Pick a flat, open-terrain event such as Hurricane Ian 2022 in SW Florida. Avoid Helene in Asheville, which was steep-valley flash flooding.
  - Edge 2: footprint error is small.
  - Edge 3: NFIP take-up varies greatly by tract, and that is the point of the residual.
- **Ground truth:** NFIP claims (dateOfLoss, tract); FEMA IHP valid registrations ([OpenFEMA IHP](https://www.fema.gov/openfema-data-page/individuals-and-households-program-valid-registrations-v2)).
- **Kill test:** For one event, correlate tract flooded-building share with claims per policy. **Kill if Spearman ρ<0.4**, meaning the residual would be noise.
- **Demo:** Tract map with three layers: SAR-flooded, insured claims, and the "unseen need" residual with error bars. Plus a parametric-payout slider showing basis-risk cost.
- **Chalk role:** GPU SAR processing per scene, a tract-level feature store joining claims and policies, and offline queries for the multi-event backtest.

**Chain C: multi-decade channel migration → bridge scour/approach risk → inspection triage**
- **Edges**
  1. Landsat/JRC Global Surface Water occurrence and transitions → channel centreline migration rate within 1 km of each bridge.
  2. Migration rate + flood frequency → scour/approach-erosion risk.
  3. Rank NBI bridges for inspection beyond their regular cycle.
- **Open problems combined:** Burke #6 (change over time; this chain uses 30+ years, so it has a high SNR) and #2 (decision-based evaluation).
- **Signal vs error:** Migration of tens of metres per decade on large alluvial rivers exceeds 30 m pixel registration error when integrated over decades. Small streams fail, so restrict to rivers ≥90 m wide (heuristic, unverified tonight).
- **Ground truth:** FHWA NBI item 113 (scour critical) and condition-rating changes; NOAA Storm Events bridge-damage narratives (unverified tonight).
- **Kill test:** Among bridges over wide rivers, does migration rate predict a scour-critical code after controlling for river width and age? **Kill if AUC gain <0.05.**
- **Demo:** A ranked bridge list with a time-lapse of the channel walking toward the pier.
- **Chalk role:** GPU raster time series per bridge buffer (thousands of buffers × 35 years) and a feature pipeline keyed by `structure_number`.

**Chain D: water/wetness anomaly → mosquito habitat proxy → dengue incidence (lagged) → vector-control team allocation (Brazil)**
- **Edges**
  1. S1/S2 surface-water and wetness anomaly per municipality.
  2. Habitat proxy.
  3. Cases 1–4 months later (Lowe 2021 lags).
  4. Allocate a fixed number of control teams across municipalities.
- **Open problems combined:** Burke #4 (fusion), #2 (decision loss), and health-from-EO.
- **Signal vs error:** *Aedes aegypti* breeds mainly in household containers (background knowledge), so 10 m water is a weak proxy. Lowe shows that rainfall extremes alone carry RR ≈1.4–1.6.
- **Kill test (an ablation, and the honest framing):** Does the satellite water anomaly add out-of-sample skill over ERA5 rainfall + SPEI + case autoregression? **Kill if ΔMAE <2%.** A negative result is still a demo of "edge didn't survive", which is exactly what the team's oil-tank lesson asks for.
- **Ground truth:** InfoDengue weekly municipal cases; [OpenDengue](https://doi.org/10.1038/s41597-024-03120-7).
- **Chalk role:** Feature pipeline keyed by municipality-week with strict point-in-time joins, and an ablation grid on GPU.

**Chain E: Landsat LST + roof albedo/material → indoor heat exposure → heat-related ED visits → cooling-centre siting**
- **Signal vs error:** LST is not air or indoor temperature. A Philadelphia study compares LST with mean radiant temperature for heat mapping and finds they differ — [Urban Climate 2023](https://doi.org/10.1016/j.uclim.2023.101615). See also the [Zhou 2019 SUHI review](https://doi.org/10.3390/rs11010048).
- **Ground truth:** The CDC Heat & Health Tracker is regional or coarse (unverified tonight).
- **Assessment:** Spatial ground truth is likely too coarse, so the kill test probably fails. Keep it only as a stretch.

**Chain F: NDVI/forage anomaly → pastoral movement → farmer–herder conflict early warning (Sahel/East Africa)**
- **Edges:** forage scarcity index (cf. operational IBLI NDVI products, [JAG 2014](https://doi.org/10.1016/j.jag.2013.12.010)) → observed herd/water-point congregation (observation only) → ACLED conflict events → pre-positioning of mediation/humanitarian staff.
- **Keep observation separate from motive:** the satellite sees forage and congregation, never intent.
- **Risks:** ACLED registration; noisy event geolocation; mixed literature (not reviewed tonight).
- **Assessment:** Weakest chain.

### Inferences
- **Recommended build: A**, with B as the second chain if time allows. Both have public event-dated ground truth, step-change signals and a decision with an asymmetric loss. Chalk does visible GPU work (raster processing over many events) plus point-in-time feature backtests.
- **The unifying "signal survives each edge" device:** At every edge, report signal = between-unit variance of the edge output and error = imputation variance (Proctor). Show the SNR ratio per edge in the demo. Kill any edge where SNR <1. This directly answers the oil-tank failure.

### Gaps
- No quantitative dNBR, SAR-flood or GSW error figures were sourced tonight. Kill-test thresholds are heuristics, not literature values.
- Sentinel-1 coverage for a chosen event and NFIP v3 field names need checking before committing.
- NBI item-113 availability and the CDC tracker granularity were not verified.
