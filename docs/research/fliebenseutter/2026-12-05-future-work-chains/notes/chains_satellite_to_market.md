# Multi-edge satellite -> economic/market inference chains: evidence, failure modes, new candidates

Citation counts: OpenAlex API, queried 2026-12-05 (`api.openalex.org/works?search=...`). Google Scholar counts are typically 1.5–3x higher; not checked. Source labels say "OpenAlex".

## Q1. What the academic literature shows (successes, citation counts, limitations)

### Takeaway
Peer-reviewed finance work finds that satellite signals carry information, but the gains go to whoever already owns the data. Satellite oil data lowers the surprise in government releases. Parking-lot data helps short sellers but does not improve market-wide price discovery. On the macro side, night lights work in cities and fail for rural and agricultural output. Shipping data (AIS) is now an official IMF nowcasting input. The chains that hold up stay aggregate and slow, and they always have ground truth to calibrate against.

### Cited Findings
**Finance / market chains**
- **Mukherjee, Panayotov & Shon (2021), "Eye in the sky: Private satellites and government macro data", JFE 141(1):234–254.** OpenAlex: 76 citations. Chain: satellite tank-shadow estimates -> fewer surprises in US crude inventory releases -> lower implied volatility and smaller price jumps around EIA releases. The identification is cloud cover. When clouds hide the storage hubs, EIA announcements move prices significantly more than in clear weeks. Cushing holds ~14% of US crude inventory. — [HKUST IEMS brief](https://iems.ust.hk/publications/thought-leadership-briefs/mukherjee-eye-in-the-sky-private-satellite-government-data); [RePEc](https://econpapers.repec.org/RePEc:eee:jfinec:v:141:y:2021:i:1:p:234-254); [DOI](https://doi.org/10.1016/j.jfineco.2021.03.002). Commentary caveat: the data "may lack accuracy, and might only showcase a few sectors of the economy" — same brief. *Effect sizes not retrieved (full text paywalled).*
- **Orbital Insight claimed** its US oil product matched reported US storage within ±8% over 300 weeks, and that it flagged a draw two trading days before the official report. These are vendor claims and are not peer reviewed. — [Fortune 2017](https://fortune.com/2017/12/16/satellites-commodity-trading-world/)
- **Katona, Painter, Patatoukas & Zeng, "On the Capital Market Consequences of Big Data: Evidence from Outer Space", JFQA 60(2):551–579 (online 2024).** OpenAlex: 82. Data: daily parking-lot fill rates (RS Metrics, Orbital Insight) for US retailers, 2011–2017. Findings: sophisticated investors traded profitably, "especially by targeting the upcoming reports of retailers with bad news". The data brought "more informed short-selling activity, less informed individual buying activity, and lower stock liquidity". The authors conclude unequal access "can increase information asymmetry … without immediately enhancing price discovery." — [Cambridge](https://www.cambridge.org/core/journals/journal-of-financial-and-quantitative-analysis/article/on-the-capital-market-consequences-of-big-data-evidence-from-outer-space/2F5F99D68D1F8940F61578F198D6C005); [Haas newsroom](https://newsroom.haas.berkeley.edu/how-hedge-funds-use-satellite-images-to-beat-wall-street-and-main-street/)
- **Kang, Stice-Lawrence & Wong (2021), "The Firm Next Door: Using Satellite Images to Study Local Information Advantage", JAR 59(2):713–750.** Car counts serve as a store-level performance measure. Local institutional investors adjust holdings on local store performance, and the trades are profitable. One summary puts it at ~9–14% holding change per 1 SD of local car counts. Note: this paper is about investors' local information. Manager disclosure is the topic of a separate Management Science paper, "Big Data Availability and Asymmetric Voluntary Disclosures"; authors and findings were not retrieved. — [RePEc](https://econpapers.repec.org/RePEc:bla:joares:v:59:y:2021:i:2:p:713-750); [Alpha Architect summary](https://alphaarchitect.com/2021/05/24/can-big-data-lead-to-big-alpha-the-case-of-satellite-imagery/); [MS paper refs](https://pubsonline.informs.org/doi/references/10.1287/mnsc.2023.00816)
- **Container-port imagery predicting world stock returns:** Yu, Hao, Wu & Zhao (2023), "Eye in outer space…", Humanities & Social Sciences Communications. OpenAlex: 17. Not read in detail. — [DOI](https://doi.org/10.1057/s41599-023-01891-9)
- **Crop greenness -> USDA surprise -> corn futures.** Piette (2019, NCCC-134) built a MODIS NDVI signal. It is "significantly correlated with the market reactions" to USDA corn yield reports, and the "market rationally reacts to the NASS early yield forecasts". — [AgEcon Search](https://ageconsearch.umn.edu/record/309635); [HAL](https://hal.archives-ouvertes.fr/hal-02149355). An Illinois satellite + climate system averaged 12.75 bu/ac error in June against WASDE's 17.66 (2010–2016). By August the gap shrank to 4.37 vs 5.63. — [EurekAlert](https://www.eurekalert.org/news-releases/832815). USDA projections move corn futures; the effect varies by month, neutral in July and 3.56% toward harvest price in September. — [USDA ERS ERR-293](https://ers.usda.gov/media/8964/err-293.pdf?v=46240)
- **SpaceKnow China Satellite Manufacturing Index:** built from imagery of thousands of industrial sites. It fell below 50 in Oct 2018 for the first time since mid-2017. — [Bloomberg 2018](https://www.bloomberg.com/news/articles/2018-10-31/satellites-show-china-manufacturing-output-contracted-in-october). I found no published validation against Caixin or official PMI, and no confirmation of whether the index still runs.

**Macro chains**
- **Henderson, Storeygard & Weil (2012), "Measuring Economic Growth from Outer Space", AER 102(2).** OpenAlex: 3,231 (plus 166 for the 2009 NBER version). — [DOI](https://doi.org/10.1257/aer.102.2.994)
- **Donaldson & Storeygard (2016), "The View from Above", JEP 30(4).** OpenAlex: 846. — [DOI](https://doi.org/10.1257/jep.30.4.171)
- **Jean et al. (2016), satellite + ML poverty prediction, Science.** OpenAlex: 2,111. — [DOI](https://doi.org/10.1126/science.aaf7894)
- **Gibson et al. (2020), "Which night lights data should we use in economics, and where?", J. Dev. Econ.** OpenAlex: 499. **Gibson et al. (2020), "Night lights in economics: sources and uses", J. Econ. Surveys.** OpenAlex: 230. — [JDE DOI](https://doi.org/10.1016/j.jdeveco.2020.102602); [JoES DOI](https://doi.org/10.1111/joes.12387)
- Gibson & Boe-Gibson (Indonesia): "DMSP data are not a suitable proxy for GDP outside of cities." In urban areas the lights–GDP relationship is "twice as noisy using DMSP as using VIIRS". Across 399 rural units, real GDP and DMSP lights are significantly *negatively* related. In US counties, changes in agricultural GDP show no relationship with changes in lights. — [Waikato WP 19/11](https://repec.its.waikato.ac.nz/wai/econwp/1911_Gibson_Olivia_BoeGibson.pdf); [MPRA 97582](https://mpra.ub.uni-muenchen.de/97582/1/MPRA_paper_97582.pdf). Open problem, quoted: "it remains an open question as to whether rural economic activity is also hard to proxy with daytime imagery." — [IARIW 2025 draft](https://iariw.org/wp-content/uploads/2025/09/Microsoft-Word-IARIW_Hanoi_Gibson.docx.pdf)
- **Bluhm & Krause (2022), "Top lights: Bright cities and their contribution to economic development", JDE.** OpenAlex: 131. Corrects top-coding in bright city cores. — [DOI](https://doi.org/10.1016/j.jdeveco.2022.102880)
- **IMF PortWatch.** "Nowcasting Global Trade from Space" (Arslanalp, Choi, Kamali, Koepke et al., IMF WP/25/93). OpenAlex: 17. Monthly nowcasts of global maritime trade from AIS port calls; shipping is ~80% of world trade volume. — [IMF](https://www.imf.org/en/publications/wp/issues/2025/05/16/nowcasting-global-trade-from-space-566957). Follow-up WP/26/99 covers country-level nowcasts. The first validated countries are Brazil, Jamaica, Japan, Samoa and the US. — [IMF WP/26/99](https://www.imf.org/en/publications/wp/issues/2026/05/19/nowcasting-country-level-trade-estimates-using-imf-portwatch-576176/index.md). Known edge errors:
  - Netting: container ships load and unload in one call, so AIS draft shows only the net change. Volumes are understated, and a fix was needed for 83 ports.
  - Ships under 300 GT are excluded.
  - The tonnage -> value -> volume step depends on price deflators.
  - Sources: [WP/25/93 annex](https://www.imf.org/-/media/files/publications/wp/2025/english/wpiea2025093-print-pdf.pdf.md); [2023 Solomon Islands study](https://www.imf.org/-/media/files/publications/cr/2023/english/1slbea2023002.pdf.md)
- **IMF (2026), "Nowcasting Economic Growth with Machine Learning and Satellite Data", WP.** OpenAlex: 7. — [DOI](https://doi.org/10.5089/9798229037471.001)
- **Cement from satellites:** d'Aspremont, Ben Arous, Bricongne, Lietti (2024), "Satellites Turn 'Concrete'", SSRN. OpenAlex: 1. — [DOI](https://doi.org/10.2139/ssrn.4986361)

### Inferences
- The best-cited "success" in finance (Mukherjee et al.) is a market-microstructure result: satellite data reduces surprise at EIA announcements. It is not a tradeable edge for latecomers. Read against Katona et al., the alpha belonged to early subscribers and has decayed as coverage spread.
- None of the published chains stack more than two noisy inferential edges before they hit a hard ground truth. They calibrate each edge against an official series: EIA, NASS, customs, or company revenue.

### Gaps
- I did not find a peer-reviewed TROPOMI-NO2 -> China PMI or industrial-production nowcasting paper. Searches returned only general NO2 emissions work.
- Effect sizes in Mukherjee et al. and Katona et al. were not retrieved because of paywalls.
- I found no public accuracy audit of SpaceKnow SMI or of Orbital Insight's ±8% claim.
- Google Scholar and Semantic Scholar counts were not collected.

## Q2. Where chains break (quantitative)

### Takeaway
Chains break in four places:
1. Per-observation noise is far larger than the change you need to detect.
2. Revisit gaps and seasonal blind spots (clouds, winter) land exactly when the signal matters.
3. A faster official or commercial series already exists, so the market has priced it.
4. Relative indices cannot be turned into absolute levels.

### Cited Findings
- **Oil tanks, noise vs signal.** Orbital claimed ±8% accuracy on US storage levels. — [Fortune](https://fortune.com/2017/12/16/satellites-commodity-trading-world/). *Inference (my arithmetic):* US commercial crude stocks are roughly 400–450M bbl and typical weekly changes are a few million bbl (~0.5–1.5%). An 8% level error is therefore ~5–15x the weekly move. A time-differenced error can be smaller than the level error, but this is consistent with the failure described in the video.
- **Clouds as a failure mode.** The Mukherjee et al. design rests on cloudy weeks blinding the satellites. Cloud cover is a documented, recurring outage of the signal. — [HKUST brief](https://iems.ust.hk/publications/thought-leadership-briefs/mukherjee-eye-in-the-sky-private-satellite-government-data)
- **Already priced in / no improvement in price discovery.** Katona et al. find gains concentrated among sophisticated short sellers and no immediate improvement in price discovery. — [JFQA](https://www.cambridge.org/core/journals/journal-of-financial-and-quantitative-analysis/article/on-the-capital-market-consequences-of-big-data-evidence-from-outer-space/2F5F99D68D1F8940F61578F198D6C005). For crops, the market "rationally reacts" to NASS forecasts, and a satellite edge exists only versus early-season WASDE. Errors were 12.75 vs 17.66 bu/ac in June and 4.37 vs 5.63 by August. — [Piette](https://ageconsearch.umn.edu/record/309635); [EurekAlert](https://www.eurekalert.org/news-releases/832815)
- **TROPOMI NO2 at power plants, per-overpass noise.** Kuhlmann et al. (ACP 26:4405, 2026), 18 plants, US plants checked against EPA CAMPD CEMS:
  - Individual overpasses: reduced χ² of 10–20. Monthly values: χ² below 4.
  - Monthly r² of 0.51–0.84 for 4 US plants with strong seasonal cycles. Monthly bias of 8–64% (64% at Miami Fort, attributed to nearby sources).
  - Only 12–16% of valid estimates fall in winter. Valid overpasses run 38–170 per plant-year.
  - Weak plumes were undetectable (Miami Fort, ~2.3 kt/yr).
  - The authors state that "short-term changes are harder to resolve than seasonal ones".
  - — [ACP](https://acp.copernicus.org/articles/26/4405/2026/)
- **TROPOMI detectability.** About 400 kg NOx/h gives ~50% detection probability for US plants, ranging from <20% to >60% depending on viewing angle, fuel and wind (Huang & Wang, EGUsphere 2025-6008). — [preprint](https://egusphere.copernicus.org/preprints/2026/egusphere-2025-6008/egusphere-2025-6008-manuscript-version3.pdf)
- **Sentinel-2 trucks, relative vs absolute.**
  - Against 26 German stations on 390 dates: Pearson r = 0.82, RMSE 43.7.
  - Absolute counts were underestimated on 81% of dates.
  - Detection F1 averaged 0.74, from 0.36 in Kenya to 0.88 in Poland.
  - The authors: suitable "only … for approximating the relative truck traffic abundance". Satellite counts are inferior to stations in accuracy and temporal detail but superior in spatial coverage.
  - — Fisser et al. 2022, Remote Sensing 14:1595 (OpenAlex: 10). [MDPI](https://www.mdpi.com/2072-4292/14/7/1595); [Würzburg PDF](https://opus.bibliothek.uni-wuerzburg.de/files/26717/remotesensing-14-01595-v3.pdf); [ESA](https://www.esa.int/Applications/Observing_the_Earth/Monitoring_trucks_and_trade_from_space)
- **Structural mismatch (night lights).** Lights relate negatively to GDP where agriculture dominates, and DMSP blurs and top-codes. This is a proxy-validity break, not a noise break. — [Waikato WP](https://repec.its.waikato.ac.nz/wai/econwp/1911_Gibson_Olivia_BoeGibson.pdf)
- **AIS identification.** With two-way container trade there are two observables for three unknowns, so an assumption is needed. — [IMF WP/26/99](https://www.imf.org/-/media/files/publications/wp/2026/english/wpiea2026099-source-pdf.pdf.md)

### Inferences
- **Rule of thumb for surviving chains:**
  - The target change per decision period should be at least 3x the per-period error after aggregation.
  - Revisit time (Sentinel-2: 5 days, clear-sky effective often 10–30 days; TROPOMI: daily, but the valid-plume rate is ~10–45% of days per the 38–170/yr figure) should be well under the decision horizon.
  - No faster official or commercial series should exist.
- Chains that meet this rule are monthly or seasonal, physically large (reservoirs, snowpack, seasonal plant output), or sit where official data is slow or missing (developing-country coal, informal trade).
- **Error compounding:** if each edge has independent relative error σ_i, the end-to-end error is roughly √Σσ_i², but each R² multiplies. Three edges at r = 0.8 each give r ≈ 0.51 end-to-end (R² ≈ 0.26) unless the edges are calibrated jointly against the final ground truth. Treat this as an assumption-based illustration, not a sourced figure.

### Gaps
- No published quantitative decomposition of error per edge for the oil-tank chain was found.
- Exact Sentinel-2 clear-sky revisit statistics for the US were not retrieved.

## Q3. Proposed new multi-edge chains (free data tonight)

### Takeaway
The most defensible chain is **#1, reservoir or snow -> hydro -> gas burn -> Western power prices**. The signal is huge (drought halves California hydro share), slow (monthly), and checkable at every edge with free ground truth. **#2 (NO2 -> plant output)** works monthly, not daily. In the US it is redundant, so pitch it as "learn in the US, apply where there is no data." **#4 (PortWatch chokepoints)** is the strongest economically but rests on already-public IMF data. **#3 (trucks)** and **#5 (data centers)** are unconventional and riskier.

### Cited Findings (edge evidence)
- Drought scenario: California hydro falls to 8% of generation from 15% normally, gas generation rises 8%, and Western wholesale prices rise ~5% on average. — [EIA STEO supplement 2022](https://www.eia.gov/outlooks/steo/special/supplements/2022/2022_sp_02.pdf). When monthly hydro dips below its 10-year average, gas generation often rises above its own. — [EIA Today in Energy 18271](https://www.eia.gov/TODAYinEnergy/detail.php?id=18271)
- Water supply forecasts at The Dalles drove Mid-C forwards to records in 2021: June on-peak $63.25/MWh, July on-peak $145/MWh. The hydro price effect is seasonal, and gas sets the marginal price at peak. — [S&P Global 2021](https://www.spglobal.com/energy/en/news-research/latest-news/electric-power/060321-the-dalles-dam-water-forecast-continues-to-fall-driving-power-forwards-to-record-highs); [EIA](https://www.eia.gov/todayinEnergy/detail.php?id=6450)
- Snowpack-indexed hydropower risk contracts are studied in Hamilton, Characklis & Reed (2020), WRR. OpenAlex: 32. — [DOI](https://doi.org/10.1029/2020wr027212)
- The NO2 edge is monthly-valid and daily-noisy, and the US CAMPD gives a ground truth (see Q2). — [ACP 2026](https://acp.copernicus.org/articles/26/4405/2026/)
- The truck edge gives a relative index with r = 0.82 (see Q2). — [Fisser 2022](https://opus.bibliothek.uni-wuerzburg.de/files/26717/remotesensing-14-01595-v3.pdf)
- The AIS edge is validated by the IMF against official trade (see Q1). — [IMF WP/25/93](https://www.imf.org/en/publications/wp/issues/2025/05/16/nowcasting-global-trade-from-space-566957)

### Inferences (proposals; data-source availability is from my knowledge, verify tonight)

**Chain 1: Sentinel-2 reservoir surface area (+ MODIS snow cover) -> storage -> hydro generation -> gas burn -> CAISO/Mid-C price**
- **Edges:**
  - E1: NDWI water area -> storage (via an area–elevation–storage curve).
  - E2: storage plus snow-covered area -> monthly hydro MWh.
  - E3: hydro deficit -> gas-fired MWh (substitution).
  - E4: gas MWh -> CAISO day-ahead price or implied heat-rate spread.
- **Ground truth:**
  - CDEC daily storage for Shasta, Oroville and others.
  - EIA-930 hourly generation by fuel (CISO, BPAT).
  - CAISO OASIS LMPs.
  - EIA Henry Hub.
- **Signal vs error:** E1 should be very tight for steep-walled reservoirs, since storage swings tens of percent seasonally while the area error is a few percent. E2 and E3 are backed by EIA (hydro share 15% -> 8%). E4 is weakest because gas prices dominate, so model the spark spread, not the raw price.
- **Priced in?** Yes at the market level. Mid-C forwards already react to NWRFC water forecasts. The defensible claim is nowcasting physical gas burn weeks before EIA monthly data. Pitch "beat the official lag," not alpha.
- **Kill test (1–2 h):** Sentinel-2 NDWI area for Oroville, 2019–2025, vs CDEC storage. If r < 0.9, stop.
- **Chalk:**
  - GPU function for cloud masking and water segmentation over the STAC archive.
  - Feature pipeline keyed by reservoir/basin with point-in-time joins to EIA-930 and CAISO, so there is no lookahead.
  - Sandbox for the backtest.

**Chain 2: TROPOMI NO2 plume -> plant NOx -> generation -> coal/gas burn -> fuel demand (transfer to data-poor grids)**
- **Edges:**
  - E1: plume -> NOx emission (cross-sectional flux method).
  - E2: NOx -> MWh (plant-specific emission factor learned from CAMPD).
  - E3: MWh -> fuel burn (heat rate).
  - E4: aggregate -> monthly fuel demand (e.g., India coal-plant burn vs ministry monthly reports or coal-import AIS).
- **Signal vs error:** daily fails (χ² 10–20). Monthly holds (r² 0.51–0.84) only for large, isolated plants. Only 12–16% of valid retrievals fall in winter, which hurts winter gas-demand use.
- **Honest:** in the US, EIA-930 already publishes hourly generation by fuel almost in real time, so this chain is redundant there. Use the US only as the labelled training set.
- **Kill test:** monthly TROPOMI flux vs CAMPD NOx for ~15 large isolated US coal plants, one year. Require r² > 0.5.
- **Chalk:** GPU batch plume inversion. Feature pipeline per plant (wind from ERA5/GFS joined point-in-time).

**Chain 3: Sentinel-2 moving-truck "rainbow" detections -> corridor truck index -> regional freight activity -> diesel demand / freight index**
- **Edges:**
  - E1: detection (F1 0.74).
  - E2: relative corridor index (r = 0.82 vs counters, absolute undercount).
  - E3: corridor index -> freight volume. Ground truth: Caltrans PeMS truck counts or FHWA Traffic Volume Trends.
  - E4: freight -> EIA weekly distillate product supplied or ATA tonnage.
- **Signal vs error:** E4 is likely fatal at weekly horizon. Weekly distillate supplied is itself noisy, and the satellite gives ~1 clear image per corridor per 1–3 weeks. Viable only as a monthly regional index or around shocks (port strikes, border closures).
- **Kill test:** the E2 replication on 5 US corridors vs PeMS. If r < 0.6, stop.
- **Chalk:** GPU detection model (the Fisser method is spectral-rule based and runs cheaply on CPU; add a small CNN on GPU).

**Chain 4: AIS (PortWatch daily chokepoint transits and port calls) -> route diversion (Suez/Panama vs Cape) -> ton-miles and bunker burn -> freight rates / bunker sales / import lags**
- **Edges:**
  - E1: transit counts (directly observed).
  - E2: diversion -> extra ton-miles (route geometry).
  - E3: ton-miles -> fuel burn (speed^3 rule of thumb; Psaraftis 2019 on speed vs bunker levy, OpenAlex 86, [DOI](https://doi.org/10.3390/su11082249)).
  - E4: -> Singapore MPA monthly bunker sales, or Census monthly imports with lag.
- **Signal vs error:** diversion shocks are large, but the event is public and priced. The unconventional angle is predicting US Census import timing at the HS-chapter level from PortWatch, since IMF validated the US.
- **Kill test:** PortWatch US port-call tonnage vs Census monthly vessel import weight, 2023–2025.
- **Chalk:** feature pipelines (port × day), sandbox backtests.

**Chain 5 (unconventional): Sentinel-2 land-cover change at hyperscale campuses -> built MW -> utility large-load growth -> regional load forecast / capacity price**
- **Edges:**
  - E1: bare-soil -> roof-area change detection.
  - E2: roof area -> MW (density assumption; weak, needs a labelled set from announced projects).
  - E3: MW -> grid load. Ground truth: ERCOT large-load interconnection reports, EIA-930 balancing-authority demand trend.
  - E4: -> PJM/ERCOT capacity or forward prices.
- **Signal vs error:** E2 and E3 lags are 1–3 years, and E4 is priced via public interconnection queues. Value lies in detecting projects not in queues. This chain has no citation for E2; flag it as speculative.
- **Kill test:** detect 10 known Northern Virginia or Abilene campuses and compare construction start dates to press dates.

**Benchmark (known/priced in, useful as a sanity demo):** NDVI -> county yield -> NASS -> corn futures. Edge exists only early season (see Q2).

### Gaps
- Not verified tonight:
  - Microsoft Planetary Computer still hosts Sentinel-2 L2A and Sentinel-5P without an account.
  - The PortWatch download API.
  - CAISO OASIS rate limits.
  - PeMS registration time.
- No citation was found for the roof-area -> MW edge (Chain 5), and no peer-reviewed reservoir-NDWI-to-hydro-generation-to-price end-to-end study was found (Chain 1 is assembled from separately backed edges).
- The Chinese NO2/PMI satellite nowcasting literature was not located.
