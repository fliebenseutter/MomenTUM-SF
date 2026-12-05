# Lane B notes (fabianfrankwerner): maritime activity, AIS/SAR/optical fusion, and economic indicators

Full lane notes from fabianfrankwerner's 2026-12-06 run, made with Claude Code research agents. The structured summary is in [B.md](../../../B.md). Labels: figures with an opened link or a query shown are **[verified]**; **[reported]** means taken from a search snippet or a page that was not opened.

Research pass on 2026-12-06. Data checks were run live. Paper figures come from pages that were opened unless marked **[reported]**.

## Data access verified

- **Danish Maritime Authority (DMA) AIS**
  - The download page, aisdata.ais.dk, is a JavaScript listing over the S3 bucket `http://aisdata.ais.dk.s3.eu-central-1.amazonaws.com/`. List it with `?list-type=2&prefix=aisdk-2026-11`.
  - Recent files are one zip per day, about 570–630 MB (567–629 MB observed for 2026-11-17 to 12-02); the oldest years are monthly files. Coverage runs from 2006 to **`aisdk-2026-12-02.zip`**, so the archive lags real time by about 4 days. Every day from Nov 20 to Dec 2, 2026 was confirmed present.
  - Each zip holds a CSV with 26 columns, including Timestamp, MMSI, Lat/Lon, SOG, COG, **Heading**, Ship type, Width, Length, **Draught**, Destination, and the GPS antenna offsets A–D. That gives ground truth for heading, speed and length.
  - No login is needed. **The licence text was not found on the page; check it before use.**
- **NOAA MarineCadastre AIS**
  - The 2024 index (`coast.noaa.gov/htdata/CMSP/AISDataHandler/2024/index.html`) lists daily zips (2024 was a leap year, so expect 366; count not rechecked).
  - The 2025 index returns 404, and a HEAD request on a 2024 file also returned 404, so the URL pattern is unverified.
  - DMA is the better source for today.
- **Planetary Computer STAC, Great Belt** (bbox `[10.5, 55.0, 11.2, 55.6]`)

| Collection | Scenes found |
|---|---|
| Sentinel-2 L2A | **`S2A_MSIL2A_20261128T102311_R065_T32UPG_20261128T151506`** (cloud 8.5%, 10:23 UTC); S2B T32UPG 2026-11-21 (cloud 2.5%); T32UPG/UPF 2025-06-14 (cloud 0.008%) and 2025-06-12 (cloud 0.3%) |
| Sentinel-1 GRD IW VV+VH | **S1C 2026-12-02 05:24 UTC**; S1D 2026-12-01 05:32; S1C 2026-11-30 05:40 and 16:52 |

  - Every scene date above has a DMA daily file, so AIS and imagery overlap in both time and place.
  - The Sentinel-2 assets include B01–B12, SCL and visual.
  - Planetary Computer has no `sentinel-2-l1c`. Earth Search does (checked: `S2A_32UPF_20250612_0_L1C`).
- **Global Fishing Watch API**
  - Needs a token and is licensed for non-commercial use only.
  - The documentation mentions radar "dark vessel" detections through 4Wings, but the dataset IDs and their latency were not confirmed.

## Candidates

### 1. Vessel speed and heading from a single Sentinel-2 image (top pick)

- **What it reveals:** one image at 10:23 UTC captures every vessel's speed and heading, because the sensor records each colour band at a slightly different moment. Comparing these estimates with AIS flags inconsistent reports and ships with no AIS at all.
- **Users and decision:** coast guards and sanctions analysts deciding which vessel to inspect.
- **Physics:** band capture times, measured from B02 (blue):

| Band | Offset from B02 |
|---|---|
| B08 | 0.263 s |
| B03 | 0.527 s |
| B04 | 1.005 s |
| B11 | 1.468 s |
| B12 | 2.085 s |

  - Speed is the position shift divided by the time offset; heading is the direction of the shift.
  - Over about 1 s, a ship at 10 m/s moves 10 m, which is one 10 m pixel. Slow ships therefore need the shift measured to a fraction of a pixel.
- **Evidence:** Heiselberg 2019, *Sensors* 19:2873 ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC6651096/), doi:10.3390/s19132873, peer-reviewed), using L2A imagery (the paper uses Øresund and Channel scenes; where each ship example was taken is not stated).

| Ship | Image estimate | AIS | Note |
|---|---|---|---|
| 1 | 15 ± 1 kph | 15 kph | |
| 2 | 30 ± 4 kph | 25 kph | After wake correction |
| 3 | 29 ± 3 kph | 30 kph | |

  - **Only 3 ships were validated.** The author says many more are needed and gives a limit of about 5–10 kph.
- **Confounders:**
  - The wake pulls the measured centre of the ship backwards by a different amount in each band (fix: track the bow).
  - Slow ships.
  - Currents.
  - Clouds.
