# Future-work chains: Sentinel-2 band-offset motion + free-satellite maritime monitoring

Method note: citation counts were pulled live on 2026-12-05 from the OpenAlex API (`api.openalex.org/works?search=`) and the Semantic Scholar Graph API (`citationCount`). Google Scholar was not queried; it typically runs 1.2–1.5x OpenAlex. "FT" means I read the full text: Europe PMC XML for the Science Advances/Nature papers, arXiv PDFs, and the ISPRS Annals PDFs. "ABS" means I saw only the abstract or highlights. MDPI, science.org and ScienceDirect returned 403 or HTML stubs to automated fetches, so Elvidge 2015, Heiselberg 2021, Frantz 2018 and Kanjir 2018 are ABS only. Kroodsma 2018 is paywalled and not in PMC, so I saw no abstract for it either.

## Q1. Highly cited papers and their own future-work and limitation statements

### Takeaway
Direction (a), band-offset or parallax motion, is a small-citation niche. The most-cited work in it is a cloud-parallax paper (Frantz 2018, about 290 citations). Moving-object papers sit at roughly 10–60 citations, but 2025–2026 brought a continental vehicle-speed dataset and an S2A/S2C tandem paper. Direction (b) is cited heavily (Kroodsma 2018 about 1,330; Paolo 2024 about 360; Kanjir 2018 about 430). Its own limitation statements cluster on four points: (1) small vessels of 10–20 m are missed; (2) the motive behind an AIS gap cannot be confirmed; (3) Sentinel-1 does not sample the open ocean; (4) association is hard when sensor time and AIS time differ.

### Cited Findings

**(b) Maritime, highly cited**
- **Kroodsma et al. 2018, "Tracking the global footprint of fisheries", Science 359:904.** Peer-reviewed. About 1,334 citations (OpenAlex); 1,007 (Semantic Scholar). Not read: paywalled, no PMC copy, no abstract returned by Semantic Scholar. Its limitation statements are a GAP. — [OpenAlex](https://api.openalex.org/works/doi:10.1126/science.aao5646), [DOI](https://doi.org/10.1126/science.aao5646)
- **Paolo et al. 2024, "Satellite mapping reveals extensive industrial activity at sea", Nature 625:85.** Peer-reviewed, FT. About 360 citations (OpenAlex); 255 (Semantic Scholar). Statements from the Methods subsection "Limitations of our study":
  - "Sentinel-1 does not sample most of the open ocean."
  - "We do not classify objects within 1 km of shore."
  - Sea ice is excluded because it creates false positives.
  - "we miss most vessels less than 15 m in length"; small-vessel detection "depends on wind speed and the state of the ocean"; vessel orientation relative to the radar matters.
  - "many industrial fishing vessels are between 10 and 20 m in length, and the recall of our model falls off quickly within these lengths… it may be possible to use methods similar to those in ref. 47 to estimate the number of missing vessels. **Future work can address this challenge.**"
  - "Algorithmic improvements can capture the first kilometre from shore and the inclusion of more SAR satellites…" (the sentence was truncated in my extract).
  - Matching section: "the timestamp of the SAR images and AIS records do not coincide, and a single AIS message can potentially match to several vessels."
  - CFAR detection uses a 600 m window, so recall drops when vessels are under 1 km apart.
  - [PMC10764273](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10764273/)
- **Kanjir, Greidanus & Oštir 2018, "Vessel detection and classification from spaceborne optical images: A literature survey", RSE 207:1.** Peer-reviewed review, ABS (highlights only). About 427 citations (OpenAlex); 330 (Semantic Scholar). Highlights: "Most published methods have very limited validation"; "automatic algorithms are still far from perfect." — [DOI](https://doi.org/10.1016/j.rse.2017.12.033)
- **Elvidge et al. 2015, "Automatic Boat Identification System for VIIRS Low Light Imaging Data", Remote Sensing 7:3020.** Peer-reviewed, ABS. About 244 citations (OpenAlex); 213 (Semantic Scholar).
  - Boats appear as spikes. Ionospheric energetic-particle hits must be discarded, and a sharpness index flags boats blurred by cloud.
  - Detection rate was 99.3% against an analyst-picked reference set, so validation was against analysts rather than independent truth.
  - Only lit boats are visible.
  - Follow-up: Elvidge et al. 2019 cross-matched detections to Indonesian VMS (about 87 citations). Neither paper's limitation section was read.
  - [DOI](https://doi.org/10.3390/rs70303020), [follow-up](https://doi.org/10.3390/rs11090995)
- **Welch et al. 2022, "Hot spots of unseen fishing vessels", Science Advances 8:eabq2109.** Peer-reviewed, FT. About 189 citations (OpenAlex); 136 (Semantic Scholar). Statements from Discussion and "Disabling case study":
  - "Although we are **unable to confirm which disabling events are illegal**, we have demonstrated strong links…"
  - "The legality of disabling events is often difficult to discern because policies on AIS usage vary by region, RFMO, flag state, and vessel size."
  - "there was also evidence that disabling may occur for legal activities"; "a variety of motivations are possible (e.g., avoiding competition and masking IUU activity…)". Drivers included hiding productive grounds (chlorophyll) and avoiding piracy.
  - Proposed use: "Such prediction systems could be used to position at-sea or airborne enforcement and surveillance."
  - The analysis used only "suspected disabling events… in which we have the most confidence", which means reception gaps were filtered out conservatively.
  - [PMC9629714](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9629714/)
- **Park et al. 2020, "Illuminating dark fishing fleets in North Korea", Science Advances 6:eabb1197.** Peer-reviewed, FT. About 184 citations (OpenAlex); 137 (Semantic Scholar). Fuses four sensors: AIS, VIIRS, Sentinel-1 and PlanetScope. Discussion statements:
  - "Individual technologies have distinct limitations but, when combined, can provide an informative picture" (details are in table S1, which I did not see).
  - "most techniques are easily transferable, such as matching AIS to vessel detections from freely available global satellite imagery or radar."
  - The vessels "are assumed to be owned and operated by Chinese interests", which is an interpretation, not an observation.
  - [PMC7455503](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7455503/)
- **Paolo, Lin, Gupta et al. 2022, xView3-SAR, NeurIPS Datasets & Benchmarks.** Peer-reviewed, FT via arXiv. About 93 citations (OpenAlex).
  - §5 "Conclusion & Future Work": "Advances in multi-scale representation learning, contextually aware models, resource-efficient computer vision, positive-unlabeled learning, and the use of auxiliary modalities, represent compelling areas for future work."
  - Labeling section: "it is often the case that a fishing vessel cannot be distinguished from a non-fishing vessel by visual inspection." Labels relying solely on AIS miss dark targets.
  - [arXiv 2206.00897](https://arxiv.org/abs/2206.00897)
- **Pelich et al. 2019, Remote Sensing 11:1078 (Sentinel-1 + AIS at scale).** About 79 citations. **Kurekin et al. 2019, Remote Sensing 11:293 (illegal fishing in Ghana, EO + AIS).** About 150 citations. Not read (MDPI blocked). — [Pelich](https://doi.org/10.3390/rs11091078), [Kurekin](https://doi.org/10.3390/rs11030293)

**(a) Band-offset / parallax motion**
- **Frantz et al. 2018, "Improvement of the Fmask algorithm for Sentinel-2 images… parallax effects", RSE 215:471.** Peer-reviewed, ABS. About 293 citations (OpenAlex); 255 (Semantic Scholar). This is the most-cited Sentinel-2 parallax paper. Its Cloud Displacement Index uses the parallax between NIR bands B7, B8 and B8A to separate elevated clouds from bright ground. Relevance: any elevated object, including aircraft and clouds, produces the same band offset that moving objects do, so this is the main confounder. — [DOI](https://doi.org/10.1016/j.rse.2018.04.046)
- **Kääb & Leprince 2014, "Motion detection using near-simultaneous satellite acquisitions", RSE 154:164.** Peer-reviewed. About 57 citations (OpenAlex). Green open-access copy at [duo.uio.no](https://hdl.handle.net/10852/41895), but my PDF fetch failed, so not read. It is the conceptual ancestor that the 2026 vehicle-speed dataset cites. — [DOI](https://doi.org/10.1016/j.rse.2014.08.015)
- **Heiselberg 2019, Sensors 19:2873.** Already known from the prior round. About 35 citations. Its most-cited follow-ups were found with OpenAlex `cites:` (next two entries). — [OpenAlex citing list](https://api.openalex.org/works?filter=cites:W2954136790&sort=cited_by_count:desc)
- **Ship velocity estimation in SAR images using multitask deep learning, RSE 2023 (Heiselberg group).** Peer-reviewed, ABS. About 43 citations. Uses a 30,000-chip Sentinel-1 dataset annotated with AIS. Speed accuracy is 1.1 m/s. Stated limitation: "The offset disappears near the azimuth direction… reliable except for ships sailing within 2.5 degrees of the azimuth direction." — [DOI](https://doi.org/10.1016/j.rse.2023.113492)
- **"Moving Ship Optimal Association for Maritime Surveillance: Fusing AIS and Sentinel-2 Data" (MSOA), IEEE TGRS 2022.** Peer-reviewed, ABS. About 33 citations (OpenAlex); 20 (Semantic Scholar).
  - "most traditional methods for target association are not suitable… due to the time lag phenomenon of Sentinel-2 data."
  - Uses YOLOv5 on ships and wakes, then domain adaptation that aligns "representation, time, and position simultaneously."
  - Tested only at the Port of Long Beach.
  - [DOI](https://doi.org/10.1109/tgrs.2022.3227938)
- **Binet, Bergsma & Poulain 2022, "Accurate Sentinel-2 inter-band time delays", ISPRS Annals V-1-2022:57.** Peer-reviewed conference paper, FT. About 31 citations.
  - Inter-band delays vary by up to ±2% from the fixed handbook value, because of optical distortion and satellite altitude. Their L1C method gets 0.28% RMS error (1% max), against 1% RMS (2.5% max) using the ESA table.
  - §7 future work: "Enhancements are still possible: distortion residuals can be cancelled if one is able… to estimate L1C pixel's position w.r.t the detector. Latitude dependency because of yaw steering can be mitigated through… a polynomial correction. We believe that a 0.2% peak to peak accuracy is reachable." Line-of-sight vibrations "cannot be easily mitigated."
  - §5: the yaw-steering latitude dependence "is one of the main limitation[s]", worth up to 0.5% at high latitudes.
  - [PDF](https://isprs-annals.copernicus.org/articles/V-1-2022/57/2022/isprs-annals-V-1-2022-57-2022.pdf)
- **Heiselberg & Heiselberg 2021, "Aircraft Detection above Clouds by Sentinel-2 MSI Parallax", Remote Sensing 13:3016.** Peer-reviewed, ABS. About 17 citations. Detects 80% of aircraft over the English Channel ("most of the remaining were covered by clouds") and 61% in the 1.38 µm band. Computes speed, heading and altitude. — [DOI](https://doi.org/10.3390/rs13153016)
- **S2Aircraft / FADet, IEEE JSTARS 2025.** Peer-reviewed, ABS, 0 citations. A benchmark of oriented boxes for flying aircraft using Sentinel-2 parallax. — [DOI](https://doi.org/10.1109/jstars.2025.3615068)
- **Adamiak et al. 2026, "Vehicle speed dataset for the major European road network derived from Sentinel-2 imagery, 2022–2026", arXiv 2608.22116 v2 (31 Oct 2026).** Preprint, FT. Uses the B02/B03/B04 "moving echo" and publishes per-vehicle GeoPackages on Zenodo, produced with NibbleRGB (AGPL). Stated limitations:
  - "captures only late-morning traffic and does not capture peak-hour conditions"
  - "reduced sensitivity to vehicles with low contrast… no detection of vehicles darker than [the road]"
  - "a lower detection bound imposed by the minimum displacement threshold"
  - "degraded completeness under haze or partial cloud"
  - "a tendency to underestimate the highest speeds"
  - "stationary and slow-moving vehicles are not recorded, so the dataset cannot be used to identify congestion or queuing."
  - [arXiv](https://arxiv.org/abs/2608.22116), [code](https://gitlab.heigit.org/traffic-flow-estimator/nibblergb)
- **Buthmann, Poucin & Anger 2026 (Kayrros), "Detecting Moving Vehicles on Sentinel-2 Imagery Using Semi-Automatic Labeling From S2A/S2C Tandem Phase", ISPRS Annals XI-3-2026:43.** Peer-reviewed, FT. During S2C commissioning, S2A and S2C imaged the same ground 30 s apart. The authors difference the pairs and filter on the "rainbow" effect to auto-label vehicles, then validate against Caltrans PeMS count stations. The conclusion claims "potential for large-scale automated traffic monitoring" and states no explicit limitation. The tandem data covers only the commissioning phase, so it was a one-off. — [PDF](https://isprs-annals.copernicus.org/articles/XI-3-2026/43/2026/isprs-annals-XI-3-2026-43-2026.pdf)
- **"Lightweight, Parallax-Based Moving Object Detection for Remote Sensing Images", IGARSS 2026.** 0 citations, not read. — [DOI](https://doi.org/10.1109/igarss60577.2026.11730579)

### Inferences
- The highly cited maritime papers all hit the same wall: they can show where a vessel physically was, but not why it was dark. Welch states this explicitly. Paolo's SAR–AIS matching is also limited by the time offset between sensors.
- The band-offset papers supply exactly what the maritime papers lack, an instantaneous velocity at a known time. They have never been fused at scale with AIS gap analytics; MSOA tested only one port.

### Gaps
- Kroodsma 2018: limitation text not seen.
- Park 2020: table S1, which lists per-sensor limitations, not seen.
- Elvidge 2015, Heiselberg 2021, Frantz 2018, Kanjir 2018, Pelich 2019, Kurekin 2019: only abstracts or highlights seen (MDPI and Elsevier blocked automated fetches). Their future-work sections need manual reading in a browser.
- Kääb & Leprince 2014 full text not read.
- No Google Scholar counts.

## Q2. Which future-work items are still open in 2026

### Takeaway
Most items are still open. The Sentinel-2 vehicle side made real progress in 2026 (continental dataset, tandem auto-labels), but the maritime fusion items are largely untouched: detecting 10–20 m vessels, confirming the motive for AIS disabling, coverage beyond Sentinel-1, and time-lag-aware Sentinel-2/AIS association beyond one port.

### Cited Findings
- **Still open: Paolo 2024's 10–20 m recall item and the missing-vessel count.** No follow-up claiming this was found in the citing lists I checked. The paper itself sends it to "future work". — [PMC10764273](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10764273/)
- **Still open (inherently): Welch 2022's motive and legality of disabling.** The authors say they are "unable to confirm." A 2026 law paper is titled "Fishing vessels 'going dark': AIS spoofing, IUU Fishing and the limits of the Law of the Sea" (OpenAlex W7236904118, not read). — [PMC9629714](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9629714/), [OpenAlex search](https://api.openalex.org/works?search=Hot%20spots%20of%20unseen%20fishing%20vessels)
- **Partly open: Binet 2022's per-detector distortion and yaw-latitude polynomial.** The 2026 vehicle dataset converts displacement to speed with "publicly accessible inter-band time delays", which suggests a lookup table rather than the 0.2% refinement. — [Binet](https://isprs-annals.copernicus.org/articles/V-1-2022/57/2022/isprs-annals-V-1-2022-57-2022.pdf), [Adamiak 2026](https://arxiv.org/abs/2608.22116)
- **Still open: Sentinel-2 band-offset limits.** Slow and stationary objects, the late-morning-only overpass, and underestimated top speeds are all limitations Adamiak 2026 states for its own production dataset. — [arXiv 2608.22116](https://arxiv.org/abs/2608.22116)
- **Partly addressed: xView3's "auxiliary modalities" and positive-unlabeled learning.** The dataset ships wind and bathymetry rasters. Optical-velocity fusion with SAR is not among them. — [arXiv 2206.00897](https://arxiv.org/abs/2206.00897)
- **Open: Sentinel-2/AIS association.** MSOA was evaluated only at Long Beach. — [DOI](https://doi.org/10.1109/tgrs.2022.3227938)
- **Open: aircraft parallax detection.** It now has a benchmark (JSTARS 2025), but cross-checking against ADS-B (a "dark aircraft" analogue to dark vessels) was not found. — [DOI](https://doi.org/10.1109/jstars.2025.3615068)
- **Still open and now under-addressed: Paolo's open-ocean coverage gap.** Paolo recommends "more SAR satellites." Sentinel-2 covers coastal and inland water only to roughly 20 km offshore plus some islands, so it shares the same coverage hole. Unverified; check the S2 MSI acquisition plan.

### Inferences
- The richest open seam is the time-lag problem. SAR or optical captures are instantaneous; AIS arrives as irregular pings. Band-offset velocity converts one image into position plus velocity at a precise time, which allows dead-reckoning matching to AIS. It also tests whether a vessel with an AIS gap was physically present and moving.

### Gaps
- No exhaustive check of 2025–2026 follow-ups to Paolo 2024 (more than 360 citing papers). A 10–20 m recall fix could exist without my seeing it.
- GFW now publishes AIS-gap events in its API (from prior knowledge, not verified this session).

## Q3. Merged project ideas (15 h, free data tonight)

### Takeaway
Best bet: **A, "Orbit speed-trap + AIS truth audit" over the SF Bay approaches.** It merges Heiselberg 2019 / Binet 2022 / MSOA 2022 with Welch 2022 and Paolo 2024, and has a 2-hour kill test against free NOAA AIS. **B, "Ghost flights"** (Heiselberg 2021 + Frantz 2018 + Welch's disabling logic, applied to ADS-B) is the most unconventional. **C, "Night-light to morning-motion persistence"** is the riskiest.

### Cited Findings (data and tool links)
- Sentinel-2 L1C/L2A as Cloud-Optimized GeoTIFFs, no auth: Earth Search STAC — [earth-search.aws.element84.com/v1](https://earth-search.aws.element84.com/v1). Microsoft Planetary Computer — [planetarycomputer.microsoft.com](https://planetarycomputer.microsoft.com/catalog). (Known services; not re-verified tonight.)
- Free US AIS, daily files: NOAA/BOEM MarineCadastre — [hub.marinecadastre.gov](https://hub.marinecadastre.gov/pages/vesseltraffic). Danish Maritime Authority AIS — [web.ais.dk/aisdata](http://web.ais.dk/aisdata/). (Known services; verify the latest available year.)
- GFW API (free token): SAR detections and AIS gap events — [globalfishingwatch.org/our-apis](https://globalfishingwatch.org/our-apis/). xView3 data — [iuu.xview.us](https://iuu.xview.us/).
- VIIRS boat detections (free registration) — [eogdata.mines.edu/products/vbd](https://eogdata.mines.edu/products/vbd/).
- Code for Sentinel-2 band offsets: NibbleRGB — [gitlab.heigit.org](https://gitlab.heigit.org/traffic-flow-estimator/nibblergb). S2TD (Fisser) — [github.com/hfisser/S2TD](https://github.com/hfisser/S2TD). Inter-band delay method — [Binet 2022](https://isprs-annals.copernicus.org/articles/V-1-2022/57/2022/isprs-annals-V-1-2022-57-2022.pdf).
- ADS-B history: adsb.lol publishes daily global history on GitHub (from prior knowledge; verify the repo, e.g. github.com/adsblol). OpenSky historical access needs approval, so it is likely not available tonight.

### Inferences

**Idea A: "Orbit speed-trap: the satellite that clocks ships and checks their transponders"**
- **Future work combined:**
  - Binet 2022 §7: refined per-detector, latitude-aware delays.
  - MSOA 2022: time-lag-aware Sentinel-2/AIS association, extended beyond Long Beach.
  - Welch 2022: "unable to confirm" whether a gap is disabling or reception failure; a physical sighting during the gap settles presence.
  - Paolo 2024: SAR–AIS timestamps "do not coincide", so matching is ambiguous; velocity removes that ambiguity.
- **Reveal sentence:** "At 18:52 UTC Sentinel-2 clocked 23 ships off the Golden Gate. 19 matched their AIS speed within X kn. 3 were moving at 8–14 kn with no AIS ping within ±10 min. 1 broadcast a speed or heading that contradicts its physical motion." This is a physical claim only. Motive (spoofing, a broken unit, a vessel class exempt from AIS) is stated as untested.
- **Inference chain, with signal and error at each step:**
  1. *Observable:* L1C chips, B02/B03/B04/B08 at 10 m.
     - Signal: a bright hull and wake against dark water.
     - Error: sun glint, whitecaps, cloud. Clouds are elevated and also shift between bands (Frantz 2018).
  2. *Detection:* threshold or CFAR on B08, plus the wake.
     - Error: misses below about 15–20 m length, the same floor Paolo reports for Sentinel-1.
  3. *Per-band sub-pixel centroid*, then displacement d.
     - Signal: at 10 kn (5.1 m/s), with roughly 1 s between B02 and B04 (exact value: Binet's table; verify), d is about 5 m, or 0.5 px.
     - Error: a centroid precision of about 0.1–0.2 px (1–2 m, assumed, untested) becomes a 1–2 m/s (2–4 kn) speed error.
     - **This is where error can exceed the signal**, as in the oil-tank example: loitering or trawling vessels at 2–4 kn will be inside the noise. Use the widest-lag band pair available and the hull–wake geometry.
  4. *Delay conversion:* v = d/Δt.
     - Binet's per-detector error is 0.28% RMS, and the ESA table is off by up to 2.5%. Both are negligible next to step 3. **Do not spend hackathon hours on Binet's refinement.**
  5. *AIS association:* interpolate each vessel's AIS track to the datatake time, then score the match on position, speed and heading.
     - Error: sparse AIS pings and sensing time. L1C gives datastrip time, but each row's time varies by seconds along track, which is about 25 m of position at 10 kn and is tolerable.
     - Ambiguity in dense anchorages, where Paolo also notes vessels under 1 km apart.
  6. *Decision:* label each detection Matched, Kinematic-mismatch, or Unmatched-moving.
     - Error compounds here. A false "dark" label arises from a missing AIS ping (reception), a detection that is really a buoy or cloud artifact, or a speed in the noise band. Report confidence tiers, mirroring xView3's high/medium/low labels.
- **Smallest kill test (about 2 h):**
  - Take one cloud-free Sentinel-2 L1C scene over the SF approaches, or over Kattegat with Danish AIS, from a date covered by free AIS.
  - Measure speed for 20 or more AIS-matched ships.
  - **Kill** if speed RMSE against AIS SOG is above 3 kn, or if fewer than 60% of detections over 30 m match an AIS track.
  - Fallback: use AIS as the label and pivot to "speed classes" only.
- **Chalk's role:**
  - Each ship detection is an entity, with resolvers for chip fetch (COG range reads), a GPU function for batched sub-pixel cross-correlation across bands, delay lookup, AIS interpolation, and the match score.
  - An offline query backfills all scenes from one season, so the AIS residual distribution comes from substantive batch compute.
  - A sandbox runs the NibbleRGB or S2TD comparison.

**Idea B: "Ghost flights: aircraft seen by parallax but silent on ADS-B"**
- **Future work combined:**
  - Heiselberg 2021: 80% detection, with speed, heading and altitude.
  - JSTARS 2025 S2Aircraft benchmark: detection only, no transponder cross-check.
  - Frantz 2018: the cloud-parallax confounder.
  - Welch 2022's gap-disabling logic, transferred from AIS to ADS-B.
- **Reveal:** "Over the Bay Area on date D, Sentinel-2 saw N aircraft. N−k matched ADS-B within 1 km and 500 ft. k had no ADS-B trace." Only a physical claim: candidates include military flights, aircraft not transmitting, receiver gaps, or false detections.
- **Inference chain:**
  1. Observable: a colour-fringed streak in RGB/NIR, displaced about 50–80 m between bands.
  2. Speed, heading and altitude by Heiselberg's method.
     - **Error-compounding point:** along-track motion and height both produce displacement along the same axis. The altitude error therefore depends on the heading estimate.
  3. ADS-B match.
     - Error: coverage gaps over the ocean, and receiver gaps in the community feeds.
  4. Unmatched means a candidate.
     - The false-positive base rate (cloud edges per Frantz, birds) likely exceeds the true-ghost rate. **A ghost rate near 0 is the expected result**, so the demo needs a validated detector with a matched rate above 90% first.
- **Kill test (about 2 h):** pick one SFO approach scene, detect aircraft, and check that 10 or more match ADS-B within 2 km. Kill if the match rate is below 70% or if the ADS-B dumps are not downloadable tonight.
- **Chalk's role:** GPU-batched streak detection over full tiles, which is heavy compute, plus an ADS-B time-window join as a feature pipeline.

**Idea C: "Night lights → morning motion: which lit fleets were actually fishing?"**
- **Future work combined:**
  - Paolo 2024: fishing classification is weak, and 10–20 m vessels are missed.
  - xView3: fishing "cannot be distinguished… by visual inspection"; use "auxiliary modalities".
  - Elvidge 2015 / Park 2020: VIIRS sees only lit boats.
  - Adamiak 2026: slow movers are not recorded.
- **Reveal:** a cluster of 40 VIIRS-lit boats at about 01:30 local; at 10:30 the same day, Sentinel-2 shows K vessels in the same area, mostly at 2–4 kn or stationary. Their behaviour is consistent with squid jigging, not transit. This is interpretation, flagged as such.
- **Chain:** VIIRS spike → cluster → Sentinel-2 detection 9 h later → speed distribution → behaviour class.
  - Error compounds badly. A 9 h gap allows reshuffling, so identity cannot be carried across the gap. Step 3 of Idea A puts the 2–4 kn speeds inside the noise.
  - The likely result is a population-level comparison, not per-vessel tracking.
- **Kill test:** check whether any VIIRS cluster has a cloud-free Sentinel-2 acquisition the same morning within a coastal tile. Free VIIRS needs EOG registration. Kill if there is no co-located pair within 1 h of searching.
- **Chalk's role:** a temporal join across sensors as features (VIIRS cluster → Sentinel-2 scene → per-detection speed) and aggregation statistics.

**Physical observation vs. motive:** in all three ideas, the system emits only kinematic and presence claims (position, speed, heading, AIS or ADS-B match status). Legality and motive stay labelled hypotheses, following Welch's "unable to confirm" stance.

### Gaps
- The exact Sentinel-2 inter-band delays and the realistic sub-pixel centroid precision for ships were not verified this session. The 2–4 kn noise figure in A's step 3 is an assumption, and the kill test exists to measure it.
- Not verified tonight: whether NOAA MarineCadastre has 2025–2026 AIS posted, adsb.lol archive URLs, and SF Bay vessel-speed-reduction zone rules (useful for A's framing).
- Whether Sentinel-2 acquires over the SF approach lanes far enough offshore was not checked.
