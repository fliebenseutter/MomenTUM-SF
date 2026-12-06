# Satellite sea-ice mapping for navigation: SAR, thermal, optical and passive-microwave fusion, plus deep learning

Researched 2026-12-05. Citation counts come from the OpenAlex API, queried 2026-12-05. PR = peer-reviewed, PP = preprint, TH = thesis. Items marked "(prior knowledge, not re-verified)" come from background knowledge and were not fetched in this session. Check them before putting them on a slide.

## Q1. What works in SAR (Sentinel-1 EW HH/HV, RCM) sea-ice classification, and what are its failure modes?

### Takeaway
Dual-pol C-band SAR (Sentinel-1 EW, 40 m pixels, 400 km swath) is the operational backbone of ice charting because it works through cloud and polar night. Its well-known weaknesses are: backscatter ambiguity between ice types; wind-roughened open water that looks like ice (and calm water or young dark ice that look alike); a surface-type-dependent incidence-angle decline across the EW swath (about 19–47°); and a residual thermal-noise floor in HV that is about as strong as the signal from open water and thin ice. The best current deep-learning models reach about 92% R² for SIC and about 88% F1 for stage of development against ice charts, but only once they add AMSR2 and other auxiliary inputs (see Q4).

### Cited Findings
- Lohse, Doulgeris and Dierking (2020) list four core difficulties of SAR ice classification: (1) general ambiguity of backscatter across ice types, (2) wind-dependent open-water roughness, (3) sensor noise, and (4) incidence-angle dependence. The paper treats backscatter in dB as falling roughly linearly with incidence angle, with a slope that depends on surface type. It builds this into a Bayesian classifier, which improved stage-of-development classification. PR, Annals of Glaciology, DOI [10.1017/aog.2020.45](https://doi.org/10.1017/aog.2020.45), 102 citations. — [Cambridge](https://cambridge.org/core/services/aop-cambridge-core/content/view/S0260305520000452)
- Sentinel-1 EW incidence-angle range is 18.9°–47.0°. HV improves the separation of wind-roughened open water from ice and of level from deformed ice. Young dark ice can be confused with calm water or with open water under wind. — [search synthesis of Lohse et al. 2020 / MDPI RS 13(4):552](https://www.mdpi.com/2072-4292/13/4/552)
- Lohse et al. (2021, Remote Sensing): adding texture features mainly improves generalized ice/water separation and young-ice and multi-year-ice classes. PR. — [MDPI](https://www.mdpi.com/2072-4292/13/4/552)
- HV noise: ESA supplies noise vectors (NESZ) for subtraction, but residual noise in the cross-pol channel is still significant because its backscatter distribution is narrow. Residual noise over open water can be "equivalent to or close to the radar backscatter of thin ice", which leads to misinterpretation between ice and water. Park, Korosov, Babiker, Sandven and Won (2018), IEEE TGRS 56(3):1555–1565, PR. — [KOPRI PDF](https://repository.kopri.re.kr/bitstream/201206/10818/1/2018-0427.pdf); follow-up Korosov et al. 2022 TGRS DOI 10.1109/TGRS.2021.3131036. Open-source denoiser: [nansencenter/sentinel1denoised](https://www.github.com/nansencenter/sentinel1denoised)
- Noise floor varies with range (subswath scalloping and inter-swath power jumps). Residual noise can be misclassified as ice artefacts by automated algorithms. — [Park et al. 2018](https://repository.kopri.re.kr/bitstream/201206/10818/1/2018-0427.pdf); [ESA Thermal Denoising note](https://sentinel.esa.int/documents/247904/2142675/Thermal-Denoising-of-Products-Generated-by-Sentinel-1-IPF)
- Wind-aware classification: Karlsen et al. (2026 preprint) model open water as a wind-speed-dependent class inside an incidence-angle-aware Bayesian classifier using external wind data. They report consistently higher accuracy than a no-wind baseline. Note that it uses L-band ALOS-2, not C-band S1. PP. — [EGUsphere 2026-4775](https://egusphere.copernicus.org/preprints/2026/egusphere-2026-4775/egusphere-2026-4775.pdf)
- SAR-only CNN on S1 dual-pol (AI4SeaIce, Stokholm et al. 2022, IEEE TGRS): enlarging the receptive field against ambiguous textures gave +8.44 percentage points over a plain U-Net on ESA IPF v2.9 noise-corrected data. PR. — [DTU Orbit PDF](https://backend.orbit.dtu.dk/ws/files/284788788/AI4SeaIce_Toward_Solving_Ambiguous_SAR_Textures_in_Convolutional_Neural_Networks_for_Automatic_Sea_Ice_Concentration_Charting.pdf)
- SAR discrimination of sea ice is only partial because of sensitivity to surface roughness. Thermal-IR channels give complementary information. — [Remote Sensing 2021, SLSTR ice classification](https://core.ac.uk/download/483446371.pdf)

### Inferences
- For a pitch: "SAR sees through cloud and night but can't always tell windy water from ice. That's why we fuse." This framing is literature-backed.
- RCM (C-band, 3 satellites) has the same physics and ambiguities as S1. Its value is more revisit, not a different signal. (Prior knowledge, not re-verified.)
- Practical preprocessing for a hackathon: use the AI4Arctic ready-to-train data, which is already noise-corrected and comes with incidence angle, AMSR2 and ERA5 channels. Don't build a denoising chain yourselves.

### Gaps
- No single fetched review gives a quantitative error rate for wind-roughened water versus ice in C-band EW. The often-quoted "about −22 dB HV noise floor" was not confirmed in any fetched source.
- RCM-specific classification accuracy papers were not retrieved.

## Q2. Thermal infrared (MOD29/VNP29, SLSTR, TIRS) for ice/water discrimination, and an assessment of the proposed "−1.7 °C" rule

### Takeaway
The physics is right and an operational precedent exists. The MODIS sea-ice algorithm (MOD29, Hall et al. 2004) labels any pixel colder than 271.5 K (−1.65 °C) as ice and any pixel at or above 271.5 K as open water. This applies only to "cold-period" (freezing-season), clear-sky scenes. So the proposed rule has the right direction: a skin temperature at or above about −1.7 °C means water, and below means ice. As written, though, it is unsafe as a hard rule, for four reasons:
1. The MODIS IST error (bias about 2.1 K, RMS about 3.7 K) is larger than the margin around the threshold.
2. Undetected cloud and fog look cold, which produces false "ice".
3. New and thin ice and refrozen leads sit near freezing, which produces false "water".
4. In the melt season, which is when the NWP and NSR are actually navigable, the ice surface is at about 0 °C, warmer than sea water at −1.8 °C. The contrast vanishes or inverts.

The defensible version: use IST as a soft input channel or a gated prior, only in the freezing season and only for clear-sky pixels. This is how de Loe (2025) used it, and it reduced CNN errors most for open water at low incidence angles and under wind roughening, which are exactly the cases where SAR is ambiguous.

### Cited Findings
- MOD29 rule, verbatim: "any pixel that has a temperature of less than 271.5 K is considered to be ice, and any pixel with a temperature of 271.5 K or greater is considered to be open water… we use 271.5 K as the cutoff temperature between water and ice for the 'cold-period' images in the Arctic Basin, although a user can select their own cutoff". A separate "warm period" (summer) caveat follows. Hall et al. (2004), IEEE TGRS, PR. — [PDF](https://stratus.ssec.wisc.edu/jk-papers/hall_modis-IST_TGARS2004.pdf)
- MODIS IST accuracy: bias 2.1 K and RMS 3.7 K using the MODIS cloud mask. After bias removal, RMS is 3.0 K. — [Hall et al. 2004](https://stratus.ssec.wisc.edu/jk-papers/hall_modis-IST_TGARS2004.pdf), via [NASA Earthdata MOD29 v6](https://www.earthdata.nasa.gov/data/catalog/nsidc-cprd-mod29-6-1)
- Cloud and fog failure mode: thin cloud and fog over sea ice are hard to mask. Fog forms over leads and polynyas, and accurate IST cannot be retrieved through fog. The 8-day composite treats ice that isn't mapped on two or more consecutive days as cloud, to reduce commission errors. — [Hall et al. 2004](https://stratus.ssec.wisc.edu/jk-papers/hall_modis-IST_TGARS2004.pdf)
- Leads and thin ice: recently refrozen leads show up as relatively warm, and higher relative IST may correspond to thinner ice. "IST can often be used to detect new and young ice". — [Hall et al. 2004](https://stratus.ssec.wisc.edu/jk-papers/hall_modis-IST_TGARS2004.pdf)
- Product status: MOD29 v6 is retired (August 2023). Use MOD29 v61, the MODIS/Terra Sea Ice Extent 5-min L2 swath at 1 km. — [NSIDC MOD29](https://nsidc.org/data/MOD29/versions/6); [Earthdata](https://www.earthdata.nasa.gov/data/catalog/nsidc-cprd-mod29-6-1)
- SAR + IST deep-learning fusion: de Loe (2025, U. Waterloo MASc) built an 84-scene VIIRS-AI4Arctic dataset and three IST-aware U-Net variants, and compared them with the AutoICE winner. IST models "consistently reduce classification errors across all three tasks" (SIC, SOD, FLOE). DEU-Net-V was best. The largest gains were for open water at low SAR incidence angles, high atmospheric moisture in passive microwave, and wind roughening. Limitations: cloud contamination and IST resolution. TH, not peer-reviewed. — [UWSpace](https://uwspace.uwaterloo.ca/items/39260c3c-68ce-4d62-bb5e-8d2c16b41df8)
- SAR + Sentinel-3 optical/thermal fusion (DLR, Wiehle et al.): 5-channel input (S1 HH/HV plus the S3 SLSTR/OLCI ice classification RGB), 150 hand-labelled scenes, compared with a SAR-only model. Preliminary, conference paper and preprint stage. — [DLR 2024](https://elib.dlr.de/203323/1/IG24_Eisklass2_20240624_corrections_notsubmitted.pdf); [DLR 2023](https://elib.dlr.de/194027/1/wiehle_seasar_20230123.pdf)
- Sentinel-3 SLSTR thermal-IR ice classification exploits complementarity with SAR (Remote Sensing 2021). PR. — [core.ac.uk](https://core.ac.uk/download/483446371.pdf)
- Late fusion of S1 with MODIS and VIIRS was used for lake ice because of the large resolution gap (Tom et al., arXiv 2107.09092). PP/PR. — [arXiv](https://arxiv.org/pdf/2107.09092)
- Sea-water freezing point is about −1.8 °C at a typical Arctic salinity of about 34 PSU. It is higher (warmer) in fresher, river-influenced NSR shelf seas. (Prior knowledge, not re-verified. This is the standard UNESCO seawater freezing relation, about −0.054 °C/PSU.)

### Inferences: corrected rule (for the build)
- Correct direction: `IST >= T_f` (about −1.7 °C) means consistent with open water, and `IST << T_f` means consistent with ice. The user's rule has the direction right. The threshold matches MOD29 (−1.65 °C).
- Required gating:
  - (a) Freezing season only (roughly Oct–May). In June–Sept, melting snow and ice skin is about 0 °C, so warm does not imply water.
  - (b) Clear-sky only: drop pixels flagged by MOD35/VIIRS cloud mask.
  - (c) Use a margin band, e.g. "water" only if IST > about −1.0 °C and "ice" only if IST < about −5 °C; leave anything in between to SAR or PMW. This is suggested by the 3–4 K RMS, not taken from a paper.
  - (d) A pixel near freezing could be nilas, new ice or a refrozen lead. That is navigationally different from water but usually passable.
- Asymmetry: a cold IST is a strong ice indicator in winter once cloud is removed. A warm IST is weak evidence, because thin ice is also warm.
- Better than a hard rule: feed IST plus the cloud mask as extra input channels, the de Loe approach. Alternatively, use IST to re-weight SAR class probabilities only where SAR softmax entropy is high. "SAR-uncertainty-gated thermal fusion" is a reasonable, novel-sounding prototype contribution.
- Timing caveat for storytelling: the Arctic transit season (Jul–Oct) is when thermal contrast is weakest and clouds are most frequent. Thermal mainly helps shoulder-season and winter (icebreaker or ice-class) routing. Optical (Sentinel-2/Landsat, MODIS visible) needs daylight, so it is useless in polar night, which is exactly when thermal and SAR still work.
- Resolution mismatch: MODIS/VIIRS IST is about 750 m–1 km, against 40 m for S1 EW. IST is a regional prior, not a pixel classifier. Landsat TIRS (100 m) is sparse in revisit.

### Gaps
- No fetched peer-reviewed paper quantifies the accuracy gain of a SAR+IST fusion. The de Loe thesis abstract gives only qualitative gains. Exact numbers are in the thesis PDF, which wasn't read.
- VNP29 (VIIRS IST) accuracy numbers were not fetched.

## Q3. Passive microwave concentration, thickness (CS2SMOS, ICESat-2) and drift products

### Takeaway
These are all-weather and day/night, but coarse:
- AMSR2 SIC at about 3–25 km
- CS2SMOS thickness at 25 km, only mid-October to mid-April
- OSI SAF drift at 62.5 km over 48 h, with a target error of 5 km std
- ICESat-2 freeboard along-track (to about 27 m), not wall-to-wall

For a routing prototype they serve as context layers and costs, and as fusion inputs to the SAR network, not as the hero output.

### Cited Findings
- AMSR2 18.7 and 36.5 GHz brightness temperatures were among the most valuable inputs in the AutoICE-winning model (see Q4). — [Chen et al. 2024, MMSeaIce](https://tc.copernicus.org/articles/18/1621/2024/)
- AMSR2 ASI SIC is about 6.25 km with 89 GHz (Spreen, Kaleschke and Heygster 2008, JGR, DOI 10.1029/2005JC003384). PR. (Prior knowledge, not re-verified.) Weaknesses include atmospheric moisture, melt ponds (which read as water) and thin ice (which reads as low SIC). (Prior knowledge; de Loe 2025 also cites "high atmospheric moisture in PM data" as an error source — [UWSpace](https://uwspace.uwaterloo.ca/items/39260c3c-68ce-4d62-bb5e-8d2c16b41df8).)
- CS2SMOS (Ricker et al. 2017, The Cryosphere 11:1607): the first weekly Arctic merged CryoSat-2 and SMOS thickness product. SMOS is accurate over thin ice (<1 m) and CS2 over thick ice. Merging reduced RMSD against airborne data in the Barents Sea by about 0.7 m compared with CS2 alone. PR, 485 citations. — [TC](https://tc.copernicus.org/articles/11/1607/2017/)
- The operational CS2SMOS later moved to daily updates using CS2 trajectory data. Coverage is limited to mid-October through mid-April, with no summer thickness. — [ESA ATBD](https://earth.esa.int/eogateway/documents/d/earth-online/dt4-cryosat-2-smos-atbd-pdf); [ESA PDD](https://earth.esa.int/eogateway/documents/d/earth-online/cryosat-2-smos-merged-product-description-document-pdd-pdf)
- Thickness product intercomparison: Sallila et al. 2019, The Cryosphere 13:1187, "Assessment of contemporary satellite sea ice thickness products for Arctic sea ice". PR, 111 citations. — [DOI 10.5194/tc-13-1187-2019](https://doi.org/10.5194/tc-13-1187-2019)
- OSI SAF Low Resolution Sea-Ice Drift (OSI-405-d): near-real-time, 62.5 km grid. Inputs are AMSR2 plus Metop ASCAT plus ECMWF fields. Target accuracy is 5 km yearly std on the x/y displacement over 48 h, verified against buoys. Per-vector uncertainty is provided. The climate record is OSI-455. CC-BY 4.0. — [OSI SAF OSI-405-d](https://osi-saf.eumetsat.int/products/osi-405-d); [NSIDC-0694](https://nsidc.org/data/nsidc-0694/versions/1)
- Copernicus Marine also distributes Arctic drift products, including SAR-based higher-resolution drift. — [CMEMS SEAICE_ARC L3](https://data.marine.copernicus.eu/product/SEAICE_ARC_SEAICE_L3_REP_OBSERVATIONS_011_010/description)
- ICESat-2 ATL10 gives freeboard by three methods. The six beams give about 27 m resolution and about 2 cm precision profiles. Petty et al. derive winter thickness from ICESat-2 freeboards. — [NASA ATL10](https://www.earthdata.nasa.gov/data/catalog/nsidc-cprd-atl10-004); [NTRS](https://ntrs.nasa.gov/api/citations/20190031983/downloads/20190031983.pdf)

### Inferences
- Thickness is the most important number for ship safety (Polaris/POLARIS-RIO risk index uses ice type as a proxy for thickness), yet it is the weakest satellite product in summer. Label it as a "technical gap": no reliable summer thickness from space. Use SOD class (from SAR DL) as the thickness proxy, which is what ice services do.
- Drift: 62.5 km/48 h OSI SAF is enough to advect an ice map 1–2 days forward for routing, e.g. "where will this ice be when the ship arrives".

### Gaps
- No ATL20 gridded-thickness spec was retrieved. The NSIDC Polar Pathfinder drift (NSIDC-0116) was not fetched.
- No fetched source on AMSR2 SIC error statistics in summer.

## Q4. Deep learning: AI4Arctic / AutoICE 2023, U-Nets, foundation models, and fusion gains

### Takeaway
The ESA AutoICE challenge (2023) is the benchmark. The winner was a University of Waterloo multi-task U-Net (MMSeaIce) with a combined score of 86.3% on the leaderboard (87.3% averaged over 20 retrained nets: SIC R² 91.7%, SOD F1 88.2%, FLOE F1 76.4%). Its biggest gains came from three things:
1. 10x SAR downsampling, which buys a larger receptive field: +6.8% combined.
2. AMSR2 18.7/36.5 GHz brightness temperatures: +4.3% combined. Removing them dropped SIC by 6.4% and SOD by 2.8%. SAR-only was 6.9% (SIC) and 12.1% (SOD) worse.
3. Lat/lon/month encoding: +4.0% combined.

Foundation models (2025) do not yet beat task-specific nets, partly because they were pretrained on IW, not EW, data.

### Cited Findings
- AutoICE overview (Stokholm et al. 2024, The Cryosphere 18:3471–3494). PR, 48 citations, DOI [10.5194/tc-18-3471-2024](https://doi.org/10.5194/tc-18-3471-2024). — [TC](https://tc.copernicus.org/articles/18/3471/2024/)
  - Participation: 129 teams and 179 users registered; 34 teams submitted 494 solutions.
  - Scoring: SIC by R², SOD and FLOE by F1. The combined score weights SIC 2/5, SOD 2/5 and FLOE 1/5.
  - Top 5 combined (private) scores: University of Waterloo 86.39%; PWGSN (Warsaw University of Technology) 82.48%; crissy 81.17%; sim (Ubotica) 80.61%; jff 80.56%. The sim team reported SIC 87.2, SOD 77.5 and FLOE 73.6.
  - PWGSN used a CoaT-Lite Medium encoder (ImageNet-pretrained) with a DAFormer decoder, all 24 input channels, class-balanced patch sampling and a 10-model majority-vote ensemble. It had the best FLOE score among the top 5.
  - Stated open problems:
    - Intermediate SIC: models overestimate low SIC and underestimate high SIC.
    - Young, new and thin first-year ice are confused with each other. FLOE is hardest, especially cake ice, small floes and bergs.
    - Downsampling may mean the rich SAR detail is unused.
    - The contribution of each data source (fusion ablation) has not been quantified.
    - Better alternatives are needed to upsampling coarse AMSR2 to SAR pixel spacing.
    - Uncertainty estimates are needed "for maritime navigation" and assimilation.
    - Ice-chart label noise.
    - Use native 40 m SAR.
    - Ensembles of different architectures.
    - ASID-v3, with about 16x more data.
- MMSeaIce (Chen, Patel, et al., U. Waterloo, The Cryosphere 18:1621, 2024). PR, 48 citations, DOI [10.5194/tc-18-1621-2024](https://doi.org/10.5194/tc-18-1621-2024). — [TC](https://tc.copernicus.org/articles/18/1621/2024/)
  - Model: multi-task U-Net with 4 encoder-decoder blocks, an SIC regression head (MSE) and SOD/FLOE classification heads (CE). Trained on 256×256 patches; 512 and 768 patches did worse.
  - Ablation: SAR downsampling x10 gave +6.8% combined (SIC +7.3, SOD +6.5, FLOE +5.3), and training was about 15x faster. AMSR2 brightness temperatures gave +4.3% combined. Spatio-temporal encoding gave +4.0% combined (removing it cost 9.1% on SOD). MSE loss for SIC gave +5.0% SIC over CE. ERA5 had a small effect. Using all inputs was about equal to the selected inputs.
  - Weak classes: new ice 19% and thin FYI 31% accuracy, which focal loss did not fix.
  - Future work: mixed-polygon labels, the 16x larger dataset, region- and season-specific (melt-season) models, and less reliance on climatology encoding in a changing Arctic. Pixel-level SAR resolution, thickness and drift are out of scope.
- SAR+AMSR2 CNN fusion lineage: Malmgren-Hansen et al. 2021 (custom CNN fusing SAR and AMSR2). A 2023 IEEE JSTARS comparison of early, deep, late and hybrid S1+AMSR2 fusion found hybrid best. — [DOAJ JSTARS 2023](https://doaj.org/article/29c75c0ce75245d0b93f15033280d985); AI4SeaIce SAR+AMSR2 U-Net, [EGUsphere 2024-1177](https://egusphere.copernicus.org/preprints/2024/egusphere-2024-1177/egusphere-2024-1177.pdf) (PP)
- Foundation models: Ice-FMBench (arXiv 2503.22516, ACM SIGSPATIAL PoIDS'25 workshop) evaluated 10 remote-sensing foundation models for S1 sea-ice type segmentation on AI4Arctic. It found that most were pretrained on S1 IW mode (lower latitudes), not EW. v2 proposes multi-teacher distillation from spatially and temporally specialized experts into one student. It also notes that AI4Arctic covers only Greenland and Canadian waters, not the whole Arctic. PP/workshop. — [arXiv](https://arxiv.org/abs/2503.22516v2)
- Self-supervised: a BYOL-pretrained U-Net on unlabelled S1 EW scenes achieved MCC 0.21 with only 3 labelled scenes. PP. — [EGUsphere 2026-376](https://egusphere.copernicus.org/preprints/2026/egusphere-2026-376/egusphere-2026-376.pdf)
- Edge/lightweight: TinyIceNet, a small CNN trained on AI4Arctic for on-board deployment. PP. — [arXiv 2603.03075](https://arxiv.org/pdf/2603.03075)
- Other 2024–2026 work: atrous-convolution S1 segmentation ([arXiv 2310.17122](https://arxiv.org/pdf/2310.17122)), partial-label focal loss using ice charts ([arXiv 2406.03645](https://arxiv.org/pdf/2406.03645)), and multi-label proportion learning for SOD ([arXiv 2609.16347](https://arxiv.org/pdf/2609.16347)). All PP.

### Inferences
- The fastest credible build is a Chalk GPU function serving an MMSeaIce-style multi-task U-Net on AI4Arctic (S1 HH/HV, incidence angle, AMSR2 18/36 GHz, lat/lon/month). This is a published, reproducible ~86% recipe and is trainable within hours at 10x downsampling. Open-source starter code for the AutoICE challenge exists (prior knowledge: the "AI4ArcticSeaIceChallenge" GitHub starter pack, not re-verified).
- Novelty hooks that answer the papers' own stated future work:
  - (a) Per-pixel uncertainty (MC-dropout or ensembles) turned into routing risk cost. The AutoICE paper explicitly asks for uncertainty for navigation.
  - (b) IST as an added channel or uncertainty-gated prior (de Loe 2025 shows the direction).
  - (c) A small fusion ablation (SAR-only vs +AMSR2 vs +IST), which is explicitly called for.
  - (d) A heterogeneous ensemble across GPUs (Chalk scaling groups), which is suggested but "not pursued".

### Gaps
- No published SAR+IST+AMSR2 three-way fusion with numbers was found.
- Ice-FMBench quantitative scores against the MMSeaIce baseline were not extracted.
- Per-parameter winner scores at leaderboard time are only in the AutoICE Table 1 image, which wasn't readable.

## Q5. Ice forecasting with ML (seasonal and short-term)

### Takeaway
IceNet (BAS/Turing, Nature Communications 2021) is the landmark seasonal model: monthly 25 km SIC up to 6 months ahead, beating the ECMWF SEAS5 dynamical model for summer ice, especially extremes. For ship routing, short-term (1–10 day) ML forecasts are more relevant. Palerme et al. 2024 cut RMSE by 41% versus TOPAZ4 and by 29% versus persistence, with about 4 minutes of inference.

### Cited Findings
- IceNet (Andersson et al. 2021, Nature Communications 12:5124, DOI [10.1038/s41467-021-25257-4](https://doi.org/10.1038/s41467-021-25257-4)). PR, 387 citations. A probabilistic deep-learning model forecasting the next 6 months of monthly SIC at 25 km. Trained on CMIP6 climate simulations (1850–2100) plus observations (1979–2011). It outperformed a state-of-the-art dynamical model on seasonal summer ice, with the largest gains for extreme events. Variable-importance analysis is included. — [NORA PDF](https://nora.nerc.ac.uk/529437/1/s41467-021-25257-4.pdf)
- Palerme et al. 2024 (The Cryosphere 18:2161). PR. Deep learning post-processing of TOPAZ4 SIC forecasts for days 1–10. RMSE was 41% lower than TOPAZ4 and 29% lower than persistence. Sea-ice observations were the most important predictors, and weather forecasts mattered more than ice forecasts. About 4 minutes to forecast 10 days. — [TC PDF](https://tc.copernicus.org/articles/18/2161/2024/tc-18-2161-2024.pdf)
- Kvanum, Palerme et al. 2025 (The Cryosphere 19:4149). PR. Predicts regional ice charts (East Greenland and Barents seas) at 1 km for 1–3 day lead times. — [TC](https://tc.copernicus.org/articles/19/4149/2025/)

### Inferences
- In the pitch, the forecasting layer can be "advect today's DL ice map with OSI SAF drift, or a Palerme-style U-Net, for 1–3 days, then route". Present IceNet as the seasonal "will the passage open" context.

### Gaps
- The IceNet daily-resolution follow-ups (IceNet2 / operational) were not retrieved.

## Q6. Stated open problems to frame the team's contribution (consolidated)

### Takeaway
The literature itself names the gaps a navigation-focused prototype can address: uncertainty for navigation, multi-sensor fusion ablation, melt-season performance, thin/new ice, resolution, and covering the actual shipping routes (training data is mostly Greenland and Canada).

### Cited Findings
- Uncertainty estimates for all ice parameters are requested for "maritime navigation". Fusion ablation per data source, better handling of coarse inputs than upsampling, intermediate SIC, young ice and small floes are open. — [Stokholm et al. 2024](https://tc.copernicus.org/articles/18/3471/2024/)
- Melt-season or region-specific models, mixed-class labels and minority classes (new ice 19%) are open. Climatology encoding is risky in a changing Arctic. Thickness and drift are out of scope of the SAR DL work. — [Chen et al. 2024](https://tc.copernicus.org/articles/18/1621/2024/)
- AI4Arctic covers only Greenland and Canadian waters, so foundation models generalize poorly across seasons and regions. — [Ice-FMBench](https://arxiv.org/abs/2503.22516v2)
- IST helps, but cloud contamination and resolution limit it. — [de Loe 2025](https://uwspace.uwaterloo.ca/items/39260c3c-68ce-4d62-bb5e-8d2c16b41df8)
- CS2SMOS thickness is unavailable mid-April to mid-October. — [ESA ATBD](https://earth.esa.int/eogateway/documents/d/earth-online/dt4-cryosat-2-smos-atbd-pdf)

### Inferences
- Honest "technical gaps" slide:
  1. No summer satellite thickness.
  2. Thermal contrast collapses in the navigation season.
  3. Training labels are ice charts, with polygon-level label noise, and only cover Greenland and Canada. The NSR (Russian sector) lacks AI4Arctic labels, so it is out-of-distribution.
  4. Thin and new ice is poorly classified (about 19–31%).
  5. SAR revisit along the NSR is irregular (prior knowledge).
- A "better" claim the team can defend in 15 h: uncertainty-aware fused ice map → risk-weighted routing cost (e.g. POLARIS-style), plus a fusion ablation. Don't claim higher accuracy than MMSeaIce.

### Gaps
- No study was found that directly couples AutoICE-style DL ice maps with route optimization and quantifies fuel savings. This is likely covered by the routing researcher.
