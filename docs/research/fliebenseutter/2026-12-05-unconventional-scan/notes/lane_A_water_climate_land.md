# Lane A: Unconventional satellite hackathon ideas (water, climate, land, infrastructure)

Context: 3 people, ~15 h build, MomenTUM SF / Chalk challenge, Dec 5–6 2026. Labels: [PR] = peer-reviewed, [PP] = preprint/conference abstract/thesis, [PROJ] = project/agency page, [SPEC] = our speculation/inference.

## Q1. Which 4–6 candidates are credible, surprising and buildable tonight?

### Takeaway
Six candidates, ranked. The top two are (1) **"Nile Ledger"**: where the Blue Nile's water sits and how much evaporates, GERD vs Lake Nasser, from SAR extents + pre-dam DEM + SWOT heights + Landsat thermal; and (2) **"Dam Heartbeat"**: reading reservoir level and structural health from millimetre bending of dam crests in EGMS InSAR, fitted at scale on Chalk. The others are #3 "Aquifer breathes" (OPERA DISP-S1 seasonal uplift as a pumping meter), #4 cooling-water plume as a power-plant on/off meter, #5 "crust as a scale" (reservoir loading; likely fails the way the oil-tank idea did), and #6 sand-dredger counts from Sentinel-1 (credible but already done).

