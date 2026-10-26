# My hike — foreground GPS preview

Open My routes, choose Start hike, review the route, then explicitly Enable GPS.
Saved plans are recalculated on the current regional network; saved GPX tracks
retain their original geometry. The user's planner and saved record are preserved.
Different plan regions navigate first and prepare the chosen saved record there.
No location is requested merely by opening the library or preparing the route.

The interface is available in PL/EN/DE. Progress measures position along the route,
not total distance walked including detours. Remaining walking time follows the
existing distance/ascent/descent/pace estimate; future breaks are not included.
Missing elevations remain unknown. Stops use route leg endpoints where available.

GPS points stay in memory; no recording, persistence, analytics or server upload
is implemented. Position is cleared on poor/stale fixes. Hiding the page pauses
and clears the location watch; resuming requires an explicit tap. Repeated taps,
late callbacks, permission denial and timeouts are handled. The feature is not
background navigation or a full offline map. The map still uses network tiles.

Reliable off-route evidence needs accuracy <=50 m, distance outside the accuracy
radius by >35 m, and 3 fixes spanning >=10 s. Return has separate hysteresis.
Shared start/end points must not cause completion at the beginning of a loop.

Automated tests use synthetic positions, not the user's real location. Before
production release, test a physical phone outdoors: GPS acquisition, route progress,
return leg, 1–2 minute deviation, GPS disabled, permission denied, lock/unlock,
30 minutes of battery/heat usage, and reconnecting after a signal gap. Compare the
route to actual terrain conditions. Browser viewport checks do not measure GPS
accuracy, battery use or background operation.

Reference: https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition
