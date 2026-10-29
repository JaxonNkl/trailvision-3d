# First route experience — 2026-10-29

Scope: comparable public hike cards, a settled first route frame, smooth entry to tracking, and mobile access to existing playback controls. No routing/source/licence/library format changes.

Cards: all 36 routes are regenerated from the shipped graphs and verified source elevations. Use the same smoothed ascent/descent and standard walking estimate as the planner. Walking time explicitly excludes breaks; unknown heights do not become zero or a complete time estimate. Store metrics with network and model version. Public cards and route details are static PL/EN/DE HTML; no map engine or runtime service is loaded to show metrics. Existing page budgets remain enforced.

Opening: deep-linked proposed routes hold the map reveal until a route is ready (or fails), then wait for a quiet tile frame in the correct camera. Initial hidden camera fit is immediate rather than a visible panorama-to-route flight. A bounded deadline lets slow/failed connections reveal a usable map without claiming a route is ready.

3D: overview/manual to tracking uses a short cancellable fly-in. Progress is held during the flight; it starts only on completion. Old/cancelled transitions cannot restart playback. Reduced motion/direct mode skips the animated flight. Existing drone/hiker blending and camera anchoring stay intact. Layout resize events must not interrupt the fly-in.

Mobile: the existing collapsed preview card exposes play/pause and whole-route controls. They proxy the existing buttons; no duplicate playback state or extra panel. Labels/paused icon stay correct after PL/EN/DE button decoration.

Local npm run check passed 529 tests, strict TypeScript, build/data/site/assets checks and compiled Workers/Pages Functions. Regression tests cover metrics/model consistency, unknown elevation, localized cards/budgets, bounded route opening, tile settling, cancelled launches, production fly-in completion and mobile resize/pause labels.

Browser checks so far: PL390 cards, DE320 route details, DE390 detail→planner (8h7min matches card)→3D with collapsed card→pause27%→whole-route remains27%, rapid play→whole cancels the transition and stays paused. Tests use browser viewport overrides, not a physical phone. Final Preview checks are recorded in the PR.
