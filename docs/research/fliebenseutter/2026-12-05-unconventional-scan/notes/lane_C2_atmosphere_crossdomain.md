# Lane C2: Unconventional satellite inference from atmospheric, emission and cross-domain signals

Scope: the MomenTUM SF hackathon (Chalk challenge), with about 15 build hours (Dec 5 evening to Dec 6 13:00 PT). Status labels: [PR] = peer-reviewed, [PP] = preprint, [PROJ] = project or operational product, [JOURN] = journalism, [SPEC] = our speculation.
These notes keep two things apart. *Physical observation* means columns, enhancements and plume masks. *Interpretation* means operations, motives or compliance.

---

## Q1. Which 4–6 candidates are credible, and what is each one's reveal?

### Takeaway
Two candidates are strongest. **(A) "Exhaust of AI"**: TROPOMI NO2 plumes over data centers that run on-site gas turbines (xAI Colossus, Memphis), calibrated on EPA CEMS power plants. **(B) "Leak forensics"**: Sentinel-2 SWIR methane detection, quantified with the integrated mass enhancement (IME) method and benchmarked against UNEP IMEO MARS, EMIT and Carbon Mapper plumes.
Both use public data with immediate access, and both have a hard ground-truth set. Both give Chalk substantive work: a per-scene or per-day retrieval fan-out, plus a GPU segmentation model. Candidates C–E are fallbacks or add-ons.