### Cited Findings
**C1 Nile Ledger (GERD ↔ Nasser storage and evaporation shift)**
- The only SWOT-specific GERD work found is a Twente MSc thesis (Tazwar 2024) [PP]. It could not validate SWOT volumes for lack of in-situ data, though its trends agreed with other altimetry — [thesis page](https://essay.utwente.nl/essays/106406); [PDF](https://essay.utwente.nl/fileshare/file/106406/Tazwar_MA_ITC.pdf)
- EGU26-8732 (Tazwar et al.) [PP]: Sentinel-1 extents via edge-Otsu, volumes via DEM contouring across impoundment stages. The SWOT Lake Single-Pass product matched poorly (IoU ≈ 0.33) — [abstract](https://meetingorganizer.copernicus.org/EGU26/EGU26-8732.html)
- EGU26-20510 (Tardy et al.) [PP]: SWOT surface measurements alone lack the precision for quantitative volume monitoring, so the authors fuse it with Sentinel-2 — [abstract](https://meetingorganizer.copernicus.org/EGU26/EGU26-20510.html)
- Space-derived height accuracy is worse on reservoirs than on natural lakes: 1 cm bias / 3 cm SD at Murnersee vs 31 cm bias / 13 cm SD at Lac de Joux [PP] — [EGU25-18942](https://meetingorganizer.copernicus.org/EGU25/EGU25-18942.html)
- Lake Nasser evaporation is ≈12 km³/yr [PR] — [Water 2021, 13(6):769](https://mdpi.com/2073-4441/13/6/769)
- A satellite study estimated Lake Nasser seepage at 7.7–18 km³/yr (2010–2015) and found a decreasing GRACE trend over Nasser while GERD's rose [PR; seen in a search snippet only, full text returned 403] — [Water 2022, 14(7):1061](https://www.mdpi.com/2073-4441/14/7/1061)
- OpenET's open-water model (PT-JPL + AquaSEBS) was evaluated at 19 in-situ sites, including a Lake Nasser Bowen-ratio site (monthly) [PR] — [Sci Rep 2023, 10.1038/s41598-023-34921-2](https://www.nature.com/articles/s41598-023-34921-2)
- The SWOT LakeFlow method (lake mass balance → discharge) reports a median NSE of 0.88 and 14% relative bias, and adding modelled evaporation improves it [PR/USGS] — [USGS pub](https://pubs.usgs.gov/publication/70273939)
- One Egyptian study projects a GERD area of ~1874 km² at 74 km³ capacity [PR, regional journal] — [Water 2021 / DOAJ](https://doaj.org/article/caf6b932de314298b0fc5f14caea5d94)
- NASA Earth Observatory GERD context — [NASA](https://science.nasa.gov/earth/earth-observatory/keeping-a-satellite-eye-on-gerd-149699/)

**C2 Dam Heartbeat (EGMS dam crest motion → hydrostatic + thermal decomposition)**
- InSAR radial displacement at Sanalona Dam (Mexico) correlated strongly with reservoir level, with a seasonal peak of ~13 mm [PR] — [Risk Rene et al. 2023](https://repositorioinstitucional.ceu.es/bitstream/10637/14581/1/Risk_Rene_et_al_Remote_Sensing_2023.pdf); [UJaen copy](https://rujapre.ujaen.es/bitstreams/dec06ee0-5e7b-44b3-b6aa-c6030449e64c/download)
- In a Turkish dam study, rising water pushes the crest downstream and falling water pulls it back upstream [PR] — [Nat Hazards 2025](https://link.springer.com/article/10.1007/s11069-025-07447-1)
- A gravity-dam study fused Sentinel-1 persistent scatterers (PS) with pendulum data. Water-level × temperature interaction terms improved predictions, but noisy PS points had to be filtered out [PR] — [Remote Sens 2025, 17(6):1026](https://mdpi.com/2072-4292/17/6/1026)
- Confounders [PR]: at one Chinese dam, consolidation settlement dominated over water level — [RS 16:365](https://mdpi-res.com/d_attachment/remotesensing/remotesensing-16-00365/article_deploy/remotesensing-16-00365.pdf). At a rockfill dam, cumulative displacement correlated only weakly with level, while displacement change correlated more strongly — [EGU25-2745](https://meetingorganizer.copernicus.org/EGU25/EGU25-2745.html)
- EGMS ships Basic, Calibrated and Ortho products. Calibrated is referenced to a GNSS velocity model [PR review] — [Springer 2025](https://link.springer.com/article/10.1007/s12518-025-00624-8). Two PSI time-series agreed with r > 0.9 and RMSE < 1 mm where coherence was good [PR] — [DLR RS 18:1214](https://elib.dlr.de/223966/1/remotesensing-18-01214.pdf)
- Pitfall [PP]: missing winter data in EGMS causes unwrapping offsets of about λ/2 (~28 mm) in winter only — [ISPRS 2026](https://isprs-archives.copernicus.org/articles/XLIX-B3-2026/515/2026/)
- EGMS plus other SAR has been used for routine monitoring of Andalusian dams and ponds [PR] — [Ruiz-Armenteros et al., Procedia CS 239 (2024), 10.1016/j.procs.2024.06.423](https://eprints.whiterose.ac.uk/id/eprint/228141)

**C3 Aquifer breathes (OPERA DISP-S1 seasonal uplift → groundwater head / pumping season)**
- OPERA L3 DISP-S1 was released on May 22, 2025. It is the first open InSAR displacement time-series over North America (30 m, hybrid PS/DS), served via ASF DAAC with a Displacement Portal [PROJ] — [NASA Earthdata news](https://www.earthdata.nasa.gov/news/opera-project-releases-level-3-displacement-products); [catalog](https://www.earthdata.nasa.gov/data/catalog/asf-opera-l3-disp-s1-v1-1); [ATBD](https://cumulus.asf.earthdatacloud.nasa.gov/PUBLIC/DATA/OPERA/OPERA_DISP-S1_ATBD_D-108765_Rev_A_v1.0.0_Final.pdf)
- The product is line-of-sight only, with no decomposition. NASA notes that seasonal signals help separate groundwater from tectonics [PROJ] — [NASA groundwater Q&A 2026](https://www.earthdata.nasa.gov/s3fs-public/2026-05/Part%203%20Groundwater%20Q&A%20Session.pdf)
- Colusa Basin [PR]: up to ~6 cm seasonal and ~3 cm/yr long-term subsidence. Elastic skeletal storage was estimated by combining InSAR with multi-depth wells — [Hydrogeol J 2021, 10.1007/s10040-021-02386-0](https://link.springer.com/doi/10.1007/s10040-021-02386-0)
- Tulare [PR]: ~3 cm transient uplift in May–June linked to head change with Ske ≈ 5×10⁻³ — [PMC6561748](https://pmc.ncbi.nlm.nih.gov/articles/PMC6561748)
- Caveat [PR]: a linear deformation–head relation can be poor, especially while head is rising — [Hydrogeol J 2023, 10.1007/s10040-023-02705-7](https://link.springer.com/article/10.1007/s10040-023-02705-7)

**C4 Cooling-water plume → power-plant operation**
- Couture et al. 2024 [PR] estimate generation and CO₂ from **water-vapour** plumes (Landsat 8 / Sentinel-2 / PlanetScope, ML trained on hourly generation data from the US, EU and Australia) — [Remote Sens 16:1290](https://mdpi-res.com/d_attachment/remotesensing/remotesensing-16-01290/article_deploy/remotesensing-16-01290.pdf)
- Landsat-8 thermal gives the discharge ΔT along a plant's intake and outfall channels (Gujarat) [PR] — [Energy Geoscience 2022](https://doaj.org/article/66dca3f1d38044b6baa9388f1ba8d6a3)
- After Brayton Point closed (effluent had been 7–10 °C above ambient), Landsat showed 0.26 ± 0.1 °C of surface cooling [PR] — [Front Mar Sci 2021, 10.3389/fmars.2021.705204](https://www.frontiersin.org/articles/10.3389/fmars.2021.705204)

**C5 Crust as a scale (reservoir loading)**
- Lake Mead: 25 years of InSAR show an elastic inverse relation between ground motion and lake level [PR] — [RS 2021 13(3):406](https://mdpi.com/2072-4292/13/3/406). A simple elastic model needs softened moduli or visco/poroelastic terms [PP] — [AGU FM15](https://agu.confex.com/agu/fm15/webprogram/Paper60574.html); [ISTerre](https://www.isterre.fr/IMG/pdf/2006JB004344.pdf)
- GERD: models predict up to ~1 mm/yr of loading motion near the reservoir, and GRACE-FO would catch only ~15% of it [PR] — [RS 2021 13(5):874](https://api.crossref.org/works/10.3390%2FRS13050874); modelled scenarios [PR] — [Madson & Sheng RS 2020 12:1886](https://mdpi.com/2072-4292/12/11/1886). I found no published InSAR/GNSS observation at GERD.

**C6 Sand dredging from Sentinel-1 barge counts**
- A Mekong Delta deep-learning detector on Sentinel-1 classifies cranes, barges and sand boats and converts counts into mining budgets [PR] — [GIScience & RS 2024](https://doaj.org/article/7d0c7e7c86564f38aa7dcc28e4453756)
- A comparison of three Sentinel-1 dredge-detection methods (artisanal gold) found local detection best [PR/USGS] — [USGS](https://www.usgs.gov/publications/artisanal-mining-river-dredge-detection-using-sar-a-method-comparison)
- Poyang Lake: a Landsat vessel time series (1999–2021) shows the 2008 ban effect and a 2016 peak [PR] — [Taylor & Francis](https://informahealthcare.com/doi/abs/10.1080/15481603.2023.2285178)

### Inferences
- **Ranking [SPEC]:** C1 and C2 fit best on surprise, data access tonight, Chalk scaling and a visual demo. C3 is the safest science but least novel. C4 is a fun extension with a sparse Landsat cadence. C5 is the oil-tank trap: the predicted GERD signal (~mm/yr) is below the InSAR tropospheric noise over the Ethiopian highlands, so pitch it only as a "we tested and it is below noise" slide. C6 has strong prior art.
- **Reveal sentences [SPEC]:**
  - C1: "Satellites can run the Nile's water ledger: how many km³ moved from Lake Nasser into GERD and how much less (or more) evaporates because of it. Egyptian/Sudanese/Ethiopian water planners and negotiators need this to argue over measured numbers instead of claims."
  - C2: "A dam is a scale: its crest bends a few mm as the water rises. From space we can read each European dam's water level and spot dams whose bending stopped matching their water, so safety regulators know which ones to inspect first."
  - C3: "The ground 'breathes' cm per season above pumped aquifers, so OPERA InSAR acts as a pumping meter where there are no wells. Groundwater agencies (California SGMA) need it to enforce pumping limits."
  - C4: "A power plant's waste-heat plume tells you whether it ran. Grid and emissions auditors (e.g., in places that do not publish plant-level data) can use it to check what is reported."
- **Physical observation vs interpretation:** C1 measures water extent, height and surface temperature. Statements about "who is holding water back" or intent are interpretation and should be framed as storage accounting only. C2 measures LOS displacement; "unsafe dam" is interpretation, so "anomalous response vs model" is the defensible claim. C3: subsidence is observed, while "illegal pumping" is an inference that needs permit data.

### Gaps
- I did not verify the numeric accuracy of SWOT LakeSP over GERD beyond the IoU of 0.33; height RMSE on GERD is unknown.
- I found no peer-reviewed GERD-vs-Nasser evaporation comparison; that comparison is the novel contribution, which also means it has no validation target.
- I found no paper applying the classic HST (hydrostatic-season-time) dam model directly to EGMS at continental scale. That points to an opportunity, but the claim of novelty is unverified.

## Q2. Deep dive #1 — "Nile Ledger": GERD storage + evaporation shift vs Lake Nasser

### Takeaway
This is buildable tonight with public, no-approval data, and the signal is much larger than the noise (tens of km³ of storage change and ~km³-scale evaporation differences). The key trick: the **Copernicus GLO-30 DEM predates GERD impoundment, so the reservoir bathymetry is inside the DEM**. Sentinel-1 extent then gives area, the DEM hypsometry gives volume, SWOT/altimetry heights give an independent cross-check, and Landsat surface temperature + ERA5 give an evaporation rate per lake.

### Cited Findings
- **Basis**: extent → DEM contour → volume, which Tazwar et al. already used (Sentinel-1 edge-Otsu) [PP] — [EGU26-8732](https://meetingorganizer.copernicus.org/EGU26/EGU26-8732.html). SWOT alone is not precise enough, so fuse it with optical/SAR [PP] — [EGU26-20510](https://meetingorganizer.copernicus.org/EGU26/EGU26-20510.html)
- **Evaporation model**: OpenET's AquaSEBS open-water model is validated at 19 sites, including Lake Nasser [PR] — [Sci Rep 2023](https://www.nature.com/articles/s41598-023-34921-2)
- **Ground truth / validation**: Nasser evaporation ≈ 12 km³/yr [PR] — [Water 2021](https://mdpi.com/2073-4441/13/6/769). Nasser seepage of 7.7–18 km³/yr and opposite GRACE trends for GERD and Nasser [PR] — [Water 2022 14(7):1061](https://www.mdpi.com/2073-4441/14/7/1061). A GERD design figure of 74 km³ at ~1874 km² [PR] — [DOAJ](https://doaj.org/article/caf6b932de314298b0fc5f14caea5d94)
- **SWOT access checked tonight**: the PO.DAAC Hydrocron API returned SWOT reach WSE time-series CSV **without authentication** (HTTP 200; tested `https://soto.podaac.earthdatacloud.nasa.gov/hydrocron/v1/timeseries?feature=Reach&feature_id=...&output=csv&fields=reach_id,time_str,wse`). It supports LakeSP via Version D, and Version 2.0 measurement data returns HTTP 410 as of Dec 1 2026 [PROJ] — [Hydrocron docs](https://podaac.github.io/hydrocron/)
- **Sentinel-1 RTC / Landsat C2 L2 (ST band)** via the Planetary Computer STAC: the endpoint returned HTTP 200 tonight (`/api/stac/v1/collections/landsat-c2-l2`) [PROJ] — [Planetary Computer](https://planetarycomputer.microsoft.com/)

### Inferences
- **Pipeline [SPEC]:**
  1. Sentinel-1 GRD/RTC (PC STAC, 10 m, 2020–now, ~12-day) → water mask per scene for GERD and Nasser.
  2. GLO-30 DEM (PC/AWS open, acquired 2011–2015, before the 2020 GERD fill) → area–elevation–volume curve for GERD. Nasser is old, so the DEM covers only its exposed shores; use published hypsometry or the area-change × height-change method.
  3. Cross-check heights with SWOT Hydrocron (LakeSP) and with Hydroweb/DAHITI virtual stations (free account).
  4. Landsat 8/9 ST (100 m TIRS resampled to 30 m), ERA5 wind/humidity (CDS account, instant) → AquaSEBS-like evaporation rate (mm/day) × area → km³/yr per lake.
  5. Output: a Blue-Nile "ledger" chart with storage per lake and evaporation per lake per month, plus an "evaporation per km³ stored" ratio.
- **Smallest falsifying experiment [SPEC]:** reproduce GERD's 2020–2024 fill steps with DEM-volume vs SWOT/altimetry-height volume. If the two disagree by more than ~10% of annual fill (~several km³), the ledger is not credible. Then check the Nasser evaporation estimate against ~12 km³/yr; if it is off by more than 30%, drop the evaporation claim.
- **Signal vs uncertainty [SPEC]:** annual GERD fill steps are several km³ to >10 km³, and Nasser evaporation is ~12 km³/yr, while DEM vertical error is a few m over a ~1800 km² lake. The bottom-of-reservoir error matters little for *changes* in volume. So signal > noise for storage change. For the *evaporation difference* the margin is thinner (evaporation models ±20–30%); state it as a range.
- **Opportunity:** prior work does GERD volume or Nasser evaporation separately. Our contribution is the joint, continuously updated two-reservoir ledger, framed as basin water accounting and an "evaporation cost of storage location" metric.
- **Chalk role:** fan-out Python sandboxes / scaling group process every S1 scene (hundreds) and every Landsat ST scene for both lakes, plus the DEM hypsometry; a feature pipeline maintains the per-date ledger; an endpoint serves the "ledger as of date X" query to the demo map.
- **Demo:** a time slider showing water masks growing at GERD while Nasser shrinks/grows, a stacked km³ chart, and an evaporation heat map (Landsat ST).
- **Fallback:** if evaporation is shaky, ship storage-only (S1 + DEM + SWOT) and show SWOT-vs-DEM agreement as the "proof".
- Keep the demo strictly to observed storage and physics; avoid claims about political intent.

### Gaps
- Hydroweb/DAHITI GERD station IDs were not looked up. GERD reach/lake IDs in SWOT PLD were not looked up (need the PLD lake_id for the Hydrocron LakeSP query).
- No public GERD in-situ gauge was found, so validation is internal (sensor-vs-sensor) plus published fill estimates.
- The exact GLO-30 acquisition date over the GERD site is unverified; it should predate July 2020 (TanDEM-X 2011–2015 per general knowledge [SPEC]).

## Q3. Deep dive #2 — "Dam Heartbeat": reservoir level and health from EGMS dam-crest InSAR

### Takeaway
Dams move mm-to-cm seasonally under water load and temperature, which peer-reviewed single-dam studies confirm (Sanalona ~13 mm). EGMS provides free, pre-computed PS time series for all of Europe. Fitting a hydrostatic + thermal + trend model to every dam in Europe is an embarrassingly parallel Chalk job, and the residuals flag dams whose behaviour changed. The surprise: "we weighed the reservoir with the dam".

### Cited Findings
- Reservoir level drives radial crest displacement (Sanalona; Turkish dam) [PR] — [Risk Rene 2023](https://repositorioinstitucional.ceu.es/bitstream/10637/14581/1/Risk_Rene_et_al_Remote_Sensing_2023.pdf); [Nat Hazards 2025](https://link.springer.com/article/10.1007/s11069-025-07447-1)
- Water-level and temperature terms (with interaction) improve PS-based dam models, and noisy PS need filtering [PR] — [RS 2025 17(6):1026](https://mdpi.com/2072-4292/17/6/1026); TerraSAR-X + S1 study [PR] — [DLR RS 17:2629](https://elib.dlr.de/219051/1/remotesensing-17-02629.pdf)
- EGMS products and GNSS-calibration [PR] — [Springer 2025](https://link.springer.com/article/10.1007/s12518-025-00624-8). PSI consistency < 1 mm RMSE where coherent [PR] — [DLR RS 18:1214](https://elib.dlr.de/223966/1/remotesensing-18-01214.pdf)
- Confounders: consolidation can dominate (embankment dams) [PR] — [RS 16:365](https://mdpi-res.com/d_attachment/remotesensing/remotesensing-16-00365/article_deploy/remotesensing-16-00365.pdf). Winter-gap unwrapping jumps of ~λ/2 [PP] — [ISPRS 2026](https://isprs-archives.copernicus.org/articles/XLIX-B3-2026/515/2026/)
- Andalusian dams have been monitored operationally with EGMS [PR] — [Procedia CS 2024](https://eprints.whiterose.ac.uk/id/eprint/228141)

### Inferences
- **Model [SPEC; HST is the standard dam-engineering statistical model]:** d(t) = a·h(t)^k (hydrostatic) + b·T_air(t − lag) (thermal; or sin/cos seasonal) + c·t + residual. Inputs:
  - Observable: EGMS L2a/L2b PS on the dam crest (LOS, ~6–12-day, 2018–2023 windows).
  - Level h(t): Sentinel-2 / S1 water area → level via the DEM, or Spanish SAIH/MITECO reservoir levels as ground truth (public).
  - Temperature: ERA5.
  - Outputs: (a) inverted reservoir level from crest motion; (b) a ranked anomaly score per dam.
- **Recommended demo region [SPEC]:** Spain or Portugal (EGMS coverage is good, there are many concrete arch/gravity dams, there are public daily reservoir levels, and the 2022–2023 drought produced large level swings, which gives strong signal).
- **Falsifying experiment [SPEC]:** for ~10 Spanish concrete dams, regress EGMS crest LOS on the observed level. If the hydrostatic term is not significant (or R² < 0.5 after removing the thermal term) on most dams, the "dam as scale" claim fails, and we fall back to thermal-only "heartbeat" plus trend anomalies. Expected signal: 5–15 mm seasonal vs per-epoch PS noise of a few mm. Averaging multiple crest PS improves SNR, so expected uncertainty < signal for concrete dams. Embankment dams are less reliable.
- **Data access [SPEC from general knowledge, verify]:** EGMS via [egms.land.copernicus.eu](https://egms.land.copernicus.eu/) needs a free EU Login (instant, not an application). Downloads are per 100 km tile as CSV/zip, so pick tiles over target dams only. Dam locations: GRanD / Global Dam Watch (open). License: Copernicus free/open.
- **Chalk role:** a scaling group fits per-dam models across every European dam with EGMS points (thousands of PS series, with bootstrap uncertainty); a feature pipeline joins EGMS × ERA5 × S2 water area; a served endpoint returns "dam health score + inferred level".
- **Demo:** a Europe map of dams coloured by anomaly score; click a dam to see crest displacement overlaid on reservoir level and temperature, and the model fit with residual.
- **Opportunity:** single-dam studies exist. Our contribution is continental, automated, and uses satellite-only level (no in-situ) for the hydrostatic term.
- **Fallback:** a single region (Andalusia) with in-situ levels.
- **Interpretation guardrail:** an "anomaly" means the dam deviates from its own model and is a candidate for inspection, not proof that it is unsafe.

### Gaps
- EGMS account and download mechanics were not verified tonight (no fetch done), and the current EGMS release window (e.g., 2019–2023 vs a later update) is unconfirmed.
- PS density on dam crests varies; the fraction of dams with ≥3 crest PS is unknown.
- I did not verify Spanish reservoir-level API endpoints (embalses.net / MITECO boletín hidrológico).

## Q4. Remaining candidates: falsification, data, Chalk (compact)

### Takeaway
C3 is the most robust backup (data are public and the validation wells are public). C4 is a quick, visual side-demo. C5 should only appear as an honest negative result. C6 is credible but already done.

### Cited Findings
- C3 data: OPERA DISP-S1 (30 m, North America, 2016/17–present, LOS) via ASF/Earthdata login (free, instant) — [catalog](https://www.earthdata.nasa.gov/data/catalog/asf-opera-l3-disp-s1-v1-1). Elastic-storage method and magnitude (cm/season) — [Hydrogeol J 2021](https://link.springer.com/doi/10.1007/s10040-021-02386-0); [PMC6561748](https://pmc.ncbi.nlm.nih.gov/articles/PMC6561748)
- C4 data: Landsat C2 L2 ST on Planetary Computer (reachable, HTTP 200 tonight). Prior art on vapour-plume generation estimation — [Couture 2024](https://mdpi-res.com/d_attachment/remotesensing/remotesensing-16-01290/article_deploy/remotesensing-16-01290.pdf)
- C5: predicted GERD loading ~1 mm/yr — [RS 2021 13(5):874](https://api.crossref.org/works/10.3390%2FRS13050874)
- C6: Sentinel-1 barge detection, Mekong — [GIScience & RS 2024](https://doaj.org/article/7d0c7e7c86564f38aa7dcc28e4453756)

### Inferences
- **C3 falsifier [SPEC]:** in Tulare/Kern, compare DISP-S1 seasonal amplitude/phase with public CA DWR well hydrographs (SGMA portal). The claim holds if uplift timing matches head recovery within about a month; ~3–6 cm seasonal signal vs ~mm–cm DISP noise. Chalk: per-pixel harmonic + trend decomposition over a full frame stack (GPU/vectorised), producing a "pumping-onset date" map.
- **C4 falsifier [SPEC]:** for 5–10 US once-through-cooled plants, plume area × ΔT from Landsat ST vs EIA-923 monthly generation (or EPA CAMPD hourly). A binary on/off accuracy above 85% would count as a success. MW estimation is likely below noise because of tides, wind and only ~8-day cadence (L8+L9).
- **C5 [SPEC]:** ~1 mm/yr vs tropospheric InSAR noise of cm in the tropical highlands means the signal is far below noise. Present it only as the "we calculated before we built" slide, which mirrors the oil-tank lesson.
- **C6 [SPEC]:** Sentinel-1 GRD barge counts in the Mekong or a less-studied river (Ayeyarwady, Ganges, or Nile in Sudan). Novelty is limited to geography.

### Gaps
- I did not check CAMPD/EIA-923 API usage, CA DWR well API endpoints, or EGMS download limits tonight.
- ECOSTRESS (diurnal, 70 m) could rescue C4's cadence problem; I did not research it.
