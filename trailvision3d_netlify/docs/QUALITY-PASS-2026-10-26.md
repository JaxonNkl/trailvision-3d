# Public-site and planner quality pass

The production audit found untranslated catalogue descriptions inside combined
paragraphs, rewritten fragment links, ambiguous return-route names and a guide
that predated the compact planner.

- Static localization now finishes known authored phrases after template/slot
  translation and still escapes the result once. Catalogue descriptions across
  all 16 route pages and both languages have regression coverage. The shared
  Swiss-pilot footer label is translated as well.
- Local fragments stay local. Shared main content is programmatically focusable
  so the skip link can move keyboard focus without navigating to the homepage.
  Explicit links to homepage chapters retain their language prefix.
- Route labels include intermediate waypoints, preserving the identity of an
  out-and-back hike. Long compact labels show the first intermediate waypoint
  and an ellipsis; details keep the full waypoint order. All names are assigned
  as text, never interpreted as HTML. Geometry and saved data are unchanged.
- The PL/EN/DE guide now covers editing, summary, details, weather, saving, GPX,
  route options and opt-in foreground GPS. Its lightweight SVGs are explicitly
  labelled interface diagrams, not screenshots or live weather readings.
- An outgoing pageswap guard deliberately skips document transitions when
  entering /mapa/. Static article-to-article navigation retains the existing
  animation; map entry uses normal navigation. Merely adding the shared
  transition stylesheet to the map did not eliminate the error on Cloudflare
  and is not part of the final change. The guard consumes the expected ready
  rejection caused by its own skip and does not catch application errors.
  Unsupported browsers and reduced-motion preferences keep normal navigation.

Transition reference:
https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using

No routing graph, elevation algorithm, API endpoint, local-storage key, GPS
permission flow or product version was changed. Route-link sharing and QR codes
are not part of this quality pass. Browser viewport testing does not replace
physical-phone keyboard, GPS, battery or field testing.
