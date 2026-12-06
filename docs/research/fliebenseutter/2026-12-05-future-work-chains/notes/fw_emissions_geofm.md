# Future work, limitations and open problems in highly cited papers on satellite facility emissions and geospatial foundation models, and project ideas that merge them

Method note: citation counts come from the **OpenAlex API** (`api.openalex.org/works/doi:...`), queried 2026-12-05. Google Scholar counts usually run about 1.3–2x higher. Full text was read (programmatically, using keyword and section extraction) for: Beirle 2019 (Europe PMC XML), Rolf/MOSAIKS 2021 (Europe PMC XML), Lauvaux 2022 (arXiv preprint 2105.06387), Prithvi 2023 and Prithvi-EO-2.0, SatMAE, TerraMind and AlphaEarth (arXiv PDFs), and Jacob 2022 (first ~55% of the ACP HTML; the conclusions were **not** reached). For Duren 2019, Nassar 2017 and Jean 2016, only the abstract or metadata was seen: Nature and AGU returned 403, and OpenAlex has no abstract for Duren or Nassar.

## Q1. Highly cited papers: what their authors say is missing

### Takeaway
On the emissions side, the authors keep naming the same four gaps: (1) **attribution to specific facilities**, (2) **temporal resolution and intermittency**, where coverage is sparse, clouds block views and emitters switch on and off, (3) **wind and chemistry error dominate quantification**, and (4) **clustered or overlapping sources**. On the foundation-model (GeoFM) side, the authors themselves report **weak temporal modelling**, uncertainty over whether the models suit a given task, and little multimodal or hyperspectral coverage. None of the GeoFM papers evaluates emissions or industrial-activity tasks.