- **Prior work:** Ai2/Skylight estimate speed and heading with machine learning. Global Fishing Watch calls its Sentinel-2 speeds "rough" ([technical documentation](https://globalfishingwatch.github.io/GFW_technical_documentation/files/s2-vessel-detections.html)).
- **What would be new:** physics-only speed estimates validated against hundreds of AIS-matched ships instead of 3, with error bars.
- **Smallest experiment that could disprove it:**
  1. Take scene `T32UPG` from 2026-11-28 and the DMA file for 11-28, and interpolate the AIS tracks to the image time.
  2. Detect bright objects on water with a B08 threshold.
  3. Cross-correlate B02 against B04 within each ship's image chip.
  4. Compare the result with AIS speed over ground (SOG) and course over ground (COG).
  - **Kill rule:** speed error above about 2 m/s, or heading no better than chance.
- **Demo:** ships drawn as arrows from the image next to AIS arrows; a scatter of image speed against AIS speed; unmatched detections in red as "dark".
- **Possible extension:** aircraft over the same tiles leave colour "rainbow" streaks about 250 m long. Heiselberg reports altitude and speed close to ADS-B. Free ADS-B history was not verified (OpenSky needs research access).

### 2. Dark-vessel census in the Danish straits (Sentinel-1 SAR against AIS)

- **What it reveals:** ships that the radar sees but that send no AIS, passing through the Baltic shadow-fleet chokepoint.
- **Users and decision:** Danish and EU maritime authorities deciding whom to hail or board.
- **Evidence:** Paolo et al. 2024, *Nature* 625:85 ([article](https://www.nature.com/articles/s41586-023-06825-8), doi:10.1038/s41586-023-06825-8, peer-reviewed). It found about 75% of industrial fishing and about 25% of other vessel activity was not publicly tracked (2017–2021).
- **Confounders:**
  - Small boats that are not required to carry AIS.
  - Radar returns from wind turbines and bridges (mask them with a median over several dates).
  - Azimuth ghosts, which are false echoes in SAR images.
- **Pretrained detectors:**
  - xView3 winning solution, CircleNet with code, weights and Docker image `ekhvedchenyateam/xview3:72`: [BloodAxe/xView3-The-First-Place-Solution](https://github.com/BloodAxe/xView3-The-First-Place-Solution).
  - [xView3 reference implementation](https://github.com/DIUx-xView/xview3-reference).
  - Ai2's Sentinel-1 and Sentinel-2 detectors (arXiv 2312.03207, preprint). Their Hugging Face weights were not verified.
- **What would be new:** coverage of the Danish straits with only about a 4-day lag, using the full-rate DMA feed, and ship length cross-checked against the size of the radar return.
- **Smallest experiment that could disprove it:** compare the S1C scene from 2026-12-02 05:24 with the DMA file for the same day. If, after masking, nearly every detection matches an AIS track within about 1 km and ±10 min, there is no story.
- **Demo:** a radar backscatter map with matched ships in green and unmatched ships in red.

### 3. Surface current from Kelvin-wake speed minus AIS speed over ground

- **Physics:** the transverse wavelength of a ship's wake is λ = 2πV²/g, which gives the ship's speed through the water. Subtracting AIS speed over ground leaves the surface current.
- **Evidence:** Haakman et al. 2024, *Remote Sensing of Environment* (peer-reviewed; only the abstract was read). They measured 81 wakes in 25 Sentinel-2 images over Gibraltar ([TU Delft record](https://repository.tudelft.nl/record/uuid:78621047-5aa1-40a5-8acd-853e6c8b5800)).
- **Assessment:** wakes are often not visible, so this is risky in 5 hours.

### 4. Checking whether a ship's reported AIS draught is honest

- **Idea:** AIS draught (how deep the ship sits, and so how loaded it is) is entered by hand. A study reportedly found 31% obvious errors, and the field can be falsified deliberately **[reported; source traced to patent US 10922981]**.
- **Gap:** no validated method was found for estimating draught from satellites. Not buildable today.

### 5. NO₂ (TROPOMI) or SWIR hot pixels as an industrial-activity index

- **Data:** `sentinel-5p-l2-netcdf` is on Planetary Computer, from 2018 onwards.
- **Assessment:** about 5.5 km resolution and heavily affected by weather, so the result is only mildly surprising and slow to validate. Low priority.

## Recommendation for this lane

- Make **#1 the core and use #2 as the "dark" layer** on the same tiles and dates.
  - The physics gives speed without any machine learning.
  - AIS reports every 2–10 s, which gives strong validation.
  - The places where image and AIS disagree become the reveal.
- **Chalk's role:**
  - Feature classes `Vessel(mmsi)` and `Detection(id)`.
  - Expression features for speed implied by the image, heading error against AIS, and a dark-vessel flag.
  - AIS loaded through a SQL or offline resolver.
  - Band-shift measurement on each chip, or a GPU detector, as a `chalkcompute` Function.

## Gaps and cautions

- The DMA licence has not been checked.
- Each DMA daily zip is about 600 MB. Stream and filter it in a cloud Sandbox, not on a laptop.
- The Ai2 Hugging Face weights, the Global Fishing Watch dataset IDs and free ADS-B history are unconfirmed.
- Heiselberg validated only 3 ships. That is the opening this project fills, and also the risk if the sub-pixel shift is too noisy below about 5 m/s.
