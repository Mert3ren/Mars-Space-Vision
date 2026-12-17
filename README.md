# Mars Space Vision

[![Mars planner checks](https://github.com/Mert3ren/Mars-Space-Vision/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/Mert3ren/Mars-Space-Vision/actions/workflows/checks.yml)

**NASA Space Apps Challenge 2026 · Istanbul** &nbsp; / &nbsp; Interplanetary Survival Guide · Martian Map

How much time can an astronaut spend at Yellowknife Bay and still return to base with enough battery and oxygen? This browser-based simulator compares routes across Gale Crater using NASA/JPL imagery, USGS elevation data and Curiosity waypoints.

[Run locally](#run-locally) · [Explore the demo](#demo) · [How the planner works](#how-the-planner-works) · [Veri kaynakları ve mimari 🇹🇷](SISTEM_MIMARISI.md)

![Simulated outbound routes from Bradbury Landing to Yellowknife Bay. Round trips including fieldwork take 46 minutes direct, 54 via Station 1 and 60 via Station 2.](docs/gale-routes.svg)

*The map shows outbound paths. The figures include the separately planned return leg and 15 minutes of fieldwork. Contours use the [USGS Gale elevation model](#scientific-data) sampled every 10 m.*

## Try a 40-minute delay

Select **Bradbury–Yellowknife → Route A → Balanced**. Keep the starting levels at 48% and the minimum return reserve at 20%. In **Return reserve**, select **Simulate 40 min delay**.

| Simulated round trip | Total time | Battery at base | Time above or below the reserve threshold |
| --- | ---: | ---: | ---: |
| 934 m, normal schedule | 46 min | 29.5% | +24 min |
| Same route, 40 min delay | 86 min | 13.5% | −16 min |

Even cancelling the entire 15-minute stop leaves this delayed trip just below the battery threshold. The planner flags the shortfall so you can revise the plan. These are educational estimates based on simulated consumption rates.

## Run locally

Use **Node.js 24** for the app, tests and figure generator. The repository includes the processed terrain and imagery.

```sh
git clone https://github.com/Mert3ren/Mars-Space-Vision.git
cd Mars-Space-Vision
npm ci
npm run dev
```

Open the local URL printed by Vite. For an offline demo, run `npm run build` and serve the static files with `python -m http.server 8080 --bind 127.0.0.1 --directory dist`. On Windows you can use `py` in place of `python`. Open [localhost:8080](http://localhost:8080). The built application uses relative paths and local data.

## How the planner works

```mermaid
flowchart TD
  A["USGS elevation data"] --> C["Python preprocessing"]
  B["NASA imagery and rover data"] --> C
  C --> D["Local terrain grids and imagery"]
  D --> E["Web Worker · route search"]
  E --> F["Travel time and reserve model"]
  D --> G["2D and 3D map views"]
  F --> G
  F --> H["Mission simulator"]
```

- **Routing** · [A* search](src/mission.ts) evaluates eight neighbors, blocks invalid corners and accounts for uphill, downhill and cross-slope travel. It computes each leg independently because reversing a step can change its cost.
- **Route selection** · [The comparison module](src/galeRoutes.ts) filters out options that fall below the reserve threshold before recommending a route. [A worker](src/terrainWorker.ts) handles the grid calculations off the UI thread.
- **Simulation** · [The EVA model](src/eva.ts) tracks movement and stops. [The reserve panel](src/ReturnReserve.tsx) shows how a delay affects the return budget.
- **Visualization** · [Leaflet](src/TerrainMap.tsx) and [the 3D terrain view](src/ReliefMap.tsx) share local terrain data. The 3D view requires WebGL 2.

### Reproduce the results

[GitHub Actions](.github/workflows/checks.yml) runs these checks on relevant pushes to `main`. [View the latest results](https://github.com/Mert3ren/Mars-Space-Vision/actions/workflows/checks.yml).

```sh
npm test
npm run build
node scripts/render-routes.mjs --check
```

[The Gale scenario test](tests/gale-demo.test.mjs) checks all three trip times and the change in recommendation after a delay. Run `node scripts/render-routes.mjs` to regenerate the figure from the same route planner and grid the app uses.

## Demo

1. Select **Bradbury–Yellowknife** or **Mount Sharp Boxwork** in **Study region**. **Full crater**, **Landing region**, and **Traverse** show context at different scales. The Bradbury–Yellowknife default round trip is about **0.93 km**.
2. Switch from **Optical** to **Slope** and **Thermal**. Open **Data sources** to see the NASA JPL Mars Trek product used for the challenge.
3. Toggle **Curiosity** to compare the historical rover track with the planned EVA. Click the map to inspect coordinates and, within the EVA grid, elevation and slope.
   Switch to **3D** to orbit the actual terrain with the same imagery. The crater and landing region use USGS MOLA–HRSC elevation, while **Traverse** uses the existing 10 m EVA elevation samples and drapes the route over them. The viewer labels the vertical exaggeration and requires WebGL 2.
   In **3D → Traverse**, select a line's arrival label or a **Mission route** card to compare available routes. Arrival times are minutes since departure; the training model starts from 2 km/h on flat ground and adjusts for directional grade. In **2D**, **Map pins** shows the Gale stations and archived Curiosity photo locations. [Mastcam Sol 52](https://science.nasa.gov/photojournal/rocknest-from-sol-52-location/) · [Navcam Sol 133](https://science.nasa.gov/resource/sol-0133-left-navigation-camera-cylindrical-perspective/)
4. Open **Return reserve** to compare mission time with the reserve limit and see how much oxygen and battery remain at base. **Simulate 40 min delay** demonstrates the reserve change. Remove the delay or apply the suggested science-stop duration. **Model settings** controls starting levels and the minimum return percentage.
5. In **Mission route**, choose **Balanced**, **Shortest**, or **Gentler** and set the modeled slope cap. Compare time to the stop, round-trip distance, peak step slope, and the current return reserve before selecting a route.
6. Start an EVA at **1×** or choose a faster speed for a demonstration. The map keeps resource and mission telemetry at the edges and a square helmet camera in the lower-right corner. Use **Layers** for the simulated return range and sunlight. The mission log records key events.
7. Start a Gale EVA on **Route B** and use **Simulate SPE** around minute 6. Compare reachable terrain cover candidates and the base route, adjust the drill target from 3 to 5 minutes, and preview or walk the selected route. At departure, the drill shows the no-candidate state when no natural cover point meets the target.

The SPE drill estimates obstructed sky from 16 horizon directions over a 150 m radius using the regional elevation grid. The 3% display cutoff is a simulation assumption. The HUD integrates a historical RAD detector E reference rate, 265 µGy/day before the drill and 417 µGy/day during the simulated event. Terrain cover describes geometry. Local shielding performance and suit dose are unverified. [Curiosity RAD terrain study](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2021JE006851) · [September 2017 RAD measurements](https://doi.org/10.1029/2018GL077760)

## Scientific data

- Gale merged elevation model by Timothy Parker and Fred J. Calef III, USGS Astrogeology. Sampled at 10 m for slope and routing. [Product](https://astrogeology.usgs.gov/search/map/mars_msl_gale_merged_dem_1m)
- Gale HiRISE color mosaic, NASA/JPL-Caltech/University of Arizona/USGS. A cropped, contrast-adjusted optical basemap. [Product](https://astrogeology.usgs.gov/search/map/mars_msl_gale_merged_orthophoto_mosaic_25cm)
- Mars Odyssey THEMIS day IR, obtained through the challenge-listed NASA JPL **Mars Trek** service. Historical infrared context aligned with the route. Relative brightness is not a temperature reading. [NASA Mars Trek catalogue](https://trek.nasa.gov/tiles/apidoc/trekAPI.html?body=mars)
- NASA/JPL-Caltech Curiosity Sol 3 and Sol 130 waypoints, and NASA/JPL-Caltech/MSSS Mastcam PIA16706. [Waypoints](https://mars.nasa.gov/mmgis-maps/MSL/Layers/json/MSL_waypoints.json) · [Mastcam](https://science.nasa.gov/photojournal/spherules-in-yellowknife-bay/)

Data preparation is reproducible with Python 3.11. Run `py -m pip install rasterio numpy Pillow`, then `py scripts/prepare_gale.py` for the detail window and `py scripts/prepare_gale_overview.py` for the offline crater and landing-region mosaics and the archived Curiosity route segment. [Mars Trek map services](https://trek.nasa.gov/tiles/apidoc/trekAPI.html?body=mars) · [Curiosity track](https://mars.nasa.gov/mmgis-maps/MSL/Layers/json/MSL_traverse.json)

Run `py scripts/prepare_gale_elevation.py` to regenerate the packaged crater and landing-region 3D elevation grids from the [USGS MOLA–HRSC DEM](https://astrogeology.usgs.gov/search/map/mars_mgs_mola_mex_hrsc_blended_dem_global_200m).
Run `py scripts/prepare_regions.py` to regenerate the Boxwork 5 m routing grid and the 2 m helmet grids and 0.5 m/pixel optical crops for both regions. The Boxwork corridor uses Curiosity waypoints from Sols 4580 and 4655. [NASA rover map](https://science.nasa.gov/mission/msl-curiosity/location-map/)

The map uses [Leaflet](https://leafletjs.com/), the application uses [React](https://react.dev/) and [Vite](https://vite.dev/), and interface symbols use [Lucide](https://lucide.dev/). Original data and third-party assets retain their respective terms and credits. Codex assisted with project planning, implementation and verification. The app does not call an AI service. Routing thresholds, simulated consumable rates and the fictional base are training assumptions.

## Project summary for Space Apps

Mars Space Vision helps a future Mars explorer plan a science walk from Bradbury Landing to Yellowknife Bay and back. Gale elevation data shape the route, HiRISE supplies the optical basemap, and NASA JPL Mars Trek supplies the Mars Odyssey THEMIS infrared layer. A Curiosity science stop and a simulated return budget show how a fieldwork delay can change the plan.

See [SISTEM_MIMARISI.md](SISTEM_MIMARISI.md) for the implementation details and demo script.
