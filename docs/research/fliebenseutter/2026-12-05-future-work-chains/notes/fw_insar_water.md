# Future work / limitations in highly cited InSAR-infrastructure and satellite-hydrology papers, and merged hackathon chains

Citation counts: OpenAlex API `cited_by_count`, pulled 2026-12-05 (Google Scholar counts usually run about 1.3–2x higher). Access level: **FT** = I read the full text (or the relevant sections); **ABS** = abstract only; **NONE** = I could not get the text (paywall or bot block; MDPI and HAL returned 403 or Anubis). Where a row says ABS or NONE, the "future work" column comes only from the abstract or is marked as a gap. Nothing in those rows is invented.

## Q1. Highly cited papers and their own limitation / future-work statements

### Takeaway
The highly cited core rests on a few repeated admissions. InSAR measures relative line-of-sight motion of scatterers, and turning that motion into structural risk or aquifer volume is unsolved: compressibility, thermal effects, and processing-chain disagreement. Satellite water storage is limited by revisit, hypsometry extrapolation and coarse resolution (GRACE). Evaporation is the least-constrained term (instantaneous RMSE about 38% of the mean).

### Cited Findings

**A. InSAR / ground motion**

1. **Ferretti, Prati, Rocca 2001, "Permanent scatterers in SAR interferometry", IEEE TGRS, doi:10.1109/36.898661**: peer-reviewed, **~6,200 cites (OpenAlex)**. NONE (paywalled). I could not verify the paper's limitation statements in full text, so I quote none. — [OpenAlex](https://api.openalex.org/works/doi:10.1109/36.898661)
   - The follow-up **SqueeSAR (Ferretti et al. 2011, TGRS, doi:10.1109/TGRS.2011.2124465)**, ~2,100 cites, was developed to add distributed scatterers in non-urban areas. That implies PS density outside built-up areas was the limitation of 2001 (my inference from the title and purpose; I did not read the text). — [OpenAlex](https://api.openalex.org/works/doi:10.1109/TGRS.2011.2124465)
2. **Crosetto et al. 2016, "Persistent Scatterer Interferometry: A review", ISPRS J. P&RS, doi:10.1016/j.isprsjprs.2015.10.011**: peer-reviewed, **~1,380 cites**. NONE in this session (OA PDF exists). — [OpenAlex](https://api.openalex.org/works/doi:10.1016/j.isprsjprs.2015.10.011)
3. **Crosetto, Solari et al. 2020, "The Evolution of Wide-Area DInSAR: From Regional and National Services to the European Ground Motion Service", Remote Sens. 12(12):2043**: peer-reviewed, **~270 cites**. ABS (MDPI 403). The abstract says the paper discusses "key technical aspects related to wide-area A-DInSAR monitoring" and describes EGMS as "the most important wide-area A-DInSAR deformation monitoring system ever developed". I could not quote its limitation section. — [OpenAlex abstract](https://api.openalex.org/works/doi:10.3390/rs12122043)
4. **Milillo et al. 2019, "Pre-Collapse Space Geodetic Observations of Critical Infrastructure: The Morandi Bridge, Genoa", Remote Sens. 11(12):1403**: peer-reviewed, **~216 cites**. ABS (MDPI 403). The claim: "the deck next to the collapsed pier was characterized since 2015 by increasing relative displacements"; COSMO-SkyMed shows "increased deformation magnitude over time … between 12th March 2017 and August 2018". It used CSK and Sentinel-1 (2009–2018) plus Envisat (2003–2011). — [OpenAlex](https://api.openalex.org/works/doi:10.3390/rs11121403). In NASA/JPL press coverage the lead author said the method complements maintenance and does not replace it. — [JPL](https://www.jpl.nasa.gov/news/new-method-can-spot-failing-infrastructure-from-space)
   - **Direct rebuttal: Lanari, Reale, Bonano, Verde et al. 2020, Remote Sens. 12:4011 (Comment)**, peer-reviewed comment, ~34 cites. ABS. They reprocessed the same CSK data with SBAS and TomoSAR: "nothing of the pre-collapse large displacements reported in Milillo et al. (2019) appears in our results, leading us to deeply disagree". — [OpenAlex](https://api.openalex.org/works/doi:10.3390/rs12244011)
   - **The open problem this exposes:** precursor detection on bridges depends on the processing chain. Signal versus error is contested even with 3 m CSK data.
5. **Castellazzi, Martel, Galloway, Longuevergne 2016, "Assessing Groundwater Depletion and Dynamics Using GRACE and InSAR: Potential and Limitations", Groundwater, doi:10.1111/gwat.12453**: peer-reviewed review, **~180 cites**. ABS (Wiley 403). The abstract states its limitations:
   - GRACE "fails in providing groundwater storage change estimates at local or regional scales" because it needs more than 100,000 km².
   - "InSAR applications to groundwater depletion assessments are limited to aquifer systems susceptible to measurable deformation".
   - "the inversion of InSAR-derived displacement maps into volume of depleted groundwater storage (both reversible and largely irreversible) is confounded by vertical and horizontal variability of sediment compressibility."
   - Source: [OpenAlex](https://api.openalex.org/works/doi:10.1111/gwat.12453)
6. **Smith & Majumdar 2020, "Groundwater Storage Loss Associated With Land Subsidence in Western US Mapped Using Machine Learning", WRR, doi:10.1029/2019WR026621**: peer-reviewed, **~130 cites**. ABS. Limitations it names for prior work: InSAR "is computationally expensive to estimate at scale and is subject to tropospheric and ionospheric errors", and GPS "leaves many temporal and spatial gaps". Result: ~2.0 km³/yr of groundwater storage lost to pumping-induced compaction (2015–16); California accounts for 75% of Western US subsidence. — [OpenAlex](https://api.openalex.org/works/doi:10.1029/2019WR026621)
7. **Herrera-García et al. 2021, "Mapping the global threat of land subsidence", Science, doi:10.1126/science.abb8549**: peer-reviewed, **~660 cites**. ABS only (one-line summary: "Nineteen percent of the global population may face a high probability of subsidence"). I did not see the future-work text. — [OpenAlex](https://api.openalex.org/works/doi:10.1126/science.abb8549)
8. **Ohenhen, Shirzaei et al. 2024, "Disappearing cities on US coasts", Nature 627, doi:10.1038/s41586-024-07038-3**: peer-reviewed, **~186 cites**. FT (Europe PMC XML, PMC10917664). Limitation and future-work quotes:
   - "The calculated exposure does not account for the value of critical infrastructure (such as airports, schools, hospitals, power plants, roads and railways) … hence represents a conservative value."
   - "our analysis applies an undefended approach, which does not consider the presence of flood-control structures"
   - "The absence of coastal cities from Oregon and Washington is a result of the lack of high-resolution VLM data for the US northwest coast"
   - Exposure from their VLM "is not distinguishable within uncertainty in most of the cities" when compared with IPCC projections. This is an honest statement that the signal sits near the error.
   - Source: [Europe PMC](https://europepmc.org/article/PMC/PMC10917664)
9. **NASA OPERA DISP-S1** (product, not a paper; few citations). It is a hybrid PS/DS displacement product built from CSLC. The validated DISP-S1 static layers v1 were released on 2026-07-15 and are served via ASF DAAC and AWS. I found no official known-issues list. — [Earthdata alert](https://www.earthdata.nasa.gov/data/alerts-outages/opera-disp-s1-static-layers-product-released); [OPERA DISP fact sheet](https://www.earthdata.nasa.gov/s3fs-public/2024-04/OPERA-DISP_Fact_Sheet.pdf)

**B. Satellite hydrology**

10. **Rodell et al. 2009, "Satellite-based estimates of groundwater depletion in India", Nature, doi:10.1038/nature08238**: **~3,290 cites**. Not read this session. — [OpenAlex](https://api.openalex.org/works/doi:10.1038/nature08238)
11. **Rodell et al. 2018, "Emerging trends in global freshwater availability", Nature 557, doi:10.1038/s41586-018-0123-1**: peer-reviewed, **~2,520 cites**. FT (PMC6077847, first ~100k characters).
    - "due to GRACE's coarse spatial resolution" attribution needs auxiliary data. The footprint is ~200,000 km² at low latitudes.
    - "Apparent TWS trends in about one-third of the study regions represent partial cycles"
    - "all will require continued observation to better understand their causes and constrain their rates"
    - "no literature yet exists on quantifying leakage errors in 1° mascon solutions" (Methods)
    - Caspian: they cannot separate diversions, withdrawals and evaporation.
    - Key numbers: N. India −19.2 ± 1.1 Gt/yr; Caspian −23.7 ± 4.2 Gt/yr; all but one region changed by more than Lake Mead's ~32 Gt capacity.
    - Source: [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC6077847/)
12. **Famiglietti 2014, "The global groundwater crisis", Nat. Clim. Change, doi:10.1038/nclimate2425**: **~2,280 cites**. NONE (paywalled, no abstract in OpenAlex). — [OpenAlex](https://api.openalex.org/works/doi:10.1038/nclimate2425)
13. **Biancamaria, Lettenmaier, Pavelsky 2016, "The SWOT Mission and Its Capabilities for Land Hydrology", Surv. Geophys., doi:10.1007/s10712-015-9346-y**: peer-reviewed, **~715 cites**. NONE (HAL blocked by Anubis; no abstract in OpenAlex). From Busker's citation of SWOT specs: ~20 cm average storage accuracy for water bodies ≥250 m × 250 m (see #15). — [OpenAlex](https://api.openalex.org/works/doi:10.1007/s10712-015-9346-y)
14. **Gao, Birkett, Lettenmaier 2012, "Global monitoring of large reservoir storage from satellite remote sensing", WRR, doi:10.1029/2012WR012063**: peer-reviewed, **~510 cites**. ABS.
    - Scope: 34 reservoirs; altimetry (1992–2010) combined with MODIS 250 m area gives an elevation–area curve, then storage.
    - Accuracy against the 5 largest US reservoirs: R = 0.92–0.99, NRMSE 3–15%, MAE 4% of capacity.
    - The limitation is implicit: only reservoirs with "good quality surface elevation data", i.e. under an altimeter track.
    - Source: [OpenAlex](https://api.openalex.org/works/doi:10.1029/2012WR012063)
15. **Busker et al. 2019, "A global lake and reservoir volume analysis using a surface water dataset and satellite altimetry", HESS 23:669**: peer-reviewed, **~434 cites**. FT. Limitation quotes:
    - Small water bodies have "a RMSE of several decimetres or larger" (§5.1).
    - "Water level estimations are only possible if the water body is located along mission-dependent ground tracks" (§5.1).
    - The GSW monthly data "does not include exact dates of the Landsat observations", which gives up to a 1-month area/level mismatch (§5.3).
    - Extrapolated hypsometry "should be considered with caution" (§3.2); ~15% of volumes are extrapolated.
    - Future work: "The current methodology needs to be refined to include lakes that split into multiple lakes during extreme drying" (§5.3); "Future plans are to include Sentinel-1 and Sentinel-2 in the GSW dataset"; Africa and SW Europe Landsat coverage "still remains a limitation"; the data "could potentially be included as an a priori water storage dataset" for SWOT (§6).
    - Results: 137 lakes; mean R² 0.58; validation NRMSE 7.4%; Lake Mead lost ~20 km³ from 2000 to 2015.
    - Source: [HESS](https://hess.copernicus.org/articles/23/669/2019/hess-23-669-2019.html)
16. **Pekel et al. 2016, "High-resolution mapping of global surface water…", Nature, doi:10.1038/nature20584**: **~6,320 cites** (the GSW dataset Busker and Zhao build on). Not read. — [OpenAlex](https://api.openalex.org/works/doi:10.1038/nature20584)
17. **Zhao et al. 2022, "Evaporative water loss of 1.42 million global lakes", Nat. Commun. 13:3686, doi:10.1038/s41467-022-31125-6**: peer-reviewed, **~300 cites**. FT (PMC9240014). Limitation quotes:
    - "A full energy balance under ice conditions is not explicitly simulated"
    - "a simple 0 °C isothermal approach cannot accurately represent the freeze and thaw events"
    - "the limited Landsat global coverage during its early years affects the data quality"
    - Area method R² = 0.17 for lakes <0.01 km²
    - Total uncertainty 9.93%
    - Numbers: ~1,500 ± 150 km³/yr. Reservoirs are 5% of storage and 10% of area but **16% (235 km³/yr) of evaporation**, rising 5.4% per decade versus 2.1% for all lakes.
    - It does not mention SWOT.
    - Source: [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9240014/)
18. **Fisher et al. 2023, "Remotely sensed terrestrial open water evaporation", Sci. Rep., doi:10.1038/s41598-023-34921-2**: peer-reviewed, **~33 cites** (already in the prior round, included for its error budget). FT (PMC10199918).
    - AquaSEBS (used by ECOSTRESS/OpenET) validated against 19 sites. Instantaneous r² 0.71, bias 13%, RMSE 38% of mean. With high wind (>7.5 m/s) it degrades to RMSE 62%. Daily RMSE is 1.2–1.5 mm/day.
    - "evaporation formulations that incorporate wind speed are highly vulnerable to uncertainties in wind speed measurements"
    - Future: "radar measurements from SWOT will enable monitoring of changes in reservoir and lake water height levels"; synergy with SBG, TRISHNA, LSTM, Hydrosat and SWOT "will be key".
    - Source: [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC10199918/)

### Inferences
- The recurring structural gaps across papers are:
  - (i) **observable-to-quantity inversion**: compressibility for InSAR-to-groundwater volume (Castellazzi); hypsometry extrapolation (Busker).
  - (ii) **processing-chain dependence**: Milillo vs Lanari.
  - (iii) **attribution**: GRACE needs auxiliary data (Rodell 2018); the Caspian evaporation vs withdrawal split.
  - (iv) **evaporation is the worst-constrained term**: Fisher 38% RMSE; Zhao 10%.
- These are the joints where a hackathon "merge" can add value: use one paper's observable to constrain another paper's unconstrained term.

### Gaps
- Full-text limitation sections are missing for Ferretti 2001, Crosetto 2016/2020, Milillo 2019, Castellazzi 2016, Biancamaria 2016, Herrera-García 2021 and Famiglietti 2014 (paywalled, or MDPI/HAL blocked automated fetch). Quotes for those come from abstracts only.
- I did not get Google Scholar or Semantic Scholar counts; all counts are OpenAlex.

## Q2. Which future-work items are still open in 2026

### Takeaway
SWOT has partly closed the Busker/Gao "altimeter track" gap: lake storage now works at roughly 5–6 cm WSE RMSE and <10% volume error. Bridge-precursor reliability (Milillo/Lanari), InSAR-to-aquifer-volume inversion (Castellazzi) and evaporation accuracy (Fisher) remain open. OPERA DISP-S1 (validated 2026) newly makes North-America-wide VLM available, which addresses Ohenhen's NW-coast data gap. I found no paper doing that yet.

### Cited Findings
- **SWOT storage (follow-ups to Biancamaria/Busker).** Most of this rests on press releases and preprints that I did not read in full.
  - A 2026 *Journal of Remote Sensing* study of 1,596 Chinese lakes reports volume-change errors mostly within 10% (best 3.92%), with level-based beating area-based. I saw only press coverage. — [EurekAlert](https://www.eurekalert.org/news-releases/1120547); [CAS news](https://english.cas.cn/newsroom/research-news/202603/t20260327_1154061.shtml)
  - A HESS 2026 / egusphere-2025-6366 preprint gives filtered LakeSP WSE RMSE ≈6 cm, PCC 0.89, with ~60 valid timestamps per lake. The alternative workflow keeps 125, and numbers differ between manuscript versions. — [preprint](https://egusphere.copernicus.org/preprints/2026/egusphere-2025-6366/egusphere-2025-6366-manuscript-version4.pdf); [HESS 30:6443](https://hess.copernicus.org/articles/30/6443/2026/hess-30-6443-2026.pdf)
  - An earlier LakeSP v1.1 check (Remote Sens. 2024, 16:1244) found "biases up to some decimeters" on some lakes, plus small-lake mis-assignment. — [MDPI PDF](https://mdpi-res.com/d_attachment/remotesensing/remotesensing-16-01244/article_deploy/remotesensing-16-01244.pdf)
- **EGMS for bridges (thermal).** An ISPRS 2023 paper found EGMS L3 consistent with CSK along bridges, but with a "slightly lower magnitude in both velocity and thermal expansion coefficient". The thermal coefficient is therefore estimable from EGMS, but biased low. — [ISPRS Archives XLVIII-1-W2-2023-1235](https://isprs-archives.copernicus.org/articles/XLVIII-1-W2-2023/1235/2023/)
- **Regional multi-bridge InSAR anomaly classification** (Univ. Bologna, Po River railway bridges). It notes that heterogeneity between bridges makes comparison hard, which is still open. — [UNIBO postprint](https://cris.unibo.it/bitstream/11585/999051/3/SHM_postprint.pdf)
- **Temperature compensation must include thermal inertia** (Eng. Structures 2025). Plain T-regression leaves lagged residuals that look like anomalies. — [UNIBO PDF](https://cris.unibo.it/retrieve/handle/11585/1014321/65d3362a-2140-47c8-85a5-f4632acd8ee8/1-s2.0-S0141029625005978-main.pdf)
- **OPERA DISP-S1** validated static layers were released 2026-07-15. I found no DISP-specific known-issues bulletin. — [Earthdata](https://www.earthdata.nasa.gov/data/alerts-outages/opera-disp-s1-static-layers-product-released)

### Inferences
- **Still open:**
  - (a) Robust, chain-independent bridge and dam anomaly flags from wide-area InSAR (EGMS/OPERA) after thermal and inertia correction.
  - (b) The elastic versus inelastic split of subsidence, i.e. how much aquifer capacity is permanently lost, at basin scale.
  - (c) Evaporation as a closed term in reservoir budgets.
  - (d) VLM exposure for Oregon and Washington plus infrastructure value (Ohenhen's stated gaps). OPERA data now exists, but I found no published analysis using it for this.
- **Mostly closed:** reservoirs off altimeter tracks (SWOT), at least for lakes larger than ~250 m.

### Gaps
- I did not verify whether EGMS's own updates (2019–2023 or later) now publish a seasonal or thermal parameter per point.
- I found no 2024–2026 paper explicitly closing Castellazzi's compressibility-inversion problem. I did not search exhaustively.

## Q3. MERGE: project ideas (2–4) combining future work from at least two papers

All numbers below marked "(calc)" are my own back-of-envelope calculations from the cited error figures. They are not from the papers.

### Idea 1: "Evaporation Is Bigger Than the Error Bar" (SWOT × open-water evaporation × hypsometry) on Lake Mead and Lake Powell
- **Combines:**
  - Busker §6: use GSW/altimetry as SWOT a priori, and the 1-month date mismatch.
  - Fisher 2023: "SWOT … in conjunction" with AquaSEBS evaporation.
  - Zhao 2022: reservoir evaporation is 16% of the total and the fastest-growing share, with no SWOT link in that paper.
  - Rodell 2018: the Caspian-type evaporation vs withdrawal attribution problem.
- **Reveal sentence:** "Over one 21-day SWOT cycle, Lake Mead's evaporation is larger than SWOT's own storage error, so a satellite can now separate 'water lost to the sky' from 'water released downstream' at a single reservoir."
- **Chain:**
  1. SWOT LakeSP WSE (observation) → ΔS via the GSW/DAHITI area–elevation curve (intermediate).
  2. Subtract ECOSTRESS/OpenET AquaSEBS evaporation × area (interpretation).
  3. The residual is inflow minus release; compare it with USBR reported releases (ground truth).
  4. Map head to Glen Canyon / Hoover generation (EIA-923).
  5. Decision: hours to minimum power pool (Powell 3,490 ft), and replacement-power cost.
- **Signal vs error (calc):**
  - Mead area ≈300 km² (approximate; verify). With 1.2–1.5 mm/day daily RMSE (Fisher) against plausible summer evaporation of 5–8 mm/day (gap: Mead-specific evaporation not sourced here), 21-day evaporation ≈ 300e6 m² × 6e-3 × 21 ≈ **38 Mm³**.
  - SWOT WSE RMSE ~6 cm → 300e6 × 0.06 ≈ **18 Mm³** per epoch; differencing two epochs gives about √2 × 18 ≈ 25 Mm³.
  - So the evaporation signal is about 1.5× the ΔS noise: marginal but positive.
  - Evaporation's own error over 21 days is about 25% of 38 ≈ 10 Mm³. Error compounds at the residual step, inflow − release = ΔS + E, where the errors add in quadrature (≈27 Mm³).
  - Releases at Hoover are large (order of 20+ Mm³/day; verify), so the release term dominates. This is the oil-tank-shadow risk: evaporation is detectable only against reported releases, not as a free-standing number.
- **Data (free tonight):**
  - SWOT LakeSP via PO.DAAC / Hydroweb.next (Earthdata login).
  - OpenET (open-water ET; API key) or ECOSTRESS L3 ET via LP DAAC.
  - USBR RISE / Lower Colorado daily elevation, release and evaporation reports.
  - EIA-923 monthly hydropower generation.
  - GSW (Pekel) on GEE or JRC.
- **Smallest kill test (≤2 h):** download SWOT LakeSP for Lake Mead, compute ΔS between consecutive passes, and compare it with USBR daily-elevation ΔS. If RMSE exceeds 15 cm (twice the published ~6 cm), the evaporation term is below noise. Kill, or switch to monthly aggregation.
- **Chalk:**
  - GPU function computing per-pixel AquaSEBS (Penman–Monteith / SEBS-style energy balance) from Landsat/ECOSTRESS LST rasters over the lake surface, run for N reservoirs.
  - Feature pipeline keyed by reservoir: ΔS_swot, E_aquasebs, residual, head, MW-capacity proxy.
  - Online resolver: "reservoir X → days to power pool".

### Idea 2: "Permanent Loss Ledger" (InSAR inelastic subsidence × GRACE × canal capacity) in California's Central Valley
- **Combines:**
  - Castellazzi 2016: the InSAR-to-volume inversion is "confounded by … compressibility"; GRACE fails below 100,000 km².
  - Smith & Majumdar 2020: InSAR is "computationally expensive to estimate at scale"; ~2.0 km³/yr storage loss.
  - Rodell 2018: GRACE attribution needs auxiliary data; leakage is unquantified.
  - Ohenhen 2024: exposure omits infrastructure.
- **Reveal sentence:** "The seasonal bounce in the ground (elastic) versus the ratchet that never comes back (inelastic) tells you how much of the 2021–22 drought's pumping permanently destroyed aquifer capacity, and which canal reaches lost flow capacity because of it."
- **Chain:**
  1. OPERA DISP-S1 vertical displacement time series (observation).
  2. Decompose into a seasonal harmonic (elastic) and a multi-year trend (inelastic) (intermediate).
  3. With a skeletal storage coefficient from the literature, convert to volume (interpretation; Castellazzi's confound lives here).
  4. Cross-check the basin sum against GRACE-FO mascon groundwater anomaly (TWS minus CDEC reservoirs minus soil moisture).
  5. Intersect with canal centerlines (California Aqueduct / Friant-Kern, from OSM or DWR) and compute differential subsidence along the canal.
  6. Decision: which canal reaches lose conveyance, and which irrigation districts are exposed (water-price or land-fallowing proxy).
- **Signal vs error:**
  - Central Valley subsidence reaches tens of cm/yr in hotspots (well established; the USGS figure is not sourced here). InSAR noise is ~mm–cm, so the signal is far above noise at the first step.
  - The volume conversion has a factor-of-several compressibility uncertainty, which dominates.
  - GRACE: ~2 cm EWH-type error over ~200,000 km², roughly the size of the Central Valley. A basin total is OK, but sub-basin attribution is impossible (Rodell). The error compounds at step 3, so report a range.
  - Canal step: differential subsidence along a canal is a geometric fact, with low error, so the decision layer can skip the volume step entirely. That is the robust path.
- **Data:**
  - OPERA DISP-S1 (ASF / AWS us-west-2, Earthdata login), or the California DWR TRE-Altamira InSAR subsidence dataset (CNRA open data, 2015–present).
  - GRACE-FO JPL mascons (PO.DAAC).
  - CDEC reservoir storage.
  - OSM canals.
- **Kill test:** pull DISP-S1 frames over the Tulare basin. If you cannot see a clear seasonal amplitude above the residual scatter at more than 50% of pixels, the elastic/inelastic split fails. Fall back to trend-only along-canal profiles.
- **Chalk:**
  - GPU batch harmonic + trend least-squares on millions of pixel time series; this is substantive.
  - Sandbox for ASF download and processing.
  - Feature pipeline per canal segment: subsidence gradient, inelastic fraction, and the district served.

### Idea 3: "Thermometer Bridges" (EGMS thermal fingerprint × anomaly triage × the Milillo/Lanari dispute)
- **Combines:**
  - Milillo 2019 (precursors claimed) with Lanari 2020 (not reproducible): the open problem is chain dependence.
  - ISPRS 2023: EGMS thermal-expansion coefficient is biased low but consistent.
  - Eng. Structures 2025: thermal inertia is needed.
  - UNIBO: multi-bridge heterogeneity.
  - Crosetto 2020: EGMS as a continent-wide service.
  - This extends "Dam Heartbeat" to the bridge fleet.
- **Reveal sentence:** "Every bridge in EGMS breathes with temperature. We fit each bridge's breathing, including the lag, and flag the ones whose residual drifts in a way temperature cannot explain, then test that flag against bridges that actually failed."
- **Chain:**
  1. EGMS L2b/L3 points within OSM bridge polygons (observation).
  2. Per-point regression on ERA5 2 m temperature with lag/inertia kernel (intermediate: thermal coefficient α, lag τ).
  3. Residual trend and change-point (interpretation).
  4. Fleet ranking normalized by span type (UNIBO heterogeneity).
  5. Decision: inspection priority. Optional finance hook: Italian or Spanish municipal/regional infrastructure budgets. This hook is weak, so separate it from the physics.
- **Signal vs error:**
  - Thermal motion on long decks is mm–cm per season. Sentinel-1 point noise is ~mm–several mm, so the thermal fit is OK.
  - Precursor residuals are claimed to be mm-level. Lanari shows that this level is comparable to processing artifacts. **This is where error ≥ signal, the oil-tank analogue.** Any "precursor" flag must be robust across ascending/descending tracks and EGMS L2a/L2b.
- **Data:** EGMS (free registration at egms.land.copernicus.eu; bulk download); OSM bridges (Overpass); ERA5 (CDS API, free key; or Open-Meteo archive, no key).
- **Kill test:** retrospective check on a known post-2015 collapse in the EGMS footprint. The Albiano Magra / Caprigliola bridge (Italy, collapsed April 2020) is a candidate; I have not verified its EGMS coverage. If no residual anomaly appears before failure, the demo becomes a thermal-fingerprint atlas (still defensible) rather than early warning.
- **Chalk:** GPU function for millions of per-point lagged regressions plus change-point detection; feature store keyed by bridge_id; online resolver "bridge → α, τ, residual z-score".

### Idea 4: "The Missing Northwest" (OPERA VLM × Ohenhen exposure × flood insurance)
- **Combines:**
  - Ohenhen 2024's explicit gaps: no NW-coast VLM; infrastructure excluded; undefended approach.
  - OPERA DISP-S1 validated North-America coverage (2026).
  - Herrera-García 2021: subsidence probability. Abstract only.
- **Reveal sentence:** "Ohenhen et al. had to leave Oregon and Washington out of 'Disappearing cities' for lack of land-motion data. NASA's new OPERA product fills that hole tonight, and we compute the missing exposure, including the critical infrastructure they explicitly didn't count."
- **Chain:**
  1. DISP-S1 LOS displacement → vertical (asc/desc combination or LOS projection assumption) (intermediate).
  2. Add NOAA sea-level-rise scenarios plus a DEM to get the area below MHHW by 2050.
  3. Overlay OSM critical infrastructure and OpenFEMA NFIP policies/claims (exposure).
  4. Decision: under-priced flood zones.
- **Signal vs error:**
  - NW-coast VLM is mm/yr (tectonic uplift and local subsidence). DISP-S1's reference frame and atmospheric error may be about the same size.
  - Ohenhen already found exposure "not distinguishable within uncertainty" for most cities, so expect the same. The error compounds at the DEM step: lidar DEM vertical error of ~10–20 cm far exceeds 25 years × a few mm/yr. **High kill risk.**
- **Data:** OPERA DISP-S1 (ASF); NOAA SLR viewer data and DEMs; OpenFEMA NFIP; OSM.
- **Kill test:** compare DISP-S1 velocities with NGL GNSS station velocities at 5 to 10 NW-coast stations. If the scatter exceeds 2 mm/yr, drop the idea.
- **Chalk:** GPU raster ops (DEM + VLM + SLR scenario ensembles) and a feature pipeline per parcel or asset.

### Inferences
- **Best risk/reward:** Idea 1 (the signal-vs-error calculation is favorable and USBR truth exists) and Idea 3 (biggest data volume, best fit for Chalk's GPU, and kill test built in).
- **Idea 2 is the most scientifically "open"** (Castellazzi). It keeps a robust fallback: along-canal differential subsidence.
- **Idea 4 is fragile:** DEM error exceeds the VLM signal.
- All four keep physical observation (WSE, LOS mm, gravity) separate from interpretation (volume, evaporation, risk).

### Gaps
- Not sourced and must be verified before use: Lake Mead surface area and evaporation rate; Hoover daily releases; Central Valley maximum subsidence rates; Friant-Kern capacity loss; EGMS coverage of the Albiano Magra bridge; DISP-S1 accuracy versus GNSS.
- EGMS and Earthdata require free registrations. Do them tonight, because approvals are normally instant but should not be assumed.
