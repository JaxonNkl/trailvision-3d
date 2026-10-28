# Homepage comfort — 2026-10-28

Scope: implement audit priorities 1–5 without new planner features or production changes.

- Route discovery keeps selected range, expanded/collapsed state and scroll position on its own browser history entry. This survives return/reload without localStorage, cross-tab coupling or touching route-library data. Invalid state and unavailable history fall back to the complete working catalogue. Fresh anchor visits remain native.
- Public headers expose a compact Map link on mobile in PL/EN/DE. It carries the explicit language and stays separate from the unframed Instagram icon. Header fits 320 px, including German labels.
- Home mountain cards retain all nine destinations and photography, grouped by Sudetes, Carpathians and Alps. Compact two-column cards on mobile reduce the mountain section from roughly 2412 to 1227 px at 390×844; whole home from roughly 8472 to 6737 px. No route or destination removed. Parallax and reduced-motion behavior retained.
- Plain section headings and consistent route-detail actions distinguish detail pages from entering the planner. No fabricated time, ascent or difficulty values.
- Desktop mountain menu uses three columns within the header bounds. Available Swiss ranges precede one native disclosure containing future coverage; mobile keeps the native scrolling list and Safari activation behavior.

Validation: npm run check passed 519 tests, strict types, source/assets checks, production build, 156 public pages, compiled route Workers and Pages Functions. Final CSS anchor adjustment additionally passed npm run build. Existing HTML/CSS/JS budgets retained, redundant old card CSS removed. Regression tests cover history restoration, invalid/blocked history, preserved unrelated history state, localization, grouped cards and active Alpine links before future coverage.

Browser checks so far: local production build DE at 320×700, range→route→back and reload preserve selection and scroll; PL 390×844 cards/header; PL 1440×900 and 900×700 desktop menu. These are browser viewports, not a physical iPhone/Safari test. Cloudflare Preview checks documented in PR when complete.

Follow-up final scope: dedicated /swiss-oberland/ page, parallel to /swiss-engadin/. Menu links, Swiss hub Discover suggestions and Bernese route return links point directly to this page in PL/EN/DE. It reuses the verified Bernese source/graph, six hikes and Swiss photographic background; routing IDs and saved data remain unchanged. The Swiss Alps hub stays the geographic overview. Older #oberland and #trasy-bernenskie anchors remain present on its Bernese card. The new page has its own canonical/hreflang entries and sitemap entry (156 public pages total). Regression checks cover the dedicated page, photo, localized navigation, canonical URLs and correct map region.
