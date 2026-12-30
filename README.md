# Trailvision

**Plan a mountain hike, check the profile and walking time, and preview the route in 3D.**

**[Open the live app → trailvision.pl](https://trailvision.pl/en/)** · free public beta, no account needed · English, Polish and German

[![Trailvision home page](.github/images/home-en.jpg)](https://trailvision.pl/en/)

## What it does

Distance alone says little about a day in the mountains. Trailvision puts the route, the climb, the time and the terrain in one place, so you can judge a hike before you set off.

- **Route planning** on a local trail network: set a start, destination and stops, or drag the route on the map.
- **Elevation profile and walking time**, with three paces and breaks counted separately.
- **3D preview** that follows the planned route over real terrain.
- **Hiking ideas:** 42 suggested routes, filtered by range, time and effort.
- **Weather, warnings and trail restrictions** for the ranges where official data is available.
- **GPX import and export**, and a route library saved on your device.
- **Works on phones** and can be installed as an app (PWA).

**Coverage:** the Sudetes, Tatras, Beskids and Bieszczady in Poland (with parts of Czechia), plus the Bernese Oberland and Engadin in Switzerland.

[![A suggested route to Śnieżka](.github/images/route-en.jpg)](https://trailvision.pl/en/trasy/sniezka-z-karpacza-przez-strzeche/)

## My role

This is my own product. I decide what to build, choose the data sources, run the beta and ship the releases. I build with AI coding agents (Claude and Codex): I set the task and the constraints, and changes go through pull requests and automated checks.

## How it works

| Part | Approach |
|---|---|
| App | TypeScript, Vite and CesiumJS |
| Routing | A trail graph stored with the app and searched in a Web Worker, so planning needs no routing server |
| Elevation | Heights prepared in advance from Copernicus GLO-30, with checksums |
| Public pages | Static HTML in three languages; the 3D engine loads only when the map opens |
| Hosting | Cloudflare Pages and Pages Functions (weather and official notices) |
| Quality | 637 automated tests (December 2026), strict type checks, data checks and a full build on every push |

Two rules shape the product:

- **Missing data is shown as missing.** An unknown elevation is never displayed as zero ascent.
- **Estimates are called estimates.** A suggested route does not confirm that a trail is open or safe.

## Run it locally

Requires Node.js 22.

```bash
cd trailvision3d_netlify
npm ci
npm run dev -- --host 127.0.0.1   # local preview
npm run check                     # tests, types, data checks and build
```

3D terrain needs a Cesium token, and the Mapy.com map needs an API key: see [`.env.example`](trailvision3d_netlify/.env.example).

## Find your way around

- [`trailvision3d_netlify/src`](trailvision3d_netlify/src): the app, planner and routing worker
- [`trailvision3d_netlify/site`](trailvision3d_netlify/site): the public pages
- [`trailvision3d_netlify/tests`](trailvision3d_netlify/tests): automated tests
- [Technical README](trailvision3d_netlify/README.md) and [documentation](trailvision3d_netlify/docs/README.md) (in Polish)

The folder is called `trailvision3d_netlify` for historical reasons; the app runs on Cloudflare.

## Data and credits

Trails: © OpenStreetMap contributors (ODbL) and © swisstopo. Glaciers: GLAMOS. Route elevations: Copernicus GLO-30. Maps and aerial photos: Mapy.com and swisstopo. 3D terrain: Cesium ion and swisstopo. Weather: IMGW and MET Norway. Warnings: IMGW. Photo authors and licences are listed in [the photo credits](trailvision3d_netlify/docs/ZDJECIA-PASM.md) (in Polish).

The code is public for reading; no open-source licence is granted. Third-party data and photos keep their own licences.
