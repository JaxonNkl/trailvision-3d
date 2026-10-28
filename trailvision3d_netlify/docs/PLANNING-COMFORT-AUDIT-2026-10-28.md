# Planning comfort audit — 2026-10-28

Scope: existing choose mountains → start/destination → route → 3D → save flow. No extra panel/features. Production library left untouched (2 saved routes observed); write tests belong on Preview only.

Confirmed code findings and fixes:

1. Same-name search lacked geographic context and deduplicated different categories at identical coordinates. Nearby equal textual matches now rank first after a Swiss start/stop has been selected, including while the first graph load is pending. Exact text matches still outrank partial matches, and peak/station alternatives remain distinct with their translated category, height and nearby-town description. Polish planning keeps its previous non-geographic ordering.
2. Swiss plan errors collapsed WalkingGraph's route-size limit and same-snapped-point rejection into NO_PATH. Stable TOO_LONG/SAME_POINT codes now survive the Worker protocol and produce explicit PL/EN/DE next steps. No route algorithm/limit/graph changes. Yellow-only failure guidance points to Route options instead of a vague category instruction; categories are never changed automatically. INVALID copy corrected from 8 to the real limit of12points.
3. Layout/point selection retains the clipping and bounded marker policies from PR65; no further density increase in this iteration.

Regression: planningComfort.test.mjs checks spatial tie ordering, meaningful categorical alternatives, same-point and long-route errors, Worker propagation, localized/category-specific guidance and actual input binding's pending-start context. Existing search/queue/routing/storage tests remain.

Verification: full check log PLANNING-COMFORT-CHECK.log plus pending-context regression added after full run. Browser flow and Preview evidence recorded in workspace PLANNING-COMFORT-STATUS.md. No physical iPhone pinch or battery measurement is claimed.
