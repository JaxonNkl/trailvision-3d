# Bernese public hike suggestions — 2026-10-28

Six graph-verified return itineraries are now public cards on the homepage, in the Swiss Alps filter, in the Swiss hub and on dedicated PL/EN/DE route pages. The first three homepage cards include Lauterbrunnen–Wengen even on mobile. Four reuse existing planner routes, two add source-based itineraries First–Faulhorn and Kandersteg–Oeschinen mountain station. Source anchors are the existing gazetteer / swissNAMES3D catalogue; no invented coordinates.

Measured return distances: Lauterbrunnen–Wengen5.50km, Kandersteg–Oeschinen station6.10km, First–Faulhorn11.38km, Lauterbrunnen–Mürren12.50km, Grindelwald–First18.43km, Grindelwald–Männlichen19.69km. Current source graph is not a field audit or opening confirmation. First access is excluded from the ridge itinerary and stated explicitly. The Oeschinen station itinerary does not claim to reach Lake Oeschinen. No lift ride is included in walking distances.

Generation: node tools/prepare_site_routes.mjs now computes both Swiss graphs as well as existing Polish regions. Preserve IDs/cache versions; the routing graph itself is unchanged. node tools/build_site.mjs --source-home refreshes the source homepage. Six new route pages per language; total153publicpages.

To retain the existing100kB HTML and25kB CSS budgets, repeat contour backgrounds and route-line/text styles are defined once per page inside SVG defs; all diagrams keep actual computed outlines, accessible labels and localized captions. No extra JS or Cesium on homepage. Common SVG styling needs visual validation in Preview.

Additional audit refinement: source-classified nearby features replace generic gazetteer pins. Prepared peak/station/viewpoint categories coexist; the rendering dedup no longer hides differing Swiss categories. Save-name placeholder is regional-neutral and translated.

Tests: berneseHome.test.mjs verifies six routes on the actual graph, outlines/distances, links and cards inPL/EN/DE, initial mobile card order, shared diagram defs, budgets, source credits, and typed catalogue merging. Source/home details in workspaceBERNESE-HOME-STATUS.md.
