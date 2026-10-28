# First route framing — 2026-10-28

Reproduced on Cloudflare Preview: opening Grindelwald–First return at 390×844 leaves the start beneath the summary panel. The planner used radius×2.9 regardless of the canvas aspect ratio and panel, unlike playback's screen-aware positioning.

Planner fit now measures the actual visible canvas rectangle, excluding header/tools and current side/bottom panel plus endpoint-label margins. The camera distance satisfies each off-axis frustum plane for the entire route bounding sphere. It shifts the target to the visible map centre and prefers route source elevations over a coarsely loaded terrain tile. Neither geometry nor saved routes are changed. A short mobile landscape screen minimizes/hides its sheet via the existing UI state so a usable map area exists; the normal Show plan control restores it. Camera ownership is released before the one-off flight.

Regression tests project every point into the visible rectangle for portrait, landscape and desktop layouts, long routes in multiple directions and Polish/Swiss mountain elevations. The production planner fit is also executed with real Cesium geometry, source heights and short-screen behavior. Existing planner adapters now expose the additional canvas/camera APIs; their non-camera contracts remain unchanged.

Full npm run check passed 521 tests, strict types, data/build/site/assets checks and compiled routing Workers/Pages Functions. Browser Preview verification follows in PR68. Browser viewport tests are not physical iPhone/Safari tests. No production merge.