### Cited Findings
**Emissions (peer-reviewed unless noted)**
- **Beirle et al. 2019, Sci. Adv. 5:eaax9800, "Pinpointing NOx emissions from space"**, 380 citations (OpenAlex). Method: the divergence of the TROPOMI NO2 flux plus a lifetime-based sink, E = D + S. Stated limits (full text): point-source uncertainty is **42%** for Riyadh and **~65%** for South Africa and Germany. The detection limit is **0.03 kg/s under ideal conditions and 0.11 kg/s elsewhere**, "due to lower sensitivity and lower sample sizes, as observations under cloudy sky conditions are discarded". For larger areas, "the uncertainty of the NOx lifetime [is] the largest contribution". The German lignite plants come out "about 30% lower than … E-PRTR … indicates a systematic effect". The method needs temporal averaging ("required for robust statistics"), so it yields long-term means rather than daily values. — [PMC6853767](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC6853767/fullTextXML) / [Sci Adv](https://doi.org/10.1126/sciadv.aax9800)
- **Beirle et al. 2021, ESSD 13:2995**: a TROPOMI catalog of NOx point sources built with the same divergence method, 161 citations. — [doi](https://doi.org/10.5194/essd-13-2995-2021). Abstract and metadata only.
- **Lauvaux et al. 2022, Science 375:557, "Global assessment of oil and gas methane ultra-emitters"**, 512 citations. From the Discussion of the arXiv preprint: the TROPOMI detection threshold is "~25 tCH4/h". "For lower emission rates, the number of emitters invisible to TROPOMI far surpasses visible ultra-emitters." High-resolution imagers "offer limited coverage (tasking mode…) which suggests a combined use with TROPOMI is necessary". "**Attribution to specific facilities or operations remains critical** to support … national emissions inventory … inform gas operators … help regulators." Labelled a preprint because the version read was [arXiv 2105.06387](https://arxiv.org/abs/2105.06387). Published version: [doi](https://doi.org/10.1126/science.abj4351).
- **Jacob et al. 2022, ACP 22:9617, methane review (global scale down to point sources)**, 565 citations. Partial full text. Quotes: "The lack of precise wind speed information is a major source of error" (§4.2); "weak winds facilitate detection but cause large error in quantification" (§5.2); expanding constellations "will enable better understanding of the intermittency" and the review stresses "sustained long-term monitoring" (§3.2); "quantifying emissions by source sector is often of ultimate interest" (§4.1); Gaussian error assumptions for priors "may not always be appropriate" (§4.1); "Data access for point source imagers is presently less straightforward" (§2.1); sampling is sparse in the wet tropics and at high latitudes outside summer (§2.2). — [ACP](https://acp.copernicus.org/articles/22/9617/2022/)
- **Duren et al. 2019, Nature 575:180, "California's methane super-emitters"**, 532 citations. Metadata only; the full text and abstract were inaccessible this session. — [doi](https://doi.org/10.1038/s41586-019-1720-3)
- **Cusworth et al. 2021, ES&T Lett., "Intermittency of large methane emitters in the Permian Basin"**, 308 citations. Abstract: 1,100 sources were each sampled at least 3 times; average **persistence was 26%**. Persistent sources (50–100% of overflights) are 11% of the infrastructure but 29% of emissions. "Frequent, high-resolution monitoring is necessary to accurately understand intermittent methane superemitters." — [doi](https://doi.org/10.1021/acs.estlett.1c00173)
- **Nassar et al. 2017, GRL, "Quantifying CO2 emissions from individual power plants from space" (OCO-2)**, 393 citations. Metadata only (403 from AGU). — [doi](https://doi.org/10.1002/2017GL074702)
- Other methane papers by OpenAlex count: Irakulis-Loitxate 2021 Sci. Adv. Permian survey, 280 ([doi](https://doi.org/10.1126/sciadv.abf4507)); Varon 2021 AMT Sentinel-2, 269; Maasakkers 2022 Sci. Adv. landfills, 264 ([doi](https://doi.org/10.1126/sciadv.abn9683)); Cusworth 2022 PNAS strong point sources, 214 ([doi](https://doi.org/10.1073/pnas.2202338119)); Ehret 2022 ES&T recurrent Sentinel-2, 151 ([doi](https://doi.org/10.1021/acs.est.1c08575)).

**Geospatial foundation models and satellite embeddings**
- **Jean et al. 2016, Science 353:790 (poverty)**, 2,111 citations. Abstract only. The CNN explains "up to 75% of the variation in local-level economic outcomes". The abstract states no explicit future work. — [doi](https://doi.org/10.1126/science.aaf7894)
- **Rolf et al. 2021, Nat. Commun. 12:4392, MOSAIKS**, 269 citations. From the full-text Discussion: "it is crucial to understand the accuracy, precision and sensitivity of these measurements… The low cost and high speed of retraining MOSAIKS enables unprecedented **stress tests** … we … expect that many more tests can be developed." The Google imagery has no timestamps, so "performance measures are conditional on a certain degree of unknown **temporal mismatch** between imagery and task labels." Under spatial extrapolation, performance falls 19–35% at δ=4° for income, roads and housing, and 49% at δ=16° for elevation. "Developing and bench-marking other unsupervised SIML methods … may be a rich area for future research." — [PMC8292408](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC8292408/fullTextXML)
- **Cong et al. 2022, SatMAE (NeurIPS; arXiv 2207.08051)**, 981 citations. Conclusion: the authors call for "more efficient transformer architectures" because temporal and spectral tokens "strain computational resources". They also list "optimal positional encodings for spectral and temporal data", "optimal groups of spectral bands", and better architectures for detection and segmentation. — [arXiv](https://arxiv.org/abs/2207.08051)
- **Jakubik et al. 2023, Prithvi (arXiv 2310.18660; preprint)**, 487 citations. Discussion and conclusion: the authors want to "explore other backbones, such as 3D Swin". Ingesting bands not used in pretraining "requires further experimentation". They are "interested in the performance … on high-resolution satellite imagery (<10 m)". They also caution: "It would be unwise to anticipate superior performance across all application categories." — [arXiv](https://arxiv.org/abs/2310.18660)
- **Szwarcman et al., Prithvi-EO-2.0 (arXiv 2412.02732; v3 dated Mar 2026)**, 441 citations. Introduction: "real-world adoption remains limited". The authors give three reasons. First, "most GFMs do not account for [multi-temporality]". Second, "in-depth validation … remains limited. This hinders users' ability to assess whether the models are suitable for their use case." Third, there is a barrier around fine-tuning tooling. Future work they name: "comparisons with multimodal GFMs". — [arXiv](https://arxiv.org/abs/2412.02732)
- **Jakubik et al. 2025, TerraMind (arXiv 2504.11171; ICCV 2025)**, 286 citations. Conclusion: the authors "expect that TerraMind-like models will expand to multi-temporal, multi-resolution, and hyperspectral data". This means hyperspectral data, the methane-relevant SWIR used by EMIT and PRISMA, is not yet covered. — [arXiv](https://arxiv.org/abs/2504.11171)
- **Brown et al. 2025, AlphaEarth Foundations (arXiv 2507.22291; preprint)**, 689 citations. The released product is "global, **annual**, analysis-ready embedding field layers from 2017 through 2024", 64-d at 10 m. The model itself supports continuous time, but the public layers are annual. A supplement notes artefacts from irregular inputs "could be removed in future work". The evaluations cover land cover, crops, biodiversity, ET and change detection; **no emissions or industrial-activity tasks** appear in the sections I read. The Conclusions contain no explicit limitations section. — [arXiv](https://arxiv.org/abs/2507.22291); [GEE dataset](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_SATELLITE_EMBEDDING_V1_ANNUAL)
- **Clay**: no peer-reviewed paper was found; it has documentation and weights only. Not assessed.

### Inferences
- Emissions papers lack **identity** (which facility, what kind) and **time** (is it on today?). GeoFM papers say their models are weak on **time** and have **never been checked on emissions or industrial activity**. That makes the overlap, using GeoFMs for facility identity and change, a gap that both literatures leave open.
- Error budgets of 42–65% per source over long-term means imply that facility-level NO2 can only support coarse decisions: on/off, presence, a jump of 2x or more. It cannot support fine ones such as a ±10% generation change. This is the same failure mode as oil-tank shadows.

### Gaps
- Duren 2019 and Nassar 2017 future-work wording was not read; Jacob 2022 §6–8 (outlook) was not read.
- Google Scholar counts were not retrieved; OpenAlex only.

## Q2. Which future-work items remain open in 2026

### Takeaway
Seasonal tracking of NO2 at power plants now works. **Day-to-day tracking does not.** Hourly NOx from geostationary TEMPO exists for 14 US plants. Facility attribution and intermittency remain the main methane gaps. There is still no published benchmark of GeoFM embeddings against emissions inventories; only early conference abstracts exist.

### Cited Findings
- **Kuhlmann et al. 2026, ACP 26:4405** (peer-reviewed), covering 18 TROPOMI power plants in the EU and US. Annual agreement with bottom-up inventories is a "mean bias of 9 ± 20%", slope 1.05 ± 0.17, R²=0.68. US monthly r² is 0.51–0.84 (paraphrased). Resolving short-term fluctuations from single images "remains more difficult". Only about 12% of European estimates fall in winter. Non-emitting days can bias monthly and annual estimates upward. Stated future work: "(1) better treatment of source clusters and overlapping plumes (2) refined NOx chemistry corrections that can be applied globally (3) enhanced quality filtering" that keeps cases below the detection limit; also extension "to … industrial facilities" and to CO2M, TANGO and geostationary sensors. — [ACP](https://acp.copernicus.org/articles/26/4405/2026/)
- **Sun, Saju & Nowlan, JGR-Atmospheres, Dec 2025**: hourly NOx from TEMPO at 14 US plants, more than 15,500 plant-hours, compared with CEMS. Adding a tendency term improved correlation at 10 of 14 plants. Seen only in a search snippet. — [UB record](https://researchconnect.buffalo.edu/en/publications/hourly-nitrogen-oxides-emissions-estimated-from-tempo-and-compari/)
- **AlphaEarth embeddings for NO2**: an EGU26 abstract (EGU26-1616) trained models on the 64 embedding bands plus ground NO2 only, and they "reproduce meaningful spatial gradients". The authors call these early results. No benchmark against power plants or CEMS was found. — [EGU26-1616](https://meetingorganizer.copernicus.org/EGU26/EGU26-1616.html); [NILU](https://nilu.no/publikasjon/10450983/)
- Interpretability follow-up: AlphaEarth embeddings are "physically structured" (arXiv 2602.10354; preprint). — [arXiv](https://arxiv.org/abs/2602.10354)

### Inferences
- **Open items:**
  - (a) Daily on/off detection of a facility from a single TROPOMI overpass. This is Kuhlmann's item (3), combined with Cusworth's intermittency point.
  - (b) Linking the identity of unlisted or new emitters to NO2 or CH4 hotspots. This is Lauvaux's attribution point plus Kuhlmann's industrial-extension item.
  - (c) Testing GeoFMs on industrial activity. This answers Prithvi-EO-2.0's "suitable for their use case" point and MOSAIKS's stress tests.
  - (d) Sub-annual embeddings, since AlphaEarth's public layers are annual.
- **Partly closed:** seasonal power-plant NOx (Kuhlmann 2026) and hourly NOx in the US via TEMPO (Sun 2025). Any pitch should not claim novelty on either.

### Gaps
- I did not check whether MethaneSAT, Carbon Mapper/Tanager or IMEO MARS data releases in 2025–26 closed the attribution gap for methane.

## Q3. MERGE: project ideas (about 15 h of work, free data)

Common data (all free):
- TROPOMI NO2: GEE `COPERNICUS/S5P/OFFL/L3_NO2`, or L2 from the Copernicus Data Space.
- ERA5 winds: CDS, or GEE `ECMWF/ERA5/HOURLY`.
- US hourly CEMS ground truth: [EPA CAMPD](https://campd.epa.gov), free API key.
- New plants: [EIA-860M](https://www.eia.gov/electricity/data/eia860m/).
- AlphaEarth embeddings: [GEE](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_SATELLITE_EMBEDDING_V1_ANNUAL).
- Prithvi-EO-2.0 weights on Hugging Face (ibm-nasa-geospatial), run through TerraTorch.
- Beirle 2021 point-source catalog ([ESSD](https://doi.org/10.5194/essd-13-2995-2021)).
- Sentinel-2 L2A: Planetary Computer or Earth Search STAC.

Throughout, keep physical observation (NO2 divergence, embedding change) separate from interpretation (why the operator did it).

### Idea A: "On or off today?" A per-overpass operating-state classifier, scored against CEMS
- **Combines:**
  - Kuhlmann 2026 (short-term variability "remains more difficult"; future item (3), quality filtering that keeps below-detection cases)
  - Cusworth 2021 (26% persistence; frequent monitoring needed)
  - Jacob 2022 (wind error is "major")
  - Beirle 2019 (the divergence method only works on long-term means)
- **Reveal sentence:** "From one 13:30 overpass, we can tell whether a power plant was burning, and we know exactly how often we're wrong."
- **Chain:**
  - TROPOMI NO2 swath → wind-rotated plume patch (ERA5, 100 m wind) → P(plume present) → plant on/off and load class → monthly capacity factor → decision. The decision could be a check on reported generation or a flag on plants with no CEMS, such as gas turbines at data centers (ties to the earlier "Exhaust of AI" idea).
- **Signal vs error at each step:**
  - NO2 retrieval: per-pixel noise is around 30–50% for typical columns. This number is not from the papers read here; verify it.
  - Wind error is the dominant quantification error (Jacob). Using wind only for rotation, and a binary target, limits its impact.
  - Detection limit is 0.03–0.11 kg/s NOx (Beirle), so small peakers will be invisible. Restrict to plants clearly above it.
  - Clouds: winter coverage is about 12% (Kuhlmann), which gives selection bias. The capacity-factor step compounds that bias, so report coverage alongside every estimate.
- **Smallest kill test (about 2 h):**
  - Take 10 isolated US coal or gas plants with CAMPD hourly NOx at 13:00–14:00 local time and a variable load, over one year.
  - Label the binary target: CEMS NOx above vs below a threshold.
  - Simple baseline: the integrated downwind-minus-upwind NO2 enhancement.
  - **Kill if balanced accuracy is below about 0.75 on held-out plants.**
- **Chalk's role:** the GPU trains and serves a small CNN or ViT on tens of thousands of plant-day patches, using all US CEMS plants for 2018–2025. A Chalk feature pipeline joins TROPOMI, ERA5, CEMS and EIA plant metadata point-in-time. Sandboxes fan out per-plant L2 extraction.

### Idea B: "Embeddings saw the turbines before TROPOMI saw the NOx." Change detection at a facility from embeddings, confirmed by NO2 divergence
- **Combines:**
  - Kuhlmann 2026 ("industrial facilities" extension; "source clusters")
  - Lauvaux 2022 ("Attribution to specific facilities … remains critical")
  - Prithvi-EO-2.0 (temporal modelling is lacking; "suitable for their use case")
  - AlphaEarth (annual layers only; no emissions evaluation)
  - MOSAIKS ("stress tests")
- **Chain:**
  - Annual AlphaEarth embedding change Δe at 10 m (2017–2024) → candidate "new industrial build" pixels → filter by a linear probe trained on known plants (EIA-860 and Global Energy Monitor coordinates) → predict a new NO2 divergence peak → check the TROPOMI divergence before and after the build year → decision: an inventory-gap list of new emitters not in EIA, E-PRTR or the Beirle catalog.
- **Signal vs error at each step:**
  - Embedding change also fires on crops, construction, solar farms and warehouses (high false-positive rate). The linear probe has to separate gas plants from warehouses and data centers. A data center with on-site turbines is an ambiguous class; that is honest and interesting.
  - The NO2 divergence step adds 42–65% error and a 0.03–0.11 kg/s floor. Only large builds will confirm.
  - Errors compound multiplicatively. Report precision at each stage on the EIA-860M list of new plants, 2019–2024, as ground truth.
- **Smallest kill test (about 2 h, all in GEE):** for about 30 EIA-860M gas plants that came online in 2020–2023, plus 300 random industrial or warehouse controls, compare Δe (cosine distance, year before vs year after) in a 300 m buffer.
  - **Kill if AUC is below 0.8 for "new plant vs other new build".**
  - Second check: does the TROPOMI divergence at those 30 sites rise detectably? **Kill if fewer than 1 in 3 do.**
- **Chalk's role:** AlphaEarth is precomputed, so to earn real GPU work, run **Prithvi-EO-2.0 or Clay on monthly HLS or Sentinel-2 chips** at candidate sites. This gives the sub-annual embeddings AlphaEarth lacks and dates the build month. Batched GPU inference across hundreds of sites and 24+ months makes Chalk essential. The TROPOMI divergence computation is a feature pipeline.

### Idea C: "Persistence ledger." Linking TROPOMI hotspots to Sentinel-2 detections to identify the facility
- **Combines:**
  - Lauvaux 2022 ("combined use with TROPOMI is necessary"; attribution)
  - Cusworth 2021 / Jacob 2022 (intermittency; sustained monitoring)
  - Ehret 2022 / Varon 2021 (recurrent Sentinel-2)
  - TerraMind (no hyperspectral coverage, so stay with Sentinel-2 SWIR)
- **Chain:** TROPOMI CH4 anomaly cluster (about 7 km) → Sentinel-2 B11/B12 multi-date retrieval in the cluster → candidate plume origin → a GeoFM embedding nearest-neighbour search against labelled well pads and compressors → per-facility persistence estimate. The decision is which operator to flag (an observation only, with no claim about motive).
- **Error:** the Sentinel-2 detection threshold is about 1–5 t/h, so only ultra-emitters show up. Surface false positives are the known failure (CH4Net covered this). Persistence with n<8 revisits has wide binomial confidence intervals; show them.
- **Kill test:** reproduce one published Permian or Turkmenistan Sentinel-2 plume from Varon 2021 in under 3 h. **If that fails, drop the idea.**
- **Overlap warning:** this idea overlaps heavily with the CH4Net and Gorroño work already found in the prior round. **Lower novelty than A or B.**

### Inferences
- **Best merged pitch: A + B together.** B answers what was built and when; A answers whether it is running today. The "Exhaust of AI" data-center case could be the demo site, with US CEMS plants as the honest validation set.
- **Main risks:**
  - TROPOMI detection limits relative to the NOx output of data-center turbine fleets. This was not verified; check the site's air-permit NOx tonnage before committing.
  - Cloud-driven selection bias.

### Gaps
- Per-pixel TROPOMI NO2 noise figures and the Sentinel-2 methane detection threshold quoted above come from general domain knowledge, not from the texts read in this session; verify them.
- Whether GEE now offers a 2025 AlphaEarth layer was not checked.
