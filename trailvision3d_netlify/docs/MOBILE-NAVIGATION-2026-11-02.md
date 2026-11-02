# Mobile navigation — 2 November 2026

Implements the approved clickable prototype using existing engines and controls. Mobile has Map / Plan / My routes at the bottom; a selected-mountain button and menu at the top; weather summary from the existing weather panel; compact map controls. The same library mount and save buttons move between mobile and desktop positions. No library keys, formats, limits, fingerprints or routing data change.

Saved routes has a direct destination, an empty-state planning action, GPX import using the existing chooser, and collapsible backup/management controls. Saving a plan reveals the real name form before its existing focus handler. Preview quick-save proxies the existing duplicate-protected preview save; it announces only an explicitly requested save. Opening a saved record still uses the existing region/GPX/expedition paths.

Planning retains trusted start→destination selection, shared timing and current calculation. The compact summary shows distance/walking/ascent, save, 3D and focused edit/details/customize actions. A visible summary-back control prevents dead ends. Changing tabs ends map picking without cancelling queued selections or background calculation. Map keeps the current planned line visible on mobile.

Weather and warnings reuse the existing data, update state and source attribution; there is no second fetcher or invented temperature. Regions without weather show unknown/unavailable. Settings, weather, mountain/layer pickers and object details occupy one bottom panel visually. Existing mountain/layer trigger nodes are moved, preserving outside-touch and Escape dismissal. Help/install/language/contact live in Menu.

Preview opens collapsed; its existing controls are reorganized behind settings/advanced details and return to the plan. Framing reserves the new bottom navigation and preview card. Zoom is bounded against the current ground clearance. Location is requested only by an explicit button press, once, with no background tracking or persistence. Desktop controls/nodes are restored on breakpoint changes, including camera disclosure preference. Expedition mode hides the new general controls and keeps the existing expedition UI.

PL/EN/DE strings are included. Browser viewports are not a physical iPhone, GPS, battery or touch-pinch test. Test data must remain on local/Preview origins, never clear or overwrite the production library. Release publication remains via reviewed PR and Cloudflare Preview; no production merge is part of this change.
