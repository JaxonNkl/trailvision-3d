# More selectable Alpine planning points — 2026-10-28

Source: ©swisstopo, swissNAMES3D 2026, same official OGD CSV archive and hash documented in SWISS-HUTS-SOURCE.json. Source names, LV95 positions converted to WGS84, Z elevations LN02; original point geometry retained. No SAC website content, invented coordinates, or current accessibility claims.

Reproduce with the pyproj environment used for Swiss graph preparation:

    python tools/prepare_swiss_points.py /path/to/names.csv.zip /tmp/swiss-candidates.json
    node tools/prepare_swiss_points.mjs /tmp/swiss-candidates.json

The second step verifies graph hashes, checks every candidate against the actual mountain-mode graph (including red trails), and keeps points within 200 m of the main connected component. No source geometry or routing graph is modified. Yellow-only mode may not reach all points. Selection is bounded per kind and spatially distributed; unselected items are not a claim of inaccessibility. Audit: SWISS-PLANNING-POINTS-AUDIT.json.

499 extra points in Oberland and 452 in Engadin/Davos/Klosters. Towns, peaks, passes, railway/other rail stops, viewpoints and waterfalls. Existing town shortcuts and hut records remain. Existing map picking, searchable names, start/via/end and 3D playback reused.

The catalogue is imported only by lazy regional asset modules. Visible Swiss marker budgets: peaks 12, nature 18, huts 12 in smart mode; existing text-collision filtering remains. Offscreen candidates do not consume those budgets. Polish maps and their policies are unchanged. This is not thousands of visible labels. No 3D models or new routing downloads.

Validation: swissPlanningPoints.test.mjs checks every exported point against current graph, per-kind budgets, unique IDs, search and representative cross-region routes, unknown availability/SAC states and PL/EN/DE labels.
