# Klosters–Davos–Engadin and hut points

Expanded swiss-engadin bbox to 9.55 46.32 10.12 46.98 using the verified national swissTLM3D July 2026 archive and GLAMOS SGI2023 mask. Same region ID, route library and cache identity; a new routingVersion invalidates old graph data. Bernese graph unchanged. This is still partial coverage of the Rhaetian Alps.

Generator: tools/prepare_swiss_pilot.py, source hashes unchanged; run with --bounds 9.55 46.32 10.12 46.98 --version grisons-swisstlm3d-2026-07-28-v2 in staging. Audit ENGADIN-GRAPH-AUDIT.json. No path simplification, gap connectors, glacier crossing or alpine routes introduced. Graph is fetched only on demand into the routing Worker; larger download is a material cost (10,120,877 compressed bytes versus 3,693,106 previously). No extra engine or graph loaded on the public homepage.

Klosters 9.884593963623047 46.869117736816406 and Davos Platz 9.820780754089355 46.792930603027344: official geo.admin.ch gazetteer. Computed Klosters→St. Moritz about 65.7 km; 2215 m up, 1654 m down with current smoothing. This is a network result, not a surveyed itinerary or current accessibility claim. Mountain category is required for the computed route.

Huts: swissNAMES3D 2026 OGD, ©swisstopo, official CSV archive; source hash and filter SWISS-HUTS-SOURCE.json. Include building names classified Schutzhuette or explicitly ending SAC/CAS; no inferred membership. Positions LV95→WGS84, source Z is LN02. 40 Bernese and 18 Grisons points. Existing search and start/via/end actions reused. No SAC API, copyrighted descriptions/photos or booking availability; live status explicitly unknown. SAC written permission required before any richer integration.

Checks: tests/engadin.test.mjs covers graph identity, coverage, route connectivity, elevations, category restrictions, worker, saves, localized public pages and hut metadata. Physical accessibility is not tested.
