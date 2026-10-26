# Progressive planner — first iteration

The existing planner controls and handlers are moved into groups; routing,
waypoints, local storage, GPX geometry and expedition tracking are unchanged.

On narrow screens, editing shows start/destination first. A successful new route
opens a compact summary, but never while a field in the editor has focus or
while another workspace mode is active. Elevation refreshes of the same revision
do not interrupt details. Edit, Summary and Route details use explicit buttons;
the existing handle can still minimize the card to reveal the map.

Route details contain the profile, trip timing, save and GPX export. Route options
contain pace/departure/breaks, existing access/dog settings, map-picking options,
regional notices. Weather has a persistent compact strip above the planner,
including the minimized mobile card and its existing IMGW alert badge. Opening
weather on mobile temporarily uses the card for its scrollable details; closing
it restores the same planner view. Saved routes and trip suggestions follow the
editor. Saving reveals the existing library/name form rather than duplicating it.

PL/EN/DE share the same structure. No sharing backend or QR code is added in
this iteration. They will follow after validating the simplified planner.

Browser viewport checks are not physical iPhone/Android keyboard tests. GPS,
battery and outdoor expedition testing remain separate from this layout work.
