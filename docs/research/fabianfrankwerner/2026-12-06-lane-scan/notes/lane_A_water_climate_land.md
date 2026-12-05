# Lane A notes (fabianfrankwerner): water, climate, land, and infrastructure

Cross-lane notes from fabianfrankwerner's 2026-12-06 run, made with Claude Code research agents. Lane A belongs to fliebenseutter; these notes add to [A.md](../../../A.md) and do not replace it. Labels: figures with an opened link or a query shown are **[verified]**; **[reported]** means taken from a search snippet or a page that was not opened.

Research pass on 2026-12-06. Planetary Computer STAC queries were run live; nothing was bulk-downloaded. MDPI and DOAJ pages returned HTTP 403 to automated fetches; where that happened, figures come from search snippets and are marked **[reported]**.

## Candidates

### 1. GERD storage and release ledger (top pick for this lane)

- **What it reveals:** an independent estimate, roughly every 6 days, of how much water the Grand Ethiopian Renaissance Dam (GERD) stored or released, from all-weather Sentinel-1 SAR plus pre-impoundment terrain. Users are Sudan's Roseires dam operators and civil protection, who would get an independent upstream signal for pre-releases and evacuation warnings.
- **Why it matters now:** GERD reached full pool on 10 Sep 2025. Sudan flooded in late September and early October 2025. Egypt called Ethiopia's releases "reckless"; Ethiopia says the dam absorbed the flood **[reported: news sources below, not independently checked]**.
  - [Ahram](https://english.ahram.org.eg/NewsContent/1/1234/554319/Egypt/Foreign-Affairs/Egypt-accuses-Ethiopia-of-%E2%80%98reckless%E2%80%99-GERD-manageme.aspx)
  - [Africanews](https://www.africanews.com/2025/10/04/egypt-accuses-ethiopia-of-reckless-nile-management-as-flooding-fears-rise/)
  - [AllAfrica, Ethiopian position](https://allafrica.com/stories/202510060064.html)
- **Observable to output:**
  1. Sentinel-1 backscatter gives the water extent (area A).
  2. The Copernicus DEM (TanDEM-X, acquired about 2011–2015 **[speculation: from memory, unchecked]**, before filling began in 2020) maps area A to water level h.
  3. Integrating that DEM up to h gives volume V(h). Storage change is dV/dt.
- **Key caveat:** storage change is not outflow. Outflow = inflow − dV/dt, and inflow can only be estimated roughly (for example from GPM IMERG rainfall, which is on Planetary Computer).
- **Prior work:**

| Source | Status | Result |
|---|---|---|
| [Remote Sensing 13(4):711, 2021](https://mdpi.com/2072-4292/13/4/711) | Peer-reviewed | Sentinel-1 + SRTM: about 3.584 bn m³ stored, 9 Jul – 30 Nov 2020 **[reported]** |
| Abou Samra & Ali, Egyptian Journal of Remote Sensing and Space Sciences 2021 ([DOAJ](https://doaj.org/article/02171b2566294321aa95c98187e21c09)) | Peer-reviewed | Sentinel-1 VV + ALOS DEM: about 4.12 bn m³, Aug 2020 – Jul 2021 **[reported]** |
| [Ali, Melsen & Teuling, HESS 2023](https://hess.copernicus.org/articles/27/4057/2023/hess-27-4057-2023.html) | Peer-reviewed | Filling strategies from hydrological modelling plus remote sensing |
| [Twente MSc thesis](https://essay.utwente.nl/essays/106406) | Thesis | Sentinel-1 + SWOT + DEM: R² 0.98 against altimetry, but "significant differences in absolute values"; its two-point slope correction overestimated volume change |

- **What would be new:** continuous operational coverage through the 2025 full-pool release and into the 2026 season, tied explicitly to the downstream flood decision. The published papers stop at the early fills.
- **Confounders:**
  - Vegetation bias in the X-band surface model (the valley was forest before clearing).
  - Wind-roughened water that SAR reads as land.
  - SAR layover in steep side valleys.
  - A highly dendritic shoreline, so small area errors become large volume errors.

### 2. Fossil-groundwater mining under Egypt's East Oweinat pivots (Nubian aquifer)

- **What it reveals:** the annual volume of non-renewable groundwater pumped per pivot cluster. A thermal energy balance gives evapotranspiration (ET). With rainfall near zero, ET roughly equals irrigation, which roughly equals abstraction.
- **Users:** Egypt's water ministry, the aquifer-sharing commissions of Libya, Sudan and Chad, and investors.
- **Precedent:** [López Valencia et al., HESS 24:5251 (2020)](https://hess.copernicus.org/articles/24/5251/2020/) (doi:10.5194/hess-24-5251-2020, peer-reviewed). They applied TSEB plus CABLE to more than 5,000 Saudi pivots. Its accuracy figures have not been retrieved yet.
- **Local reference:** an [NRIAG paper](https://nriag.journals.ekb.eg/article_452733_6c2ef678d1fcb8b4ea4d7a80e82b7b40.pdf) reports about 2.02 bn m³/yr net well abstraction in East Oweinat. The units are ambiguous in the snippet.
- **What would be new:** an open, repeatable pivot-level time series for 2013–2026.
- **Confounders:** advected heat inflates ET; irrigation efficiency is unknown; fields lie fallow in cycles.

### 3. Methane attributed to individual facilities (EMIT, Sentinel-5P)

- **Source:** Thorpe et al., Science Advances 2023 ([doi:10.1126/sciadv.adh2391](https://pubmed.ncbi.nlm.nih.gov/37976355/), peer-reviewed). Point sources of about 0.3–73 t CH₄/h; Turkmenistan totals 731 ± 148 t/h.
- **Data access:** EMIT is on NASA Earthdata (free login). Sentinel-5P is on Planetary Computer.
- **Assessment:** strong science, but the field is crowded and novelty is low.

### 4. Gas flaring and industrial activity from Sentinel-3 SLSTR fire radiative power

- **Idea:** fire radiative power (FRP) as a proxy for flare volume, and from that, oil output.
- **Data:** `sentinel-3-slstr-frp-l2-netcdf` is on Planetary Computer.
- **Status:** no primary source has been opened yet. The usual reference is Elvidge's VIIRS Nightfire work.

### 5. Grid outages from VIIRS Black Marble night lights (Sudan or Ethiopia)

- **Source:** Román et al. 2018, Remote Sensing of Environment (not opened). Data is on NASA Earthdata (free login), not checked.
- **Assessment:** well-studied, and there is little ground truth for outages.

### 6. Ground subsidence under infrastructure (EGMS InSAR)

- Europe only, needs a free Copernicus login. Not checked, and outside our region of focus.

## Data access verified (Planetary Computer STAC, anonymous access plus SAS signing)

### GERD (bbox `[34.8, 10.6, 35.8, 11.6]`, point `(35.0, 11.1)`)

| Collection | What was inspected |
|---|---|
| `cop-dem-glo-30` | 4 tiles; item datetime 2021-04-22 (publication date). Signed HEAD on `Copernicus_DSM_COG_10_N11_00_E035_00_DEM.tif` returned 200, a 40.8 MB COG |
| `sentinel-1-rtc` (10 m, VV/VH, terrain-corrected) | 25 scenes Jun–Sep 2020; 46 scenes Jul–Oct 2025 (covers the flood window); 54 scenes Jun 2026 – 5 Dec 2026 (latest S1C 2026-11-24, S1D 2026-11-23). Signed HEAD on a VV asset returned 200. **Note:** lane C found that `msft:requires_account: true` applies to this collection. Confirm before relying on it |
| `sentinel-2-l2a` | More than 100 scenes with under 20% cloud since Nov 2025; latest 2026-12-04 |
| `jrc-gsw` | 1 tile (`30E_20Nv1_3_2020`) |
| `sentinel-3-sral-lan-l2-netcdf` | 0 items at the point. Do not rely on it |

- **Validation target:** DAHITI (DGFI-TUM) target [27208, "Grand Ethiopian Renaissance Dam, Reservoir"](https://dahiti.dgfi.tum.de/27208/).
  - Water level from altimetry: 161 points, 2018-11-23 to 2026-10-19.
  - Optical surface area: 166 points, up to 2025-06-06.
  - There is no volume series. Downloading probably needs a free registration (not tested).

### East Oweinat (point `(28.6, 22.6)`)

- `landsat-c2-l2` with the thermal band `lwir11`: 20 scenes with under 10% cloud from Jun to Dec 2026 (latest LC09 2026-11-26), and 29 scenes from Apr to Dec 2013, so a long baseline exists.
- `sentinel-2-l2a`: 8 scenes in Nov 2026.
- **Validation:** the FAO WaPOR v3 public API needs no key. Mapset `L2-AETI-A` (annual actual ET at 100 m) lists rasters for 2022–2025. A HEAD request on the 2025 GeoTIFF returned 200, but the file is 10.1 GB. Window-read it only if it is a COG (not verified).

## Smallest experiments that could disprove each idea

- **GERD:** convert Sentinel-1 water area to water level through the pre-impoundment DEM and compare with DAHITI altimetry on matching dates.
  - If the RMSE is above about 3–5 m, or the seasonal timing is wrong, the volume series is not credible. Fall back to reporting area only.
  - Also check that the full-pool volume lands near the design capacity. About 74 bn m³ was quoted from memory and needs a source.
- **Oweinat:** compare annual ET per pivot against WaPOR AETI. This is a model-to-model comparison, not ground truth.

## Demo and Chalk role

- **GERD demo:** a Sentinel-1 time-lapse with the DEM "bathtub" filling, next to a dV/dt bar chart.
  - Mark 10 Sep 2025 (full pool) and the storage drop in late September and early October.
  - Show the Sudan flood headlines on the same time axis.
- **Chalk role:**
  - A `Reservoir` entity with area, level, volume and dV/dt as expression features.
  - Windowed storage change over 7 and 30 days.
  - A query answering "how much was released this week?"
- **Oweinat demo:** pivots coloured by cumulative fossil water pumped since 2013.

## Evidence gaps

- Full texts of the two 2021 GERD papers have not been obtained.
- There is no published accuracy figure for DEM-based GERD volume.
- DAHITI download terms and partial reads of the WaPOR file have not been tested.
- The Copernicus DEM acquisition years are stated from memory, not checked in its documentation.
