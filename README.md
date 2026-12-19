# Breathing Africa

[Animated map](https://rashiedomar.github.io/Breathing-Africa/) · [Field Notes dashboard](https://rashiedomar.github.io/Breathing-Africa/dashboard/) · [Data Stories portfolio](https://rashiedomar.github.io/data-stories/)

![Africa outlined by its rivers with glowing dust, wetland leaves and traces of fire](preview.png)

Africa drawn by its rivers. Light travels inland as the map inhales and returns to the sea as it exhales. Soil moisture becomes foliage, winds carry dust over the Sahara, rain ripples over the rivers, and a golden line follows sunrise and sunset. Modeled PM2.5 sets the tempo for each part of the map. The sound button plays that breath, and the corner poem changes with the data.

**Field Notes** lets you switch between dust, PM2.5 and rain, inspect atmospheric grid points, and see daily river discharge against its previous 365-day median. The fire count is the number of roughly 0.05° cells with qualifying satellite heat detections. A cell can include several detections. Each feed carries its own timestamp and live, delayed or sample status.

## Run locally

```bash
python3 -m http.server 8000
```

Open [the local map](http://localhost:8000/) or [the local dashboard](http://localhost:8000/dashboard/). The checkout includes sample data. Night and White palettes are available with `#night` and `#white`.

```bash
python3 tests/test_fetch.py
BREATH_OUT=.live python3 scripts/fetch.py
```

The second command fetches real snapshots into the ignored `.live/` directory and preserves the tracked samples.

## Refresh and deployment

[Breathe](https://github.com/rashiedomar/Breathing-Africa/actions/workflows/breathe.yml) runs hourly at minute 23 UTC, when `main` receives a push, and on manual dispatch. It tests the fetcher, restores the last successful snapshots, refreshes each source independently, and deploys the static pages to GitHub Pages. Flow is fetched once per UTC date. A failed source keeps its cached snapshot, or uses its labeled sample when no cache exists. Each run reports the coverage of all three feeds in its summary.

For a copy of this repository, set the GitHub Pages publishing source to **GitHub Actions**. NASA FIRMS regional downloads and the free non-commercial Open-Meteo endpoints work without API credentials.

## Data and credit

- **Air and weather** come from [Open-Meteo](https://open-meteo.com/) using Copernicus CAMS and numerical weather models. The artwork samples a 5° land grid. Rain is expressed as an hourly rate from the current model interval.
- **River discharge** comes from the [Open-Meteo Flood API](https://open-meteo.com/en/docs/flood-api), which serves the Copernicus EMS Global Flood Awareness System (GloFAS). The site compares daily modeled discharge with the median of the preceding year where there is adequate history and a nonzero baseline.
- **Fire detections** come from [NASA FIRMS](https://firms.modaps.eosdis.nasa.gov/active_fire/) near-real-time NOAA-20 and NOAA-21 VIIRS downloads. We acknowledge the use of data and imagery from NASA’s Fire Information for Resource Management System (FIRMS), part of NASA’s Earth Science Data and Information System (ESDIS).
- **Rivers, lakes, land and cities** come from [Natural Earth](https://www.naturalearthdata.com/) (public domain). The browser calculates daylight and the terminator.
