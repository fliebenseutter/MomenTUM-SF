# Read the radar's mistake as a speedometer

**Bottom line.** The merged project that best fits the team is **"Speed Is the Error"**. It is a ship-integrity chain that turns the biggest admitted weakness of the most-cited dark-vessel paper into its main signal. Paolo et al. 2024 (Nature, ~360 citations) concede that radar detections and AIS (the transponder signal ships broadcast) cannot be matched cleanly, because "the timestamp of the SAR images and AIS records do not coincide, and a single AIS message can potentially match to several vessels" ([PMC10764273](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10764273/)). Part of that mismatch is physics rather than noise. Sentinel-1 radar draws a moving ship displaced along the flight direction by roughly **110 m for every 1 m/s** of speed toward or away from the radar [SPEC, also noted in rhat27's lane B]. Our plan measures that displacement, uses it to fix the matching, and flags ships whose transponder story disagrees with what the radar sees. Sentinel-2 colour-fringe speed ("Rainbow Ghosts") becomes the daytime cross-check that gives heading, no longer the main measurement. The project combines open items from **Paolo 2024, Welch 2022, MSOA 2022, the 2023 Sentinel-1 ship-velocity paper, xView3, Binet 2022, Burke 2021 and Proctor 2023**. The two alternates are **"Nile Ledger through the clouds"** (GERD plus Lake Nasser storage, which carries the safest signal) and **"On or off today?"** (plant operating state from TROPOMI NO₂, an honest detectability map). Across all four candidate directions, the evidence says chains ending in a market price break on "already priced in" or "a faster official series exists". So all three picks end in an operational or societal decision, not a trade. This is a discussion document, and **the team decides**. Build window is about 15 h, cutoff **Dec 6 2026, 13:00 PT (confirm on site)**. Labels: **[SPEC]** marks our own estimate or arithmetic, **(unverified)** marks claims not checked this session, FT means full text read, ABS means abstract only.

## Seven rules decide whether a chain survives

The finance literature shows where the oil-tank chain broke. Orbital Insight claimed **±8% accuracy** on US crude storage ([Fortune](https://fortune.com/2017/12/16/satellites-commodity-trading-world/)). US commercial stocks are about 400–450 M bbl and typical weekly changes are 0.5–1.5%, so the level error is about **5–15x the weekly change** [SPEC arithmetic]. Even where satellite oil data worked, it mainly reduced surprise at EIA (US Energy Information Administration) release time ([Mukherjee et al., JFE 2021](https://iems.ust.hk/publications/thought-leadership-briefs/mukherjee-eye-in-the-sky-private-satellite-government-data)). Parking-lot data profited early short-sellers "without immediately enhancing price discovery" ([Katona et al., JFQA](https://www.cambridge.org/core/journals/journal-of-financial-and-quantitative-analysis/article/on-the-capital-market-consequences-of-big-data-evidence-from-outer-space/2F5F99D68D1F8940F61578F198D6C005)). Downstream, Proctor, Carleton & Sum found that in regressions on remotely sensed variables **more than three-quarters of 95% confidence intervals miss the true coefficient**, driven by differential measurement error ([NBER w30861](https://nber.org/papers/w30861), search-summary level). Burke et al. list "evaluate the actual application", "measuring changes over time" and "optical + radar" fusion among their nine open directions ([NBER w27879](https://www.nber.org/system/files/working_papers/w27879/w27879.pdf), FT).

The notes distil this into rules:

1. **The change that matters in one decision period must be at least ~3x the aggregated error** [SPEC heuristic].
2. **There must be several revisits per decision period.** TROPOMI's valid-plume rate is only 38–170 overpasses per plant-year ([Kuhlmann 2026](https://acp.copernicus.org/articles/26/4405/2026/)), and clear-sky Sentinel-2 often means 10–30 days between usable images (unverified).
3. **There must be no faster official series.** EIA-930 hourly generation makes US plant-output chains redundant, and AIS itself is now an IMF trade-nowcast input ([IMF WP/25/93](https://www.imf.org/en/publications/wp/issues/2025/05/16/nowcasting-global-trade-from-space-566957)).
4. **Show per-edge uncertainty in the demo:** signal as between-unit variance, error as imputation variance, and kill any edge with SNR < 1 (society notes).
5. **Errors multiply.** Three edges at r = 0.8 give about r ≈ 0.51 end to end unless they are calibrated jointly [SPEC illustration], and no published chain stacks more than two noisy edges before reaching hard ground truth.
6. **Prefer step or event signals and a built-in null control**, such as moored ships or plants with known output.
7. **The physical observation stays separate from any claim about motive.** Welch et al. are explicit that they are "unable to confirm which disabling events are illegal" ([PMC9629714](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9629714/)).

## Recommended: "Speed Is the Error" turns a matching bug into a measurement

**Reveal sentence.** "Radar draws every moving ship in the wrong place, displaced by exactly its speed. We read that error as a speedometer, use it to match each radar blip to its transponder, and hand a coast guard the short list of ships whose broadcast story doesn't fit the physics."

**Future-work items merged.**
- Paolo 2024 says SAR and AIS timestamps don't coincide and one AIS message can match several vessels. It also says recall drops when vessels are under 1 km apart, and leaves missing small vessels as explicit "future work".
- MSOA 2022 notes that "traditional methods for target association are not suitable… due to the time lag phenomenon of Sentinel-2 data", and was tested only at Long Beach ([DOI](https://doi.org/10.1109/tgrs.2022.3227938), ABS).
- The RSE 2023 Sentinel-1 velocity paper reaches 1.1 m/s accuracy but fails within 2.5° of the satellite's flight direction ([DOI](https://doi.org/10.1016/j.rse.2023.113492), ABS).
- xView3 names "auxiliary modalities" as future work ([arXiv 2206.00897](https://arxiv.org/abs/2206.00897), FT).
- Welch 2022 has the motive gap and suggests using such systems to "position at-sea or airborne enforcement".
- Binet 2022 refined Sentinel-2 band delays ([PDF](https://isprs-annals.copernicus.org/articles/V-1-2022/57/2022/isprs-annals-V-1-2022-57-2022.pdf), FT).
- Burke #2/#4/#6 and Proctor's error propagation shape the evaluation.

Novelty is **unverified**: Doppler offset (the shift caused by a moving target) is known physics. What appears new is using it at scale as an AIS consistency check and a matching fix. DTU's OpenOceanWatch colour-codes detections against AIS but does not test kinematics ([DTU](https://www.dtu.dk/english/newsarchive/2026/06/free-tool-reveals-hidden-ships-in-danish-waters)).

| Edge | Evidence | Signal vs error | Verdict |
|---|---|---|---|
| E1 Sentinel-1 radar amplitude → ship detections | Paolo 2024 misses most ships under 15 m and excludes the 1 km nearest shore | Large hulls are bright against sea clutter; small fishing boats are lost | **Survives** for ships over ~50 m [SPEC]; **breaks** under 15 m |
| E2 detection offset from the AIS-predicted spot → radial speed (toward or away from the radar) | ~110 m per m/s [SPEC: slant range ~800–950 km ÷ satellite speed ~7.6 km/s]; RSE 2023: 1.1 m/s | 3 m/s radial gives ~330 m of offset, against ~20–40 m combined error from centroid, geolocation and AIS interpolation [SPEC], so SNR ≈ 8–15. Ships heading within ~2.5° of the flight direction show no offset | **Survives** (strongest edge) |
| E2b daytime Sentinel-2 colour-band lag → 2D velocity | Heiselberg 2021: within-band scatter gives **~4 m/s** uncertainty, "comparable to ship speeds" ([DOI](https://doi.org/10.3390/rs13153016)); rhat27 pilot: **4 of 11** candidates clean | ~0.6 px shift at 12 kn against 0.1–0.3 px centroid noise [SPEC]. Binet's 0.28% delay error is irrelevant next to this | **Marginal**: use for heading and fast ships only |
| E3 Doppler-corrected AIS interpolated to sensing time → match | Paolo's ambiguity; CFAR (constant false-alarm rate detector) window of 600 m | Correction should shrink match residuals from hundreds of metres to tens [SPEC] | **Survives** in shipping lanes; **marginal** in anchorages |
| E4 per-ship consistency score \|Δ\|/σ → matched / kinematic mismatch / unmatched-moving | Welch filters reception gaps conservatively; xView3 uses confidence tiers | **Error compounds here.** AIS reception gaps, wrong association, turbines and platforms all create false flags. True liars are rare, so precision may be low [SPEC] | **Marginal**: calibrate by injecting synthetic offsets into honest tracks |
| E5 → review or patrol queue | Welch's proposed use | Ranking is robust even when absolute precision is not | **Survives as triage** |
| (motive: spoofing, sanctions) | Welch "unable to confirm" | No ground truth | **Breaks**: never claimed |

The chain passes the rules. The decision runs per pass, so revisit time is not binding. A faster official series does not exist because the product is a check *on* AIS. The null control comes free: moored ships must read zero, and honest AIS ships give the noise floor.

**Data path tonight.**
- Sentinel-1 GRD/RTC on Planetary Computer (anonymous SAS token; rhat27 verified Nov 2026 S1C scenes over the Danish straits).
- Danish AIS from the DMA anonymous S3 (file to 2026-12-02 verified, ~630 MB/day).
- NOAA MarineCadastre for US waters (latest posted year **unverified**).
- Sentinel-2 L1C/L2A from Earth Search for E2b.
- Pretrained xView3/Paolo detector code is public (per rhat27).
- From scene metadata we need sensing time, look direction and an approximate R/V (slant range ÷ satellite speed); per-pixel R/V from annotation XML is the stretch.
- Pitch in US waters and validate in Danish waters, where OpenOceanWatch already does detection.

**Smallest kill test (go/no-go by hour 4).** Take one scene over a busy lane with same-day AIS. Measure azimuth offset against AIS-predicted radial speed for 30 or more ships over 100 m. **Go** if the fitted slope is within ~15% of the geometric R/V, scatter is under ~60 m (about 0.5 m/s), and moored ships read near zero [SPEC thresholds]. **No-go** means keeping Doppler only as a widened match tolerance, a detection-vs-AIS map (lower novelty), or pivoting to Alternate A.

**Chalk's role.**
- A `@chalkcompute.function` per scene does windowed COG reads and fans out with `.defer()`/`gather()`. **`concurrency=` must be set, because the default is 1** ([limits](https://docs.chalk.ai/docs/functions/rate-and-concurrency-limits.md)).
- A GPU function runs batched CNN detection plus sub-pixel chip registration.
- The feature pipeline does a **point-in-time AIS as-of join** at sensing time, so the backtest cannot leak future pings.
- An offline backfill over a month of scenes builds the noise-floor distribution and the synthetic-injection recall curve.
- `@features Detection/Ship` serve `radial_velocity`, `match_residual_sigma` and `flag_tier`.

**Demo moment.** Click a ship. The radar blip sits 300 m off its own AIS track. Drag a "speed" slider and the predicted ghost slides onto the blip. Then switch to the queue of ships whose ghosts never land, each with a per-edge SNR bar.

**Fallback.** Sentinel-2 band-lag on fast ferries and aircraft (vs ADS-B, the aircraft transponder signal; access **unverified**), or plain detection-vs-AIS in US waters.

## Alternate A: "Nile Ledger through the clouds" carries the safest signal

**Reveal sentence.** "In the rainy months when optical satellites are blind, radar weighs the water Ethiopia's GERD holds back, and we close the Nile ledger down to Lake Nasser with honest error bars, for a basin where no one publishes the numbers."

**Merged future work.**
- Busker 2019 wants Sentinel-1/2 added to GSW and notes that water levels exist only "along mission-dependent ground tracks". It says extrapolated hypsometry (the area-to-volume curve) should be used "with caution" and names Africa coverage a limitation ([HESS](https://hess.copernicus.org/articles/23/669/2019/hess-23-669-2019.html), FT).
- Gao 2012 covers only reservoirs under altimeter tracks ([DOI](https://doi.org/10.1029/2012WR012063), ABS).
- Rodell 2018 cannot separate diversions, withdrawals and evaporation ([PMC6077847](https://pmc.ncbi.nlm.nih.gov/articles/PMC6077847/), FT).
- Zhao 2022 finds reservoirs produce 16% of lake evaporation and that share is growing fastest ([PMC9240014](https://pmc.ncbi.nlm.nih.gov/articles/PMC9240014/), FT).
- Fisher 2023 pairs SWOT with evaporation estimates ([PMC10199918](https://pmc.ncbi.nlm.nih.gov/articles/PMC10199918/), FT).
- Tellman 2021's cloud-free selection gap is the case for radar ([DOI](https://doi.org/10.1038/s41586-021-03695-w), ABS).

**Chain.** S1 backscatter → GERD water mask → pre-flood Copernicus DEM hypsometry → volume → seasonal withheld volume, plus Lake Nasser storage and evaporation → downstream availability → seasonal planning (Egypt/Sudan, negotiators).
- The mask edge **survives**: fill steps of several km³ are large (earlier round).
- Hypsometry is **marginal**: rhat27 measured a 2–4 m (3–6 km³) threshold sensitivity at 80 m pixels, and it must fall below ~2 m at full resolution. SWOT gives an external check at ~6 cm WSE (water-surface elevation) RMSE ([HESS 30:6443](https://hess.copernicus.org/articles/30/6443/2026/hess-30-6443-2026.pdf)).
- The evaporation edge **breaks at short horizons**: Fisher reports instantaneous RMSE of 38% of the mean, and at Lake Mead the 21-day evaporation signal is only ~1.5x storage noise [SPEC].
- Daily release disputes (~0.17 km³/day) **break**.

At a seasonal decision cadence the chain survives. No official series exists, which satisfies rule three.

- **Data:** S1, S2 and Copernicus DEM are anonymous. DAHITI and SWOT need free logins (not created).
- **Kill test (hour 2):** full-resolution extent→level against DAHITI or SWOT; **go if level RMSE < 2 m**.
- **Chalk:** per-scene GPU water segmentation fanned out over the archive, hypsometry features, point-in-time ledger.
- **Demo:** a monthly ledger bar (GERD up, Nasser down, evaporation band) with error whiskers that stay narrower than the bars.
- **Fallback:** storage-only for GERD.
- **Risk:** prior art on GERD extent-to-volume ([EGU26-8732](https://meetingorganizer.copernicus.org/EGU26/EGU26-8732.html)) and geopolitics. Report observed volume and never attribute intent.

## Alternate B: "On or off today?" is honest about where emissions chains die

**Reveal sentence.** "From one 13:30 overpass we can say whether a power plant was burning, and we show exactly how often we're wrong, then show where that meter goes blind, including AI's gas turbines."

**Merged future work.**
- Kuhlmann 2026 says short-term variability "remains more difficult". Its future item (3) asks for quality filtering that keeps cases below the detection limit, and it calls for extension to industrial facilities.
- Cusworth 2021 finds 26% persistence and argues for frequent monitoring ([DOI](https://doi.org/10.1021/acs.estlett.1c00173), ABS).
- Jacob 2022 says "lack of precise wind speed information is a major source of error" ([ACP](https://acp.copernicus.org/articles/22/9617/2022/), partial FT).
- Beirle 2019 shows its method needs long-term means and gives 42–65% per-source error ([PMC6853767](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC6853767/fullTextXML), FT).
- Lauvaux 2022 insists "attribution to specific facilities… remains critical" ([arXiv](https://arxiv.org/abs/2105.06387)).
- Prithvi-EO-2.0 admits users cannot tell whether models suit a use case ([arXiv 2412.02732](https://arxiv.org/abs/2412.02732), FT).
- AlphaEarth publishes annual layers only and has no emissions evaluation ([arXiv 2507.22291](https://arxiv.org/abs/2507.22291), FT).

**Chain.** TROPOMI NO₂ swath → wind-rotated plume (ERA5) → P(on) → load class → monthly capacity factor → flag plants without hourly CEMS emissions data. Optionally, Prithvi monthly embeddings date when a site was built.
- The per-overpass edge is **marginal, binary only**: reduced χ² is 10–20 per overpass against <4 monthly (Kuhlmann). Detection is **50% at ~400 kg NOx/h** ([Huang & Wang](https://egusphere.copernicus.org/preprints/2026/egusphere-2025-6008/egusphere-2025-6008.pdf), preprint).
- The capacity-factor edge is **marginal**, because only 12–16% of valid estimates fall in winter.
- The target edge **breaks**: Colossus-style turbines at ~124–207 kg/h [SPEC from [Space.com](https://www.space.com/astronomy/earth/air-quality-analysis-reveals-minimal-changes-after-xai-data-center-opens-in-pollution-burdened-memphis-neighborhood) tonnage] sit below the limit.
- In the US, hourly CEMS data already exists, so rule three is violated wherever the meter works.

- **Data:** TROPOMI (CDSE or GES DISC login), ERA5, EPA CAMPD (free key).
- **Kill test (hour 3):** 10 isolated CEMS plants; **kill if balanced accuracy is below 0.75**.
- **Chalk:** GPU classifier on tens of thousands of plant-day patches, point-in-time TROPOMI×ERA5×CEMS joins, fan-out L2 extraction.
- **Demo:** calibration scatter with the detectability band shaded, and the data-center dot honestly inside it.
- **Fallback:** a calibrated "detectability map" for US plants.

## Earlier finalists: one reinforced, three demoted

- **Rainbow Ghosts is reinforced and re-weighted.** Two scans converged on the kinematic AIS check. The new per-edge reading shows that single-image Sentinel-2 speed is the marginal link, while Sentinel-1 Doppler, previously a "second-act stretch", carries the signal.
- **rhat27's dark vessels × AIS becomes the backbone.** His note that the Doppler shift "must be corrected or matching fails" is exactly the edge we promote to the measurement. His Danish focus drops to validation because of OpenOceanWatch.
- **The Sentinel-2 truck speed camera is largely replaced.** A continental European vehicle-speed dataset was released in Oct 2026 ([Adamiak et al.](https://arxiv.org/abs/2608.22116)), Kayrros auto-labelled vehicles from the S2A/S2C tandem ([ISPRS 2026](https://isprs-annals.copernicus.org/articles/XI-3-2026/43/2026/isprs-annals-XI-3-2026-43-2026.pdf)), and freight-to-market edges fail at weekly horizons.
- **rhat27's GERD is reinforced** as Alternate A, extended with Lake Nasser and evaporation, and his 2–4 m threshold error becomes the kill test.
- **Dam Heartbeat is demoted.** Its millimetre "precursor" edge is exactly where Lanari et al. showed processing artefacts match the claimed signal ("nothing of the pre-collapse large displacements… appears in our results", [Remote Sens. 2020](https://api.openalex.org/works/doi:10.3390/rs12244011)), and EGMS access is still unverified.
- **Exhaust of AI survives only inside Alternate B**, as the honest blind spot on a calibrated meter.

## Highly cited papers used

OpenAlex counts were pulled 2026-12-05; Google Scholar typically runs 1.2–2x higher. "Read" is FT (full text or relevant sections), ABS (abstract/highlights) or none.

| Paper | Cites | Read | Key open item (one line) |
|---|---|---|---|
| Ferretti 2001, Permanent scatterers ([DOI](https://doi.org/10.1109/36.898661)) | ~6,200 | none | Not seen; PS density outside cities (inferred from SqueeSAR) |
| Pekel 2016, Global surface water ([DOI](https://doi.org/10.1038/nature20584)) | ~6,320 | none | Basis of GSW; not quoted |
| Henderson 2012, Growth from space ([DOI](https://doi.org/10.1257/aer.102.2.994)) | 3,231 | none | Lights fail for rural/agricultural output (Gibson follow-ups) |
| Rodell 2018, Freshwater trends ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC6077847/)) | ~2,520 | FT | Attribution needs auxiliary data; evaporation vs withdrawal unseparated |
| Jean 2016, Poverty from imagery ([DOI](https://doi.org/10.1126/science.aaf7894)) | 2,111 | ABS | No explicit future work in abstract |
| Tellman 2021, Flood exposure ([DOI](https://doi.org/10.1038/s41586-021-03695-w)) | 1,872 | ABS | Cloud-free MODIS selection under-samples cloudy floods |
| Kroodsma 2018, Fisheries footprint ([DOI](https://doi.org/10.1126/science.aao5646)) | ~1,334 | none | Limitations not seen |
| SatMAE 2022 ([arXiv](https://arxiv.org/abs/2207.08051)) | 981 | FT | Temporal/spectral tokens strain compute |
| Biancamaria 2016, SWOT ([DOI](https://doi.org/10.1007/s10712-015-9346-y)) | ~715 | none | Spec only (~20 cm storage, ≥250 m lakes) |
| AlphaEarth 2025 ([arXiv](https://arxiv.org/abs/2507.22291)) | 689 | FT | Annual layers only; no emissions evaluation |
| Burke 2021, Using satellites for sustainable development ([NBER](https://www.nber.org/papers/w27879)) | 638 | FT | Temporal ground truth; evaluate on the decision |
| Jacob 2022, Methane review ([ACP](https://acp.copernicus.org/articles/22/9617/2022/)) | 565 | partial | Wind error dominates; intermittency |
| Lauvaux 2022, Ultra-emitters ([arXiv](https://arxiv.org/abs/2105.06387)) | 512 | FT (preprint) | Facility attribution "remains critical" |
| Gao 2012, Reservoir storage ([DOI](https://doi.org/10.1029/2012WR012063)) | ~510 | ABS | Only reservoirs under altimeter tracks |
| Prithvi 2023 ([arXiv](https://arxiv.org/abs/2310.18660)) | 487 | FT | Unused bands, <10 m imagery untested |
| Prithvi-EO-2.0 ([arXiv](https://arxiv.org/abs/2412.02732)) | 441 | FT | Weak multi-temporality; suitability unvalidated |
| Busker 2019, Lake volumes ([HESS](https://hess.copernicus.org/articles/23/669/2019/hess-23-669-2019.html)) | ~434 | FT | Add S1/S2; hypsometry extrapolation; track limits |
| Kanjir 2018, Optical vessel review ([DOI](https://doi.org/10.1016/j.rse.2017.12.033)) | ~427 | ABS | "Very limited validation" |
| Beirle 2019, NOx from space ([PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC6853767/fullTextXML)) | 380 | FT | 42–65% per-source error; long-term means only |
| Paolo 2024, Industrial activity at sea ([PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10764273/)) | ~360 | FT | 10–20 m recall; SAR–AIS timing ambiguity |
| Cusworth 2021, Permian intermittency ([DOI](https://doi.org/10.1021/acs.estlett.1c00173)) | 308 | ABS | 26% persistence needs frequent revisits |
| Zhao 2022, Lake evaporation ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9240014/)) | ~300 | FT | Reservoir evaporation fastest-growing; no SWOT link |
| Frantz 2018, Fmask parallax ([DOI](https://doi.org/10.1016/j.rse.2018.04.046)) | 293 | ABS | Elevated clouds mimic moving objects |
| MOSAIKS 2021 ([PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC8292408/fullTextXML)) | 269 | FT | Stress tests; temporal mismatch |
| Milillo 2019, Morandi precursors ([DOI](https://doi.org/10.3390/rs11121403)) | ~216 | ABS | Precursors not reproduced by Lanari 2020 |
| Welch 2022, Unseen fishing vessels ([PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9629714/)) | 189 | FT | Cannot confirm motive or legality of AIS disabling |
| Ohenhen 2024, Disappearing cities ([Europe PMC](https://europepmc.org/article/PMC/PMC10917664)) | ~186 | FT | No NW-coast land-motion data; exposure within uncertainty |
| Castellazzi 2016, GRACE+InSAR ([DOI](https://doi.org/10.1111/gwat.12453)) | ~180 | ABS | Compressibility confounds volume inversion |
| xView3-SAR 2022 ([arXiv](https://arxiv.org/abs/2206.00897)) | ~93 | FT | Auxiliary modalities; dark targets unlabelled |
| Katona 2024, Big data from space ([JFQA](https://www.cambridge.org/core/journals/journal-of-financial-and-quantitative-analysis/article/on-the-capital-market-consequences-of-big-data-evidence-from-outer-space/2F5F99D68D1F8940F61578F198D6C005)) | 82 | ABS | No price-discovery gain; edge to early owners |
| Mukherjee 2021, Eye in the sky ([brief](https://iems.ust.hk/publications/thought-leadership-briefs/mukherjee-eye-in-the-sky-private-satellite-government-data)) | 76 | ABS | Clouds blind the signal; accuracy caveat |
| RSE 2023, S1 ship velocity ([DOI](https://doi.org/10.1016/j.rse.2023.113492)) | ~43 | ABS | Fails within 2.5° of flight direction |
| MSOA 2022, S2–AIS association ([DOI](https://doi.org/10.1109/tgrs.2022.3227938)) | ~33 | ABS | Time-lag association, Long Beach only |
| Binet 2022, S2 band delays ([PDF](https://isprs-annals.copernicus.org/articles/V-1-2022/57/2022/isprs-annals-V-1-2022-57-2022.pdf)) | ~31 | FT | Per-detector and yaw-latitude correction open |
| Kuhlmann 2026, 18-plant NOx ([ACP](https://acp.copernicus.org/articles/26/4405/2026/)) | new | quoted | Short-term variability; source clusters; industry extension |

Proctor, Carleton & Sum 2023 (count not retrieved, search summary only) underpins the measurement-error argument.

## Conclusion

The papers point to one pattern for the best open seam. A highly cited paper's admitted *nuisance*, such as SAR–AIS displacement, cloud gaps, or detection limits, is often a measurable physical quantity sitting next door. A chain survives when its first edge reads that quantity at high SNR and its last edge stops at a decision that tolerates ranking error, before it reaches motive or price. That inverts the oil-tank lesson. The question is not "how far can the signal travel?" but "at which edge does it stop, and can we prove it on screen?" A demo that shows the noise floor (moored ships, honest AIS tracks, CEMS plants) beside each edge's SNR answers judges, Burke's open directions and Proctor's warning at the same time.

## Decision questions for the team

1. Does "Speed Is the Error" beat the original Rainbow Ghosts framing for us, given that it moves the hero physics from colour fringes to radar?
2. Do we accept ending at an operational decision (a review queue, a seasonal water ledger) instead of a market prediction, given the "priced in" and "faster official series" evidence?
3. Who runs the Doppler slope kill test in hours 0–4, and what pre-agreed pivot follows a no-go: Alternate A, or detection-only matching?
4. US waters (judge appeal, AIS archive year unverified) or Danish waters (verified data, OpenOceanWatch overlap) as the primary demo region?
5. Who creates Earthdata, DAHITI and CDSE logins tonight so Alternates A and B stay live?
6. How much of the 15 h goes to the synthetic-injection calibration that makes E4 honest, versus UI polish?
7. How do we phrase flagged ships in the pitch so the observation never reads as an accusation?
