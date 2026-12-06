# Datasets & Access for an Arctic Sea-Ice Navigation Prototype (as of 2026-12-05)

Legend: **[V]** = verified this session from the source page/API/search result. **[U]** = from prior knowledge, NOT verified this session. Check these before you rely on them.

## Q1. Which training dataset (labels + SAR) is usable tonight, and how big is it?

### Takeaway
AI4Arctic Sea Ice Challenge (AutoICE) is the only ready-made labeled SAR sea-ice dataset that fits a hackathon. It is CC BY 4.0, needs no account, and comes as NetCDF over plain HTTP via figshare. The Ready-To-Train (RTT) version is ~60 GB. The raw version is ~261 GB. A useful subset (30–80 scenes, roughly 3–8 GB) can be downloaded per file within minutes.

### Cited Findings
- The **Raw** AI4Arctic Sea Ice Challenge Dataset (v3, DOI 10.11583/DTU.21284967.v3) is **CC BY 4.0**. It has 22 files (21 ZIPs plus a PDF manual) totalling **260,962,057,932 B (~261 GB)**. Example ZIPs are 12.5 GB and 8.7 GB. — [figshare API 21284967](https://api.figshare.com/v2/articles/21284967) [V]
- Both versions contain **512 training scenes plus 20 test scenes**. The test scenes have no labels. Scenes run **2018-01-08 to 2021-12-21**. Inputs are **Sentinel-1 SAR, AMSR2 PMW, distance-to-land and NWP (ERA5) variables**. Labels are **DMI (Greenland Ice Service) and Canadian Ice Service ice charts** for **SIC, SOD (stage of development) and FLOE (floe size)**. — [figshare API 21284967](https://api.figshare.com/v2/articles/21284967) [V]
- The **Ready-To-Train** dataset (v3, DOI 10.11583/DTU.21316608) is CC BY 4.0, **60,215,577,339 B (~60.2 GB)**, and downsampled from **40 m to 80 m pixel spacing**. It is standard-scaled, with charts converted to targets, NaNs removed and masks aligned. v3 removed one scene with a faulty chart. v2 added 20 scenes and switched SOD/FLOE to a 65% dominant-ice threshold. — [figshare API 21316608](https://api.figshare.com/v2/articles/21316608) [V]
- RTT files are named `YYYYMMDDTHHMMSS_{dmi|cis}_prep.nc`, at about **27–146 MB per scene** (e.g. 145.7 MB, 108.6 MB, 26.8 MB, 94.7 MB). Each file downloads individually from `https://ndownloader.figshare.com/files/<id>`, and the API listing gives an MD5 for each. — [figshare API 21316608](https://api.figshare.com/v2/articles/21316608) [V]
- There is a separate **RTT test set** with labels (released after the challenge). — [figshare 21762830](https://figshare.com/articles/dataset/Ready-To-Train_AI4Arctic_Sea_Ice_Challenge_Test_Dataset/21762830) [V exists; size not checked]
- Collection page: [data.dtu.dk collection 6244065](https://data.dtu.dk/collections/AI4Arctic_Sea_Ice_Challenge_Dataset/6244065). Note that data.dtu.dk returned **HTTP 403 to automated fetch**, but the figshare API works. [V]
- There is a **Hugging Face mirror (TorchGeo)**: `torchgeo/ai4artic-sea-ice-challenge`, with `train.tar.gzaa` at 42.9 GB and `train.tar.gzab` at 16.7 GB (~59.6 GB, which is probably the RTT). It is all-or-nothing tarballs, so it is worse for subsetting. — [HF](https://huggingface.co/datasets/torchgeo/ai4artic-sea-ice-challenge/tree/main) [V via search snippet]
- One arXiv paper reports 513 train scenes rather than 512, which reflects the v2/v3 difference. — [IceBench arXiv 2503.17877](https://arxiv.org/pdf/2503.17877) [V snippet]
- Official starter kit (U-Net baseline, loaders, the challenge metric of R² for SIC and weighted F1 for SOD/FLOE): `github.com/astokholm/AI4ArcticSeaIceChallenge` [U]. RTT variables include `nersc_sar_primary` (HH), `nersc_sar_secondary` (HV), `sar_incidenceangle`, `distance_map`, `btemp_*` AMSR2 channels and ERA5 `u10m/v10m/t2m/tcwv/tclw`, with targets `SIC`, `SOD`, `FLOE`. [U]

### Inferences
- To pull a subset tonight, call `GET https://api.figshare.com/v2/articles/21316608/files?page_size=1000`, pick about 50 scenes (mix `cis_` for the Canadian Arctic/NWP and `dmi_` for Greenland), then `requests`/`aria2c` them in parallel. That is about 4–5 GB and takes minutes on a datacenter link, so do it directly inside a Chalk sandbox/GPU function.
- For the **CIS scenes (Canadian Arctic = NWP area)**, filter on `_cis_` in the filename to keep the story NWP-focused.
- Pixel count: an 80 m scene is about 5000×5000 px (~2500×2500 after 2× more downsampling). A U-Net on 256–512 px patches trains well on one A10/A100/H100 in 1–3 h.

### Gaps
- I did not get an exact count of RTT files or the test-set size (the listing was truncated).
- The URL and current state of the starter-kit repo were not verified.

## Q2. Where can we get raw / NRT Sentinel-1 EW, RCM and other SAR over the Arctic?

### Takeaway
Sentinel-1 EW GRD is free everywhere. Planetary Computer includes EW without a login, though its RTC product is IW only. ASF needs a free, instant Earthdata login through `earthaccess`/`asf_search`. CDSE needs a free account. RCM imagery needs an EODMS registration, but there is an open, gridded **RCM/S1 sea-ice motion** product. For a demo, take the **one or two most recent EW scenes** along the route (about 1 GB each as a zipped SAFE [U]).

### Cited Findings
- The Planetary Computer `sentinel-1-grd` collection lists instrument modes **"IW","EW","SM"**. PC **RTC is IW-only**, so EW has to be calibrated and geocoded yourself. — [PC STAC collection](https://planetarycomputer.microsoft.com/api/stac/v1/collections/sentinel-1-grd) (via search summary) [V]
- EW is 5 sub-swaths at about 20×40 m resolution. ESA positions it for ice and polar maritime services. Between Dec 2021 and Mar 2025 only S1A was flying, so revisit was sparser. S1C launched in Dec 2024 and restored the pair. — [Planet docs S1 GRD](https://docs.planet.com/data/public-data/copernicus/sentinel-1-grd/) [V]
- ASF DAAC distributes S1A/B/C/D GRD collections with global (90N–90S) coverage through NASA Earthdata, e.g. `ASF Sentinel-1D DP GRD High`. — [Earthdata catalog](https://www.earthdata.nasa.gov/data/catalog/asf-sentinel-1d-dp-grd-high-1) [V that S1D collections exist]
- Copernicus Data Space Ecosystem: free account, STAC at `stac.dataspace.copernicus.eu`, OData, S3 at `eodata.dataspace.copernicus.eu`. EW GRDM files are about 300–1000 MB. NRT products arrive within a few hours of sensing. [U]
- AWS `sentinel-s1-l1c` (requester-pays, COG GRD): I am not sure EW is included there. [U, likely IW-heavy]
- **RCM**: public users need an **EODMS account**, and access is tiered (public vs vetted). — [CSA RCM data](https://data.asc-csa.gc.ca/en/dataset/64927856-8o0t-5u1o-987izna480aa45), [CSA access](https://www.asc-csa.gc.ca/eng/satellites/radarsat/access-to-data/about.asp) [V]. **RCM CEOS ARD on AWS** covers the Canadian *landmass*, so it is not sea ice. — [AWS registry](https://registry.opendata.aws/rcm-ceos-ard/) [V]
- **RCMS1SIM**, the RCM/Sentinel-1 Sea Ice Motion product, is pan-Arctic ice velocity (speed, direction and uncertainty) on the Open Government portal. — [open.canada.ca](https://open.canada.ca/data/en/dataset/22aa3b41-425f-4f67-9747-f097c00e3eb1) [V]

### Inferences
- Lowest-friction path tonight: `pystac_client` against PC with `collections=["sentinel-1-grd"]`, filtering `sar:instrument_mode == "EW"` plus a route bbox and date. Then `planetary_computer.sign` and read the HH/HV COGs with rioxarray. No account is needed. Run AI4Arctic-trained inference on it, but match the AI4Arctic preprocessing (NERSC noise-corrected σ0 in dB, 80 m) as best you can.

### Gaps
- I did not check how many PC EW items lie north of 70N in recent months (PC GRD ingest has historically focused on land/IW).
- I did not verify current CDSE NRT latency or EW file sizes.

## Q3. Gridded ice products (concentration, thickness, drift, forecast) for routing

### Takeaway
For the routing cost field, use **CMEMS ARC MFC (TOPAZ) 6 km analysis+10-day forecast**. It gives SIC, thickness, drift and type in one dataset and needs a free instant account plus the `copernicusmarine` toolbox. Add **Bremen AMSR2 ASI 3.125 km** (anonymous HTTP, daily) for sharper observed SIC, and **OSI SAF** (CMEMS or THREDDS) for observed drift and type. Thickness observations (CS2SMOS) are winter-only and weekly, and their operational status is uncertain.

### Cited Findings
- **CMEMS `ARCTIC_ANALYSISFORECAST_PHY_002_001`**: runs daily and gives a **10-day forecast** (10-member mean), with sea ice from CICE v5.1, on a **6 km polar-stereographic** grid. Variables include **SIC, sea-ice thickness, ice velocity (drift) and ice type**. — [CMEMS product](https://data.marine.copernicus.eu/product/ARCTIC_ANALYSISFORECAST_PHY_002_001), [PUM](https://documentation.marine.copernicus.eu/PUM/CMEMS-ARC-PUM-002-001.pdf) [V]. The system is TOPAZ5 (HYCOM + 100-member EnKF). — [CMEMS description](https://data.marine.copernicus.eu/product/ARCTIC_ANALYSISFORECAST_PHY_002_001/description) [V]. A daily dataset id is `cmems_mod_arc_phy_anfc_6km_detided_P1D-m`. — [ARC MFC validation](https://cmems.met.no/ARC-MFC/V3Validation/SeaIceThick/index.html) [V; confirm exact var names `siconc`, `sithick`, `vxsi`, `vysi` [U]]
- The product page showed a temporal extent ending 17 Feb 2026, which is probably a stale page. Confirm with `copernicusmarine describe`. [V that there is a discrepancy]
- The reanalysis is `ARCTIC_MULTIYEAR_PHY_002_003` (SIC, thickness, drift), useful for "historical season" demos. — [CMEMS](https://data.marine.copernicus.eu/product/ARCTIC_MULTIYEAR_PHY_002_003/description) [V]
- Access: `pip install copernicusmarine`, `copernicusmarine login`, then `copernicusmarine.open_dataset(dataset_id=..., minimum_longitude=..., ...)` for lazy xarray via ARCO Zarr, or `subset()` to download NetCDF. Registration is free and instant. [U, standard toolbox behavior]
- **OSI SAF NRT via CMEMS `SEAICE_GLO_SEAICE_L4_NRT_OBSERVATIONS_011_001`**: concentration, edge, type and drift. Arctic drift is daily on a **62.5 km** grid with a 2-day span (`osisaf_obs-si_glo_phy-sidrift_nrt_nh_P1D-m`), and there is a type dataset `osisaf_obs-si_glo_phy-sitype_nrt_nh-P1D`. — [CMEMS 011_001](https://data.marine.copernicus.eu/product/SEAICE_GLO_SEAICE_L4_NRT_OBSERVATIONS_011_001/description) [V]
- **OSI SAF THREDDS** (anonymous OPeNDAP), e.g. `thredds.met.no/thredds/dodsC/osisaf/met.no/ice/conc_nh_pol_agg` (NH SIC, 10 km polar stereographic, aggregated). It is also mirrored on NOAA PolarWatch ERDDAP as `eumetsat_osisaf_grid_nh_ps`. — [PolarWatch ERDDAP](https://polarwatch.noaa.gov/erddap/info/eumetsat_osisaf_grid_nh_ps/index.html) [V]. OSI SAF licence is **CC BY 4.0**. — [OSI-407 page](https://osi-saf.eumetsat.int/products/osi-407) [V]. (OSI-407 medium-res drift is discontinued.)
- **Bremen AMSR2 ASI**: anonymous HTTP/FTP at `data.seaice.uni-bremen.de`. The Arctic 3.125 km daily grid is at `/amsr2/asi_daygrid_swath/n3125/YYYY/mon/Arctic3125/`, with **HDF, GeoTIFF and PNG** files and the 2026 directories present. A swath product in NetCDF is also available. — [Bremen archive](https://seaice.uni-bremen.de/data-archive), [n3125 2026 listing](https://data.seaice.uni-bremen.de/amsr2/asi_daygrid_swath/n3125/2026/mar/Arctic3125), [swath readme](https://data.seaice.uni-bremen.de/amsr2/asi_daygrid_swath/swath/Readme_AMSR_ASI_swath.txt) [V]. A 6.25 km product (`n6250`) also exists [U]. Each daily Arctic GeoTIFF is a few MB [U]. Files are updated daily, about 1 day behind [U].
- **NSIDC MASIE-NH (G02186)**: daily **4 km** (1 km since 2014) ice extent and edge from the US NIC IMS analysis. Formats are ASCII, GeoTIFF, PNG, shapefile and KML, at `https://noaadata.apps.nsidc.org/NOAA/G02186/` (anonymous HTTPS, with optional registration). It is updated nightly, and gaps can occur. — [NSIDC G02186](https://nsidc.org/data/g02186), [MASIE viewer](https://nsidc.org/data/masie) [V]
- **NSIDC AMSR2 AU_SI12** (12.5 km daily SIC, via `earthaccess` with a free Earthdata login), the **Sea Ice Index G02135** (25 km, anonymous HTTPS) and **Polar Pathfinder drift NSIDC-0116** (25 km daily, lagged ~1 yr): all [U] this session.
- **CS2SMOS** (AWI, CryoSat-2+SMOS) is a weekly Arctic thickness product on the 25 km EASE2 grid (a newer version is 12.5 km), with anonymous FTP at `ftp.awi.de/sea_ice` / `data.seaiceportal.de`. **Winter-only (Oct–Apr)**. AWI states that operational L3 processing for 2024/25 **ended 15 Apr 2025**, and the 2025/26 status is unclear. — [AWI CS2SMOS](https://spaces.awi.de/display/CS2SMOS), [ESA catalog](https://earth.esa.int/eogateway/catalog/smos-cryosat-l4-sea-ice-thickness) [V]
- **ICESat-2 ATL07/ATL10** (along-track freeboard, via earthaccess `short_name="ATL10"`) are profile tracks, not maps, so they are not useful for a route map tonight. [U]
- **MODIS/VIIRS IST (MOD29/MYD29, VNP29 / VJ129)** (1 km, via earthaccess), Sentinel-3 SLSTR IST and Landsat are cloud-limited and dark in polar night. In **December the Arctic is in polar night**, so optical is useless and thermal IST is cloud-contaminated. [U]

### Inferences
- In Dec 2026 the NWP and NSR are frozen. A credible demo date is therefore a historical **late Aug–early Oct** shipping-season date (e.g. Sept 2024/2025) from the CMEMS reanalysis or analysis archive, or "today" for an ice-class vessel showing why the route is closed.
- Volume for one route-day: the CMEMS ARC subset (NWP bbox, about 4 vars × 1 day × 6 km) is under 50 MB. Bremen 3.125 km GeoTIFF is about 5–10 MB. MASIE shapefile is about 1 MB. A 10-day forecast stack is about 100–300 MB.

### Gaps
- Exact CMEMS variable names and current temporal extent were not verified.
- I did not confirm Bremen NetCDF availability for n3125, or NRT latency.

## Q4. Ice charts (expert labels / operational truth)

### Takeaway
CIS SIGRID-3 regional charts are openly archived at NSIDC (G02171, weekly, 2006–). The latest charts are on the CIS HTTP server. US NIC and DMI charts are also public. AARI charts exist but are harder to access [U]. Charts are polygons ("egg code"), so labels are coarse, polygon-mixed and partly subjective.

### Cited Findings
- **NSIDC G02171**: CIS Arctic Regional Sea Ice Charts in **SIGRID-3 shapefile**, **weekly, 2006-01-01 to present**, one .tar per region and date. — [NSIDC G02171](https://nsidc.org/data/G02171) [V]. (UCAR lists an end of 2022-02-14, which conflicts and is probably stale. — [UCAR CDG](https://climatedataguide.ucar.edu/taxonomy/term/1532))
- The latest CIS SIGRID-3 charts are at **`https://ice-glaces.ec.gc.ca/prods/sigrids/`**. — per [NSIDC G02171](https://nsidc.org/data/G02171) [V]
- The CIS archive has GIF, shapefile and E00 weekly regional charts. The open.canada.ca record mentions only GIF/E00. — [CIS archive overview](https://www.canada.ca/en/environment-climate-change/services/ice-forecasts-observations/latest-conditions/archive-overview.html), [open.canada.ca](https://open.canada.ca/data/en/dataset/2dbe89e4-2b1a-4253-a552-86a26296900e) [V]
- US NIC Arctic weekly/daily charts (shapefile, SIGRID-3) are at `usicecenter.gov/Products`, and DMI Greenland charts are at `ocean.dmi.dk` / CMEMS SEAICE_ARC_PHY_AUTO_L4 and SEAICE_ARC_SEAICE_L4_NRT_OBSERVATIONS_011_002 (DMI/MET Norway ice charts). AARI charts (Russian Arctic) are on `aari.ru` / WMO GDSIDB. All [U].

### Inferences
- For the NSR, the NIC pan-Arctic charts are the easiest public "truth". For the NWP, use CIS.

### Gaps
- I did not verify current NIC/DMI/AARI endpoints or licences.

## Q5. AIS / vessel traffic (baseline routes for fuel/time savings)

### Takeaway
There is no free, global, Arctic-wide historical AIS that you can grab tonight. Danish Maritime Authority (DMA) CSVs (Danish waters) and the Norwegian 12 nm public CSV are free but outside the NWP/NSR. **MarineCadastre 2024+ excludes Alaska.** Use GFW, or synthesize the baseline route (e.g. the standard NWP/NSR reference track) and cite CHNL or PAME statistics for the traffic story.

### Cited Findings
- **MarineCadastre 2024 national AIS: "All data records for Alaska ... have been filtered out"** at the request of the Alaska Marine Data Exchange. There are 2024 daily points and 2024–2025 monthly tracks as experimental **GeoParquet** on Azure blob. — [NOAA InPort 73064](https://www.fisheries.noaa.gov/inport/item/73064), [GitHub ocm-marinecadastre](https://github.com/ocm-marinecadastre/ais-vessel-traffic) [V]. Earlier years (≤2023) did include Alaska/Bering [U].
- The Marine Exchange of Alaska published a 2024 Bering Strait/Arctic transit report. Detailed data is available on request (info@mxak.org). — [akleg.gov doc](https://www.akleg.gov/basis/get_documents.asp?docid=3195) [V via snippet]
- **DMA (Denmark)**: historical AIS is **free as CSV**, with a worldwide free reuse right if the source is credited. One day is about 2.6 GB (per a third-party page). Live feeds are paid. Coverage is Danish waters, so not Greenland/Arctic [inferred]. — [DMA AIS data](https://www.dma.dk/safety-at-sea/navigational-information/ais-data), [conditions](https://dma.dk/safety-at-sea/navigational-information/download-data/conditions-for-the-use-of-data) [V]
- **Kystverket (Norway)**: the public CSV for ships over 45 m inside the 12 nm limit is at `https://ais-public.kystverket.no/ais-download/` under an open licence. Full (satellite) data needs a registration with a stated reason. Historic AIS (HAIS, GeoParquet) is at hais.kystverket.no / kystdatahuset.no. The BarentsWatch open AIS API holds only 14 days. — [Kystverket access](https://www.kystverket.no/en/sea-transport-and-ports/ais/access-to-ais-data/), [data.norge.no](https://data.norge.no/en/datasets/03bdbcf2-ff09-4315-821c-eaa4711ac81f/automatisk-identifikasjonssystem-ais-shipsposisjoner-nedlasting-12nm-fra-grunnlinja), [BarentsWatch](https://developer.barentswatch.no/docs/AIS/live-ais-api) [V]
- **Global Fishing Watch**: has a free API token (non-commercial), vessel presence/tracks and a gridded AIS fishing/presence dataset. **CHNL / NSR Information Office**: NSR transit statistics (permits and voyages) on `arctic-lio.com`. **PAME ASTD**: Arctic Ship Traffic Data, by application. All [U].

### Inferences
- For the demo, hard-code 1–3 historical transits (e.g. a known NSR voyage) as the baseline, then compare against the ice-aware optimized route. Speed-vs-ice relationships come from literature (POLARIS / RIO) rather than AIS.

### Gaps
- I did not verify GFW, CHNL or ASTD access terms, or whether MarineCadastre 2023 Alaska data is downloadable.

## Q6. Ancillary (ERA5, bathymetry, coastlines) and minimal volumes / pitfalls

### Takeaway
ERA5 (CDS, free account) and IBCAO/GEBCO are standard. AI4Arctic already bundles ERA5. Minimal volumes are small: about 5 GB for fine-tuning and under 1 GB for a route demo.

### Cited Findings / Notes (all [U] unless marked)
- **ERA5**: Copernicus CDS (`cdsapi`, free account and licence acceptance) and also ARCO-ERA5 Zarr on Google Cloud (`gs://gcp-public-data-arco-era5`, anonymous) [U]. You need 10 m wind for drift and fuel resistance.
- **IBCAO v5** (Arctic, 100 m–200 m grid, polar stereographic EPSG:3996) and **GEBCO 2024/2025** (15 arc-sec, global, about 7.5 GB NetCDF; regional subsets via the GEBCO download app) [U]. Use them for draft/shallow-water masks (the NSR's Sannikov/Dmitry Laptev straits, about 13 m depth).
- **Coastlines**: Natural Earth 10 m, or GSHHG / OSM land polygons [U]. AI4Arctic includes a distance-to-land map. [V, see Q1]
- **AI4Arctic labels from charts**: SIC, SOD, FLOE. [V]

### Inferences: minimal volumes
- **(a) U-Net fine-tune on one GPU in a few hours**: 40–80 RTT scenes (about 4–8 GB; scenes are 27–146 MB each per [figshare](https://api.figshare.com/v2/articles/21316608)), plus 5–10 held-out scenes or the labeled test set. Train on HH/HV + incidence angle (+ optionally AMSR2 18/36 GHz and distance map), 256 px patches, 2× downsample (160 m), 20–40 epochs. Expect about 1–2 h on an A100. Full RTT (60 GB) is feasible to download but unnecessary.
- **(b) NWP route demo for one date**: CMEMS ARC 1 day, NWP bbox (~60–140W, 65–80N), with siconc/sithick/vxsi/vysi at about 10–50 MB. Add Bremen ASI 3.125 km for that day (~5–10 MB), 1–3 S1 EW scenes for "model inference" visuals (~1–3 GB raw; or PC COGs read windowed at 100 m, ~100 MB), IBCAO subset (~100 MB) and a coastline (~10 MB). **Total under 1 GB** without SAR, or about 1–3 GB with it.

### Pitfalls
- **Projections**: CMEMS ARC uses its own polar stereographic grid (sometimes 2D lat/lon). OSI SAF uses EPSG:3411/LAEA EASE2 variants, NSIDC uses EPSG:3413 (NSIDC polar stereographic north), CS2SMOS uses EASE2 (EPSG:6931), and S1 GRD is in slant/ground-range swath geometry with GCPs. Reproject everything to **EPSG:3413** before building the routing graph. Use great-circle / geodesic edge costs, and handle the antimeridian (NSR crosses 180°). [U]
- **EW noise floor**: the HV channel of S1 EW has strong thermal-noise banding and scalloping at sub-swath seams, especially at low backscatter over open water and thin ice. AI4Arctic uses NERSC-denoised σ0. Raw GRD fed to the model needs denoising (ESA SNAP thermal-noise removal or the NERSC `sentinel1denoised` package) or inference quality drops. [U] Incidence-angle dependence of HH (about 0.2 dB/°) also matters. [U]
- **Label coarseness**: ice-chart polygons assign one egg code (partial concentrations and stages) to large areas. AI4Arctic SOD/FLOE use the dominant class at a 65% threshold [V, figshare v2 note]. Pixel-level labels are therefore blocky, and boundary pixels are noisy. Expect high SIC R² but blurry edges. Charts can also be offset in time from the SAR scene (hours).
- **Season/polar night**: Dec = polar night, NWP/NSR closed. Optical and thermal (MODIS/VIIRS/Landsat/SLSTR) are useless now. SAR and PMW work year-round. [U]
- **AMSR2 resolution** (~5–50 km footprints) is far coarser than SAR. It is fine for the routing cost field but misses leads and narrow channels. [U]
- **CMEMS TOPAZ thickness** is model output with biases in thin ice (validated against SMOS). — [ARC MFC validation](https://cmems.met.no/ARC-MFC/V3Validation/SeaIceThick/index.html) [V]
- data.dtu.dk blocks bot fetches (403). Use the figshare API/ndownloader. [V]
- Dec 2021–Mar 2025 S1 single-satellite gap means sparser EW coverage. — [Planet docs](https://docs.planet.com/data/public-data/copernicus/sentinel-1-grd/) [V]

### Gaps
- No timing benchmark exists for U-Net training on AI4Arctic for Chalk GPU types. The estimates above are inferences.
- GEBCO/IBCAO current versions and sizes were not verified this session.

### Quick-access summary table

| Dataset | Access | Latency | Res | Pull tonight? |
|---|---|---|---|---|
| AI4Arctic RTT (60 GB, 512+20 scenes) | anon HTTP figshare, CC BY 4.0 [V] | archive 2018–21 | 80 m | Yes (subset) |
| S1 EW GRD | PC anon STAC [V EW listed]; ASF earthaccess; CDSE account | NRT hours [U] | ~40 m (EW medium) | Yes, 1–3 scenes |
| CMEMS ARC 002_001 | free account + `copernicusmarine` [V product] | daily, 10-day fc [V] | 6 km [V] | Yes |
| OSI SAF SIC/type/drift | THREDDS anon / CMEMS [V] | daily NRT | 10 km / 62.5 km drift [V] | Yes |
| Bremen AMSR2 ASI | anon HTTP [V] | ~1 day [U] | 3.125 km [V] | Yes |
| MASIE-NH | anon HTTPS NOAA@NSIDC [V] | nightly [V] | 4 km / 1 km [V] | Yes |
| CIS SIGRID-3 charts | NSIDC G02171 / CIS HTTP [V] | weekly [V] | polygons | Yes |
| CS2SMOS thickness | anon FTP AWI [V] | weekly, winter, ops ended Apr 2025? [V] | 25/12.5 km | Maybe (archive) |
| RCM imagery | EODMS registration [V] | — | — | Unlikely; RCMS1SIM drift open [V] |
| AIS Arctic | DMA/Kystverket free but non-Arctic; MarineCadastre excludes AK 2024+ [V] | — | — | Synthetic baseline |
| ERA5 | CDS account / ARCO Zarr [U] | ~5 days [U] | 0.25° | Yes (bundled in AI4Arctic) |