### Cited Findings
**Candidate A: data-center gas turbines seen in TROPOMI NO2.** Reveal: "Satellites can estimate how much fossil power an off-grid AI cluster burns, and roughly how many MW it runs on, without any disclosure."
- The turbines powering xAI's Memphis supercomputer could emit an estimated 1,200–2,000 tons of NOx a year, based on manufacturer data. — [Space.com](https://www.space.com/astronomy/earth/air-quality-analysis-reveals-minimal-changes-after-xai-data-center-opens-in-pollution-burdened-memphis-neighborhood)
- Researchers at the University of Tennessee, Knoxville did a satellite analysis for TIME using public NASA and ESA data. They found peak NO2 near the Colossus site rose about 79% [JOURN; not peer-reviewed; baseline window not confirmed]. — [TIME](https://time.com/7308925/elon-musk-memphis-ai-data-center/)
- A University of Memphis study of satellite fine particulates found no significant change before vs. after Sep 1, 2024. That covers a different pollutant, so it does not contradict the NO2 finding. — [Space.com](https://www.space.com/astronomy/earth/air-quality-analysis-reveals-minimal-changes-after-xai-data-center-opens-in-pollution-burdened-memphis-neighborhood)
- On Jan 15, 2026, EPA said generators like xAI's turbines are not exempt from permitting. — [Space.com](https://www.space.com/astronomy/earth/air-quality-analysis-reveals-minimal-changes-after-xai-data-center-opens-in-pollution-burdened-memphis-neighborhood)
- TROPOMI detectability [PP, EGUsphere 2025-6008, Huang & Wang, MIT]: the study covers about 6,000 top-emitting plants and uses hourly CEMS data for 500 US plants. An NOx rate of about 400 kg/h gives a 50% single-overpass detection probability. Detection ranges from below 20% to above 60%, depending on albedo, viewing zenith angle, fuel type and wind. — [EGUsphere preprint](https://egusphere.copernicus.org/preprints/2026/egusphere-2025-6008/egusphere-2025-6008.pdf)
- [PR, ACP 2026] One study tested whether TROPOMI can quantify seasonal and day-to-day NOx variability at 18 power plants in Europe and the US. Its stated limits are winter coverage, sub-detection-limit emissions, overlapping plumes and NOx-chemistry corrections for non-isolated sources. — [ACP 26, 4405](https://acp.copernicus.org/articles/26/4405/2026/acp-26-4405-2026.xml)
- Ground truth: the EPA CAM API offers hourly, daily and annual emissions data, including NOx, and needs a free API key. Bulk files are at campd.epa.gov/data/bulk-data-files, and the PUDL project mirrors the hourly CEMS data on Zenodo. — [EPA power sector data](https://epa.gov/power-sector/power-sector-data); [PUDL CEMS Zenodo](https://zenodo.org/records/13149102)

**Candidate B: methane super-emitters in Sentinel-2/Landsat SWIR.** Reveal: "We find the facility that is leaking, estimate kg/h, and show how often it happens, using free 20 m imagery that nobody is forced to report against."
- [PR] Varon et al. 2021, AMT 14, 2771–2785: Sentinel-2 bands 11 and 12 at 20 m, with band 12 (around 2300 nm) much more methane-sensitive. The multi-band multi-pass method quantifies sources down to about 3 t/h, with 30–90% (1σ) precision over quasi-homogeneous surfaces. — [AMT PDF](https://amt.copernicus.org/articles/14/2771/2021/amt-14-2771-2021.pdf)
- [PR] Gorroño et al. 2023, AMT 16, 89: Sentinel-2 detection limit of about 1–2 t/h over homogeneous surfaces, and as low as about 0.5 t/h in some cases. — [AMT 16/89](https://amt.copernicus.org/articles/16/89/2023/)
- [PR] Vaughan et al. 2024, CH4Net, AMT 17, 2583: trained on 23 Turkmenistan super-emitter sites (2017–2020) and tested on 2021, it detects 84% of plumes. It needs no reference image. The 925 hand-annotated masks are open, and the model is at HF doi:10.57967/hf/2117. Reviewers asked whether a CNN beats simple baselines. Turkmenistan is a best case (semi-arid, strong emitters). — [AMT 17/2583](https://amt.copernicus.org/articles/17/2583/2024/); [preprint](https://egusphere.copernicus.org/preprints/2023/egusphere-2023-563/)
- [PP] MARS-S2L, "AI for operational methane emitter monitoring" (2024), credits CH4Net as the first fully automated Sentinel-2 monitoring system. — [arXiv 2408.04745](https://arxiv.org/html/2408.04745v1)
- [PR] STARCOP, Růžička et al. 2023, Sci. Rep., doi:10.1038/s41598-023-44918-6: AVIRIS-NG plume segmentation that generalizes zero-shot to EMIT. Models are at HF isp-uv-es/starcop (CC-BY-NC-4.0), and the dataset is on Zenodo 7863343. — [GitHub](https://github.com/spaceml-org/STARCOP); [HF models](https://huggingface.co/isp-uv-es/starcop/tree/main); [Zenodo](https://zenodo.org/records/7863343)

**Candidate C: the weekday/weekend NO2 cycle as an economic-activity index.** Reveal: "A city's or industrial zone's weekly NO2 'heartbeat' shows whether it is working: shutdowns, 7-day shift industry, or sanctions-era rerouting."
- [PR] Stavrakou et al. 2020, Sci. Rep.: OMI 2005–2017 plus one year of TROPOMI shows significant weekly cycles in 115 of 274 cities. The cycle weakened in the US and Europe, where US Sunday/mean rose from 0.72 to 0.88. — [PMC7308373](https://pmc.ncbi.nlm.nih.gov/articles/PMC7308373)
- Goldberg et al. (2019) used one TROPOMI season over Chicago and found about 30% lower weekend NOx. [Secondary citation] — [ACP 25, 575 (2025)](https://acp.copernicus.org/articles/25/575/2025/)
- [PR] Fioletov et al. 2025 (ACP 25, 575): workday–weekend amplitude is about 20–40% across 261 cities. Rural areas with other dominant NOx sources show no weekly cycle. — [ACP 25/575](https://acp.copernicus.org/articles/25/575/2025/)

**Candidate D: finding new AI data centers with AlphaEarth embeddings.** Reveal: "Find every new hyperscale campus built in 2017–2025 by searching for pixels whose land-use embedding jumped toward the 'data center' signature."
- The Google/DeepMind Satellite Embedding dataset (AlphaEarth Foundations) is in Earth Engine as `GOOGLE/SATELLITE_EMBEDDING/V1/ANNUAL`. It holds annual embeddings for 2017–2025, also mirrored on GCS, under CC-BY 4.0 with the attribution "The AlphaEarth Foundations Satellite Embedding dataset is produced by Google and Google DeepMind." — [GCS readme](https://developers.google.com/earth-engine/guides/aef_on_gcs_readme); [EE catalog](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_SATELLITE_EMBEDDING_V1_ANNUAL); [paper arXiv 2507.22291](https://arxiv.org/pdf/2507.22291v1)

**Candidate E: data-center thermal footprint from Landsat or ECOSTRESS LST.** Reveal: "Cooling plants of AI campuses show up as persistent thermal hotspots."
- I found no study that measures data-center heat with Landsat or ECOSTRESS. The closest work is USGS urban heat island (SUHI) products for 71 US cities (1985–2023) and gap-filled Landsat LST time series. — [USGS SUHI](https://www.usgs.gov/data/land-surface-thermal-feature-change-monitoring-urban-and-urban-wild-land-interface-ver-30); [USGS gap-filled LST](https://www.usgs.gov/publications/assessing-gap-filled-landsat-land-surface-temperature-time-series-data-using-different)

### Inferences
- [SPEC] A×D is the strongest story for SF judges. D says where new AI campuses appeared; A says which ones show combustion NO2 and roughly how much; B is the methane-side twin, for gas supply leaks. Use the same pipeline for A and B: plume detection, wind rotation, mass balance, then a rate with uncertainty.
- [SPEC] Unit check for A: 1,200–2,000 short tons/yr ≈ 1.09–1.81 Gg/yr, or about **124–207 kg NOx/h** at continuous operation. That is **below** the 400 kg/h 50% single-overpass detection level from Huang & Wang. Single-day plume detection at Colossus will therefore mostly fail. We need multi-month oversampling (wind-rotated averaging), and we should present this honestly as "detectable in aggregate, not per day". This turns a limit into a credible design decision.
- [SPEC] Candidate C is the cheapest to build. The motive layer ("sanctions evasion") is interpretation; the observation is just a weekly NO2 amplitude.

### Gaps
- I did not find TIME/UTK's exact method, instrument (TROPOMI vs. OMI) or baseline window.
- I could not confirm how far TVA's Allen power plant, or other Memphis NOx sources, sit from the Colossus site. That is a key confounder to check in OSM or Global Energy Monitor.
- Not researched in this pass: GOES GLM lightning, CYGNSS flooding, ocean/sargassum, volcanic SO2, crop-yield candidates. They are presumably covered by other lanes.

---

## Q2. Deep dive A: "Exhaust of AI" (TROPOMI NO2 over gas-powered data centers)

### Takeaway
Two things are feasible tonight: a wind-rotated, oversampled TROPOMI NO2 mass-balance for the Colossus site before vs. after mid-2024, and a calibration of the same estimator on about 20–50 CEMS power plants with known hourly NOx. The calibration curve is what makes the result credible. A single-day detection claim is not credible at about 124–207 kg/h.

### Cited Findings
- Physical basis: TROPOMI (Sentinel-5P) NO2 detectability and temporal-variability limits are as above. — [EGUsphere 2025-6008](https://egusphere.copernicus.org/preprints/2026/egusphere-2025-6008/egusphere-2025-6008.pdf); [ACP 2026](https://acp.copernicus.org/articles/26/4405/2026/acp-26-4405-2026.xml)
- Ground truth: EPA CAMPD hourly NOx by unit (API key, free) and the PUDL mirror. — [EPA](https://www.epa.gov/power-sector/power-sector-emissions-data); [PUDL](https://zenodo.org/records/15037749)
- Context and independent claims: TIME/UTK found a +79% NO2 peak, while the UMemphis PM2.5 study found no change. — [TIME](https://time.com/7308925/elon-musk-memphis-ai-data-center/); [Space.com](https://www.space.com/astronomy/earth/air-quality-analysis-reveals-minimal-changes-after-xai-data-center-opens-in-pollution-burdened-memphis-neighborhood)

### Inferences (design: [SPEC] unless cited)
- **Chain:** NO2 column (observation) → wind-rotated, background-subtracted enhancement → IME or exponentially-modified-Gaussian fit → NOx emission rate in kg/h (after an NOx/NO2 ratio and lifetime assumption) → fuel and MW estimate (via turbine NOx emission factors: interpretation) → "off-grid MW of AI compute" (interpretation; label it clearly).
- **Data:** TROPOMI L2 NO2 (OFFL/RPRO), with immediate public access via Copernicus Data Space, NASA GES DISC (Earthdata login) or Earth Engine `COPERNICUS/S5P/OFFL/L3_NO2` (gridded L3, which is fast but coarse; use L2 for oversampling). Wind comes from ERA5 (CDS account) or NOAA HRRR/GFS on AWS open data. Use about 7 km × 3.5 km pixels and daily overpasses around 13:30 local. No archive downloads are needed: stream per-day L2 granules or subset in Earth Engine.
- **Smallest falsifying experiment:** Apply the identical estimator to (1) 20 CEMS plants with NOx between 100 and 1,000 kg/h, plotting estimated vs. CEMS rate (the calibration and detection-limit curve), and (2) the Colossus site, comparing Jun 2023–May 2024 with Sep 2024–Aug 2025. If the post-pre difference is not above the noise of the calibration residuals at about 150 kg/h, report "not detectable" as a result. Placebo test: the same pipeline on 10 random Memphis-area points.
- **Confounders:** nearby TVA plants, refineries, I-55 and port traffic, seasonal NO2 lifetime changes, the 2024–25 TROPOMI processor change (use RPRO, the consistent reprocessed record), cloud fraction, and albedo.
- **Chalk role:** fan out per-day × per-site retrievals (about 600 days × about 50 sites = 30k jobs) in Python sandboxes or a scaling group. Build a feature pipeline that joins TROPOMI, wind and CEMS by hour. Use a GPU for a bootstrap/MCMC uncertainty or a small ML detectability model trained on the CEMS set, which reproduces the Huang & Wang idea.
- **Demo:** map with a rotated plume composite before vs. after, a calibration scatter (estimate vs. CEMS), and the Colossus point with an error bar and the detection-limit band.
- **Fallback:** drop Colossus and show the calibrated "power plant output from space" leaderboard for US plants, which is still novel as a live tool.

### Gaps
- TROPOMI NO2 RPRO coverage for 2025–26 needs checking. I did not verify Earth Engine L3 latency or the exact asset name for 2026.
- Turbine count and operating hours at Colossus are not publicly verified.

---

## Q3. Deep dive B: "Leak forensics" (Sentinel-2 methane plus open plume catalogues)

### Takeaway
Sentinel-2 L1C/L2A is available immediately as COGs, through Microsoft Planetary Computer, AWS Earth Search or Copernicus Data Space. UNEP IMEO publishes per-plume Sentinel-2/Landsat detections with facility attribution and no registration. EMIT V2 plume complexes and Carbon Mapper add independent truth. This is the most reliably buildable candidate. The novel angle is **recurrence and duration per facility**: how many days per year a site leaks, combined with IME rates, which yields an annual tonnage that can be compared to reported inventories.

### Cited Findings
- UNEP IMEO "Eye on Methane" (methanedata.unep.org) offers free download with no registration: CSV/XLS/JSON plus a per-plume CSV/GeoJSON with an API. Fields include satellite, detecting and quantifying institution, tile ID, and an "actionable" flag (oil and gas plume attributed to a facility, validated by MARS about 15 days after acquisition). Data is public 30 days after detection. — [methanedata.unep.org](https://methanedata.unep.org/homepage); [field definitions PDF](https://methanedata.unep.org/table_colum_deffinition_v1.pdf); [MARS FAQ](https://www.unep.org/sw/node/41072)
- The MARS-S2L dataset (HF `UNEP-IMEO/MARS-S2L`) has Sentinel-2/Landsat tiles, WKT plume polygons and flux in kg/h. It is CC BY-NC-SA and about 100 GB, so pull only a subset. The `marss2l` PyPI package is also available. — [HF README](https://huggingface.co/datasets/UNEP-IMEO/MARS-S2L/blob/main/README.md); [PyPI](https://pypi.org/project/marss2l/)
- EMIT L2B CH4PLM: V1 was decommissioned on Mar 26, 2026, so use V2. Each granule is a 60 m COG plus a GeoJSON with the outline, maximum enhancement location and uncertainty. All plumes are manually reviewed. The Earth Engine `NASA/EMIT/L2B/CH4PLM` appears to be V1, ending Oct 2024. — [Earthdata V2](https://www.earthdata.nasa.gov/data/catalog/lpcloud-emitl2bch4plm-002); [GEE catalog](https://developers.google.com/earth-engine/datasets/catalog/NASA_EMIT_L2B_CH4PLM?hl=en)
- Carbon Mapper data portal: free account and API; over 10,000 methane plumes, plus more than 300 Tanager-1 plumes released Feb 2025. License is a Modified CC BY-SA 4.0 for non-commercial use, and the terms are revocable and partly conflicting. Also mirrored in the GEE community catalog. — [Carbon Mapper data](https://carbonmapper.org/data); [terms](https://carbonmapper.org/terms); [GEE community](https://gee-community-catalog.org/projects/cmapper); [georeader API example](https://spaceml-org.github.io/georeader/carbonmapper/api_explore/)
- Detection limits and accuracy: see Varon 2021, Gorroño 2023 and CH4Net 2024 above.

### Inferences ([SPEC])
- **Chain:** B12/B11 (MBSP) or B12 vs. reference date (MBMP) fractional absorption (observation) → ΔXCH4 via a radiative-transfer lookup → plume mask (threshold or CH4Net/U-Net on GPU) → IME × U_eff/L gives Q in kg/h → join OSM/GEM facility polygons for attribution (interpretation) → recurrence × rate gives annual tonnage vs. inventory (interpretation).
- **Falsifying experiment:** take 30 IMEO-listed Sentinel-2 plumes with kg/h values plus 30 matched no-plume dates at the same sites. Our pipeline must reproduce detection (precision and recall) and IME rates within a factor of about 2, as a log-log scatter. If recall drops below about 50% outside Turkmenistan or Algeria, restrict claims to arid basins.
- **Confounders:** bright or heterogeneous surfaces, cloud edges and shadows, flares and smoke, surface SWIR changes (wet soil, construction), and 10–20 m wind uncertainty, which dominates IME error.
- **Chalk role:** fan out scene retrievals (site × date stacks of about 5 years × 5-day revisit) in sandboxes, run GPU inference for the segmentation model, and build a feature pipeline joining plumes, ERA5 wind and facility polygons.
- **Demo:** a facility "leak calendar" heatmap, a plume overlay GIF, and a rate scatter against IMEO/EMIT.
- **Fallback:** if the ML model does not train, use the classical MBMP threshold, which Varon showed works.
- **Opportunity:** IMEO, Carbon Mapper and Orbio already detect plumes. Our contribution is an open, reproducible recurrence-weighted annual estimate per facility, cross-validated across three independent catalogues. A further option is to link the plume to gas supply for the data centers in Candidate A.

### Gaps
- I did not verify Varon's exact MBSP/MBMP equations or a current Sentinel-2 methane Python package. Candidate open sources to check: `georeader`, `marss2l`, and the CH4Net repo.
- The IMEO API endpoint format was not inspected.

---

## Q4. Which geospatial foundation models give the GPU substantive work quickly?

### Takeaway
Prithvi-EO-2.0 (Apache-2.0) and TerraMind (Apache-2.0 tooling) are the safest licenses for fine-tuning on HLS/Sentinel-2. Galileo (MIT on HF) handles multi-sensor time series, including weather and SAR. Clay's weights may be OpenRAIL-M. AlphaEarth gives precomputed CC-BY embeddings, so there is no GPU inference cost, but the GPU can then train heads, run kNN search or do change detection.

### Cited Findings
- Prithvi-EO-2.0 (IBM/NASA) comes in tiny, 100M, 300M and 600M sizes with TL variants, under Apache-2.0. Paper: arXiv 2412.02732. — [HF 600M-TL](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-600M-TL/raw/main/README.md); [collection](https://huggingface.co/collections/ibm-nasa-geospatial/prithvi-for-earth-observation); [arXiv](https://arxiv.org/abs/2412.02732)
- TerraMind (IBM/ESA): IBM says models and code are released under permissive open licenses, with tooling under Apache 2.0. The per-model license was not individually confirmed. — [IBM blog](https://research.ibm.com/blog/earth-observation-leadership)
- Galileo (NASA Harvest, arXiv 2502.09356) is MIT on the HF model card. — [HF](https://huggingface.co/nasaharvest/galileo); [GitHub](https://github.com/nasaharvest/galileo); [arXiv](https://arxiv.org/abs/2502.09356v3)
- Clay v1/v1.5: code is Apache-2.0; weights are listed as OpenRAIL-M on HF and in the release notes, while some third parties say Apache. Sources conflict. — [HF Clay](https://huggingface.co/made-with-clay/Clay); [release notes](https://clay-foundation.github.io/model/release-notes/specification.html)
- AlphaEarth Satellite Embedding: annual 2017–2025, CC-BY 4.0. — [GCS readme](https://developers.google.com/earth-engine/guides/aef_on_gcs_readme)
- Methane-specific models: STARCOP (CC-BY-NC-4.0) and CH4Net (HF doi:10.57967/hf/2117). — [STARCOP HF](https://huggingface.co/isp-uv-es/starcop/tree/main); [CH4Net AMT](https://amt.copernicus.org/articles/17/2583/2024/)

### Inferences
- [SPEC] Foundation models fit Candidate D (embedding change detection) and B (plume segmentation), but **not** Candidate A: TROPOMI pixels are too coarse and the physics is mass balance. For A, the GPU's honest role is uncertainty quantification or a detectability ML model.
- [SPEC] Non-commercial licenses (STARCOP, MARS-S2L, Carbon Mapper) are fine for a hackathon demo, but should be flagged on a slide.

### Gaps
- I did not confirm the SatMAE or DOFA licenses, or TerraMind's per-checkpoint license.
- I did not verify that Prithvi or TerraMind fine-tune within about 2 GPU-hours on these tasks.
