# Lane C1: Hidden signals in satellite data (sensor artifacts and physics) for a 15-hour Chalk demo

Labels: [PR] peer-reviewed, [PP] preprint, [PJ] project/blog/OSINT, [SPEC] our speculation. "From memory" = not re-verified this session.

## Q1. Which 4-6 candidates are credible and buildable in ~15 h, and how do they rank?

### Takeaway
Best two: (A) **Sentinel-2 push-broom "rainbow" artifact gives moving trucks/planes and their speed**, used as a freight or economic activity index validated against road counters or ADS-B. (B) **Sentinel-1 radio-frequency-interference streaks show when C-band military/coastal radars are switched on**, as a radar-activity timeline. Both turn a known artifact into a measurement, have open code to start from, use free anonymous data, and need real Chalk compute (many scenes/tiles). Runners-up: Kelvin-wake ship speed giving ocean current (C), OPERA InSAR displacement for subsidence/settlement (D), Sentinel-1 coherence for construction or damage (E), and VIIRS boat lights vs AIS for "dark" fleets (F).

### Cited Findings
- Sentinel-2 MSI bands are recorded with time offsets of up to 2.6 s, so moving aircraft and ships appear at different positions per band. Velocity, altitude and jet-stream speed can be derived and were checked against ADS-B/AIS. [PR] Heiselberg 2019, Sensors 19(13):2873, doi:10.3390/s19132873 — [PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6651096/)
- Truck detection from the same offset: an RF classifier reached 84% overall accuracy (2,500 labelled targets) and box F1 0.74 (from 0.36 in Kenya to 0.88 in Poland). It correlated with 26 German count stations on 390 dates at r = 0.82. The authors say it gives *relative* abundance only, not absolute counts. [PR] Fisser et al. 2022, *Remote Sensing* 14(7):1595, doi:10.3390/rs14071595 (note: Remote Sensing, not RSE). Code: [github.com/hfisser/S2TD](https://github.com/hfisser/S2TD) — [DOAJ](https://doaj.org/article/6f00db68e1d44a4385cc43ffd27df7e4)
- Bellingcat Radar Interference Tracker: an Earth Engine app over Sentinel-1, MIT license. It plots per-point RFI history and has a list of known sites (e.g., a Patriot PAC-2 near Dammam that appears to switch on in mid-2021). Stated limits: C-band only, emitter must be on and in view, the streak spans the whole ~250 km swath so location is approximate, and the source is pinned down by hand. [PJ] — [GitHub](https://github.com/bellingcat/sar-interference-tracker)
- Sentinel-1's 5.405 GHz centre frequency falls in the band of the AN/MPQ-53/65 Patriot radar. Harel Dan used the X-shaped artifacts (2018) to locate Patriot batteries. [PJ] — [FAS blog](https://fas.org/blogs/security/2018/11/an-x-reveals-a-diamond-locating-israeli-patriot-batteries-using-radar-interference); [Medium, H. Dan](https://medium.com/@HarelDan/x-marks-the-spot-579cdb1f534b)
- First continental RFI map over Europe from Sentinel-1 noise measurements taken at the start of each burst. [PR] Monti-Guarnieri, Giudici, Recchia 2017, *Remote Sensing* 9:1183 — [PDF](https://re.public.polimi.it/retrieve/e0c31c0b-fb80-4599-e053-1705fe0aef77/remotesensing-09-01183.pdf)
- OSINT analysts used Sentinel-1 interference to find Swedish Navy LCR-2020 coastal radars (5.4–5.9 GHz). [PJ/news] — [Janes](https://www.janes.com/defence-intelligence-insights/defence-news/interference-on-sar-imagery-offers-tool-for-osint-analysis)

### Inferences
- Ranking for "wow × feasibility × Chalk substance": A > B > C > D > E > F. A has the cleanest validation story against independent public sensors. B has the strongest "you can see THAT?" effect but the weakest ground truth, and judges may raise ethics/dual-use concerns. [SPEC]
- A and B both run "the same detector across thousands of scenes": a natural Chalk scaling-group / feature-pipeline workload (per-tile Python or GPU function, then aggregation). [SPEC]

### Gaps
- No Chalk-specific constraints (egress, GPU type, run time limits) were researched. Confirm that Chalk sandboxes can reach AWS/Azure STAC endpoints.

## Q2. Deep dive A: Sentinel-2 inter-band timing offset, moving trucks (and planes) as an economic signal

### Takeaway
**Reveal:** "Count every moving heavy truck on a corridor (e.g., I-5 / I-80 into the Port of Oakland, or Germany's A-roads) from a 10 m satellite that was never meant to see vehicles, and estimate their speed from the band offset." User: logistics or macro analysts and DOTs. Decision: freight-activity nowcast or congestion where no counters exist. Ready-made method, open code and public counter validation make this the safest high-wow build.

### Cited Findings
- **Physics (observation):** a push-broom detector samples B02, B03 and B04 (and B08) at slightly different times, so a moving bright object shows up as offset blue/green/red copies ("rainbow"/"plainbow"). Static targets are co-registered for ground height; high objects such as aircraft are not fully corrected. [PJ] — [CESBIO blog](https://www.cesbio.cnrs.fr/multitemp/?p=21837); [Google Earth "Planespotting"](https://medium.com/google-earth/planespotting-465ee081c168)
- **Inference (interpretation):** spectral signature plus offset gives a truck detection, and the offset distance divided by the inter-band Δt gives speed. For aircraft, velocity, heading and altitude are coupled: three unknowns, so a single image is under-determined without extra assumptions. Heiselberg used the contrail direction to get the heading. [PJ] — [CESBIO](https://www.cesbio.cnrs.fr/multitemp/?p=21837); [PR] Heiselberg & Heiselberg 2021, *Remote Sensing* 13(15):3016, aircraft above clouds, 80% detection over the English Channel — [PDF](https://backend.orbit.dtu.dk/ws/portalfiles/portal/256106617/remotesensing_13_03016.pdf)
- **Reported accuracy:** see Fisser above (r = 0.82 vs stations, F1 0.74, relative abundance only). The method is less accurate and less temporally detailed than counters but covers far more space. ESA's COVID dashboard indicator from it: EU truck traffic −11% (motorways −15%, other roads −7%). [PJ] — [ESA](https://www.esa.int/Applications/Observing_the_Earth/Monitoring_trucks_and_trade_from_space); Euro Data Cube collection [yaml](https://github.com/eurodatacube/public-collections/blob/main/collections/truck-detection.yaml)
- **Replication failure modes (important):** ONS Data Science Campus ran it on the UK M1 and Nairobi (Mombasa road). Temporal cross-validation F1 was only about 0.25–0.55. Correlation with Kenyan weighbridge counts was weak and mostly not significant. Predicted counts correlated with cloud fraction (Spearman 0.66 on the M1). A 100 m cloud buffer cut the cloud–truck correlation from 0.63 to about 0.005. Cloud edges create false positives. They concluded it is "not robust enough" to replace sensors, though it did capture the COVID drops and recoveries. [PJ] — [ONS DSC](https://datasciencecampus.ons.gov.uk/detecting-trucks-in-east-africa)
- Method inputs used there: B2/B3/B4, OSM road mask, cloud probability > 0.25 with a 100 m buffer, red:green ratios, per-pixel temporal z-scores, random forest. [PJ] — [ONS DSC](https://datasciencecampus.ons.gov.uk/detecting-trucks-in-east-africa)

### Inferences
- **Data tonight (immediate, anonymous):** Sentinel-2 L2A COGs via Element84 Earth Search STAC (`https://earth-search.aws.element84.com/v1`, collection `sentinel-2-l2a`) or Microsoft Planetary Computer (free SAS token, anonymous). Copernicus license is free and open. 10 m, ~5-day revisit, 2015/2017 onward. Only road-buffer windows are read, never whole tiles or archives. (Access details from memory; verify endpoints.) [SPEC]
- **Ground truth:**
  - Germany: BASt hourly automatic counts, public, used by Fisser.
  - California: Caltrans PeMS (free account; truck share limited) or Caltrans WIM.
  - Aircraft: ADS-B tracks from OpenSky (historical access needs an application) or ADS-B Exchange free sample days. Not verified this session.
  - Sentinel-2 overpass time (~10:30 local) is in the metadata, so counter or ADS-B data can be matched to the minute. [SPEC]
- **Our contribution:**
  - (i) Add per-truck **speed vectors** from the offset. Not reported as a Fisser output, so it is new [SPEC], and it separates congestion (slow) from free flow.
  - (ii) Run a US corridor (ports, border crossings) as a freight nowcast.
  - (iii) Make the confounders explicit (cloud-edge false positives, which ONS measured). Report **detections per clear road-km** with a cloud-fraction regression residual check.
  - (iv) A plane variant: detect aircraft over SF Bay, solve altitude/speed with the ADS-B heading as the third constraint, and compare with the true altitude.
- **Smallest falsifying experiment (≈3 h):** one German autobahn segment with BASt stations, ~40 clear dates. If Spearman(detections, station HGV count at overpass hour) < 0.4, or detections track cloud fraction more than counts, the signal is noise there. Uncertainty: Poisson counting error (√N) per scene; with ~10–50 trucks per 20 km scene, ±15–30% per date [SPEC]. Weekday/weekend and Sunday-truck-ban contrasts in Germany are a free sanity check. HGV Sunday ban (Sonntagsfahrverbot), from memory: Sundays should collapse. [SPEC]
- **Speed sanity:** at ~100 km/h (~28 m/s) and ~1 s offset, the copies are tens of metres apart, i.e., several 10 m pixels. Detectable for trucks (~16–18 m long); cars are mostly sub-pixel and get lost, which is why the literature targets trucks. [SPEC, by arithmetic; exact per-band Δt values must be taken from the paper or the S2 MSI docs]
- **Demo:** a map slider over dates showing rainbow trucks in RGB zoom crops, a speed arrow per truck, and a chart of the S2 index vs counter data. "Sunday ban" and the COVID-dip shown as proof points.
- **Chalk role:** a scaling group fans out (corridor × date) windows into a feature pipeline (cloud mask → road mask → z-scores → RF/CNN inference → speed fit), plus a GPU function for a small CNN if we train one on S2TD labels. Aggregation runs as a pipeline job.
- **Fallback:** use the existing S2TD script over the German validation segment only. Or do aircraft only, where rainbows are unmistakable over water and ADS-B gives ground truth.

### Gaps
- Exact per-band acquisition offsets (B02→B03→B04, B08) were not retrieved: the MDPI full text returned 403 and the PDF was too large. Get them from the Fisser or Heiselberg PDFs.
- S2TD license and current runnability are unverified.
- BASt and PeMS download mechanics were not verified this session.

## Q3. Deep dive B: Sentinel-1 RFI artifacts as a radar-activity monitor

### Takeaway
**Reveal:** "Sentinel-1's own C-band receiver hears ground radars: bright streaks across its images reveal when and roughly where air-defence or coastal-surveillance radars are switched on, giving a dated activity timeline." User: arms-control/OSINT researchers, spectrum regulators (RFI hurts weather and SAR missions). Decision: flag activation or relocation events and interference hotspots. The highest wow, but the hardest to validate quantitatively and with dual-use sensitivity. Frame it as **spectrum-interference monitoring**, validated on publicly documented sites.

### Cited Findings
- **Observation:** an emitter in band adds energy seen as a bright stripe perpendicular to the track across the whole burst or swath (~250 × 5 km). This is a localisation limit; Patriot sites give an "X"/diamond pattern. [PJ] — [Bellingcat repo](https://github.com/bellingcat/sar-interference-tracker); [FAS](https://fas.org/blogs/security/2018/11/an-x-reveals-a-diamond-locating-israeli-patriot-batteries-using-radar-interference)
- **Confounders:**
  - Other C-band users produce similar streaks: naval/coastal radars and weather radars.
  - Other spaceborne SARs also show up; one non-ESA space emitter affected IW1/IW2 VH and was missed by pre-screening.
  - [PJ/ESA] — [Janes](https://janes.com/defence-news/interference-on-sar-imagery-offers-tool-for-osint-analysis); [ESA LPS22 Franceschi slides](https://earth.esa.int/living-planet-symposium-2022-presentations/23.05.Monday/Bangkok/1330-1510/03_Franceschi.pdf)
- ESA's IPF now detects and mitigates RFI and annotates it in Level-1 products. Annotation fields allow per-burst RFI flags without image analysis. [ESA tech note] — [Sentinel-1 RFI Tech Note DI-MPC-OTH-0540](https://sentinel.esa.int/documents/247904/0/DI-MPC-OTH-0540-1-1-RFI-Tech-Note/1e327218-18f3-c1f9-cbab-5d3af11ac793)
- Automated detection literature:
  - CNN on quick-looks: Artiemjew et al. 2021, *Remote Sensing* 13:7 — [PDF](https://mdpi-res.com/d_attachment/remotesensing/remotesensing-13-00007/article_deploy/remotesensing-13-00007.pdf)
  - Global-screening framework from quick-look to raw-echo tracing: Shen et al. 2024, *Remote Sensing* 16(22):4195 — [MDPI](https://mdpi.com/2072-4292/16/22/4195)
  - Unsupervised autoencoder localisation (DTU, IEEE TGRS 2023), with data — [DTU orbit](https://orbit.dtu.dk/en/publications/finding-ground-based-radars-in-sar-images-localizing-radio-freque/); [IEEE DataPort](https://ieee-dataport.org/node/10519)
  - [PR]
- Global C-band RFI monitoring system based on Sentinel-1. [PR conf, IGARSS 2021] — [IEEE](https://ieeexplore.ieee.org/document/9554119/metrics)
- Earth Engine Sentinel-1 access for non-commercial projects registered before 15 Apr 2025 requires verifying eligibility. [PJ] — via search summary of [GEE docs](https://developers.google.com/earth-engine/sentinel1)

### Inferences
- **Data tonight:** Sentinel-1 GRD on Planetary Computer (`sentinel-1-grd`, anonymous) or AWS. ASF needs a free Earthdata login, issued immediately. Quick-look PNGs and annotation XMLs are tiny, which suits scanning thousands of scenes. Earth Engine is the fastest prototype but makes Chalk less central. (Endpoints from memory.) [SPEC]
- **Our contribution:**
  - (i) Run the detection off-GEE as a Chalk pipeline over all passes for a region (e.g., Baltic, Gulf, Taiwan Strait, or US test ranges like White Sands).
  - (ii) **Triangulate** the emitter from many streak geometries across ascending and descending tracks. Each streak constrains the emitter to a range line, and intersections narrow the location. This automates the step Bellingcat calls manual. [SPEC]
  - (iii) Produce a dated on/off timeline per emitter with a change-point detector.
- **Smallest falsifying experiment (≈3 h):** take the Dammam Patriot example from the Bellingcat repo. Compute per-scene RFI energy for the containing range line over 2020–2022. Check (a) streak frequency rises around mid-2021 as Bellingcat suggests, and (b) triangulated intersections land within a few km of the known site. If intersections scatter by more than tens of km, localisation fails and we fall back to swath-level detection.
- **Uncertainty vs signal:** the ON/OFF signal is strong (streaks are orders of magnitude above clutter) [SPEC, consistent with visible streaks]. The main errors are misattribution among C-band sources and the swath-wide ambiguity.
- **Demo:** a world or regional heatmap of interference, then a click into a site with a timeline and before/after quick-looks, and the triangulation animation converging on a dot.
- **Chalk role:** a scaling group over thousands of GRD quick-looks and annotations, plus a GPU function for a CNN streak detector (DTU/IEEE DataPort labels, or self-labels from the RFI annotation flags) and a geometry solver.
- **Fallback:** use the IPF RFI annotation flags only (no imagery) to map interference frequency by burst. Still novel as an "RFI census."
- **Ethics framing:** stick to publicly reported sites and the regulator/spectrum-pollution angle. [SPEC]

### Gaps
- Exact annotation field names for RFI in the S1 IPF products were not opened (tech note not fetched).
- No public, georeferenced emitter ground-truth set was found beyond the Bellingcat examples and the DTU dataset.
- The L-band analogue (SMAP/SMOS RFI as jammer and 5G detection) was not researched in depth. Alam et al. 2022 (JSTARS) did CNN RFI classification for SMAP footprints — [DOAJ](https://doaj.org/article/317fe676b3604d45b5636065546558b2).

## Q4. Other candidates (C–F): reveal, basis, data, test, demo

### Takeaway
C (Kelvin wakes → ocean currents) is the most elegant physics but has fewer events. D (OPERA InSAR) is the easiest to access, but it is a product, not a discovery. E (coherence damage/construction) is credible and impactful but well trodden. F (night boat lights vs AIS) is impactful but largely done by Global Fishing Watch and EOG.

### Cited Findings
- **C. Kelvin-wake ship speed → surface current.**
  - Reveal: "The wave pattern behind a ship tells its speed through *water*; subtracting AIS speed over *ground* measures the ocean current."
  - Basis: in deep water the wake wavelength is set by speed through water. A generalized Radon transform on the wake spectrum recovers speed and course. Gibraltar case: 2 months of S2, 81 visible wakes in 25 images; accurate when the ship course was steady. [PR] Haakman et al. 2024, RSE, doi:10.1016/j.rse.2024.114400 — [TU Delft record](https://repository.tudelft.nl/record/uuid:78621047-5aa1-40a5-8acd-853e6c8b5800)
  - Limits: slow ships (<~5 kn) give cusp waves too short for 10 m pixels (patent) — [USPTO](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/8437509)
- **D. InSAR displacement.**
  - OPERA DISP-S1 is NASA's open InSAR time-series displacement product over North America (US, Canada, Mexico–Panama). Released 22 May 2025, Sentinel-1 IW from mid-2016, 30 m, HDF5, ASF DAAC plus the ASF Displacement Portal, and AWS Open Data under CC BY 4.0. Static layers were added in July 2026. [Official] — [NASA Earthdata](https://www.earthdata.nasa.gov/news/opera-project-releases-level-3-displacement-products); [AWS registry](https://registry.opendata.aws/nasa-operal3disp-s1v1/)
  - EGMS checked against levelling at <1 mm mean absolute difference in a Silesian mining study. [PR] — [Remote Sensing 18:1548](https://mdpi-res.com/d_attachment/remotesensing/remotesensing-18-01548/article_deploy/remotesensing-18-01548.pdf)
- **E. Coherence change detection.**
  - Scher & Van Den Hoek: 321 S1 scenes, >3,200 coherence images, weekly Gaza damage. A "reverse" run on pre-war data tests false positives. [PP] arXiv:2506.14730 — [arXiv](https://arxiv.org/abs/2506.14730)
  - Open amplitude-based alternative PWTT in GEE. [PP] — [arXiv 2405.06323](https://arxiv.org/html/2405.06323v1)
- **F. VIIRS Boat Detection.**
  - Nightly DNB spike detector, global, CSV/KMZ plus monthly 15″ GeoTIFFs. Free registration; nightly data older than 45 days is free. South Atlantic Anomaly particle hits cause false detections. [PR/official] — [EOG VBD](https://eogdata.mines.edu/products/vbd); [Payne Institute](https://payneinstitute.mines.edu/eog/viirs-boat-detection-vbd); global VBD dataset paper [ESSD 17:579 (2025)](https://essd.copernicus.org/articles/17/579/2025/)

### Inferences
- **C:**
  - Data: S2 L2A over a high-traffic strait such as SF Bay entrance/Golden Gate or Gibraltar. US AIS from NOAA/BOEM MarineCadastre (free, from memory).
  - Falsify: predicted current vs NOAA tidal current predictions at the Golden Gate (from memory: NOAA CO-OPS currents). If wake-derived currents do not track the flood/ebb sign, it fails.
  - Chalk: FFT/Radon over many wake chips.
  - Risk: too few clean wakes in 15 h.
  - [SPEC]
- **D:**
  - Reveal candidates: "groundwater over-pumping sinks the Central Valley / Bay Area landfill"; "the new data center or warehouse is sinking." San Francisco Millennium Tower settlement is a famous known-answer validation (published settlement numbers not verified here).
  - Chalk: per-pixel time-series decomposition (trend + seasonal + steps) over many frames, and anomaly detection for sudden-onset deformation (tunnelling, mining) [SPEC].
  - Burden: frame HDF5 files are large; subset via AWS.
- **E:**
  - Data: coherence via ASF HyP3 on-demand InSAR (free Earthdata account; job latency hours, from memory) or computed from SLCs, which is heavy.
  - New angle: apply it to **construction detection of AI data centers / warehouses** with permits as truth [SPEC].
  - Risk: SLC processing time inside 15 h.
- **F:**
  - Contribution: VBD lights with no matching AIS = "dark" fishing; Global Fishing Watch has already published this (not re-verified).
  - Low novelty unless a new region or event.
- **Not recommended for 15 h:** GRACE (too coarse and too slow to demo); whales/penguins (needs VHR commercial imagery, from memory); smokestack plume length → output (no clean ground truth found); sun glint oil (event-dependent). [SPEC]

### Gaps
- MarineCadastre AIS, NOAA currents, HyP3 and OpenSky access mechanics were not verified this session.
- No source was checked for Global Fishing Watch dark-vessel prior work.

## Q5. Recommendation summary and build plan

### Takeaway
Build **A (S2 rainbow trucks + speed)** as the core: highest odds of a validated, quantitative result by 13:00. Add a **B-lite tab (S1 RFI timeline for one known site)** as the jaw-drop second act if time allows. Both share STAC tooling and Chalk fan-out pattern.

### Cited Findings
- A has open code (S2TD) and public validation (r = 0.82 in Germany), plus a documented failure mode (clouds) to show rigor. — [Fisser 2022](https://doaj.org/article/6f00db68e1d44a4385cc43ffd27df7e4); [ONS DSC](https://datasciencecampus.ons.gov.uk/detecting-trucks-in-east-africa)
- B has an MIT-licensed reference implementation and known example sites. — [Bellingcat RIT](https://github.com/bellingcat/sar-interference-tracker)

### Inferences
- Hour plan [SPEC]:

  | Hours | Work |
  |---|---|
  | 0–2 | STAC access and road-window extraction on Chalk |
  | 2–5 | Port S2TD and run the German falsification test |
  | 5–8 | Speed estimation and US corridor run on a scaling group |
  | 8–11 | B-lite on the Dammam site |
  | 11–14 | Demo UI (map + timeline + validation scatter) |
  | 14–15 | Buffer |

- The pitch line "data/context improves result" is answered by fusing the road mask (OSM), cloud masks, counter data and ADS-B/AIS; each lifts precision measurably. [SPEC]

### Gaps
- Whether judges accept military-radar content was not assessed; the regulator framing is suggested as mitigation.
