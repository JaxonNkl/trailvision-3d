# Regional meteorological warnings

Source: https://danepubliczne.imgw.pl/api/data/warningsmeteo
API documentation: https://danepubliczne.imgw.pl/apiinfo
County identifiers/names verified against the official government county list:
https://www.gov.pl/attachment/cbf2fec2-9697-4c15-89ea-77b9cdbd081e

Coverage is administrative and deliberately visible in the UI. It does not mean
that an alert applies to every trail, or confirm conditions outside Poland.

- Karkonosze: karkonoski 0206, kamiennogórski 0207.
- Izery: karkonoski 0206, lubański 0210, lwówecki 0212.
- Tatry (Polish part): tatrzański 1217.
- Bieszczady: bieszczadzki 1801, sanocki 1817, leski 1821.

Only mountain selections already available in the planner are enabled. No IMGW
panel is installed for Switzerland. No coverage is claimed for Czech or Slovak territory. Other Sudety
regions must get explicit coverage when their map/routing regions are added.

`/api/weather-warnings?region=...&pasmo=...` returns version 2 and its explicit
coverage identity. Responses from another region are rejected by the UI. The
parameter-free endpoint preserves the old 0206 response for already-open clients.
One shared five-minute source snapshot serves all regions; filtering happens per
request. Failed reads never produce an all-clear. Existing six-minute client
freshness, exact expiry, visibility handling and PL/EN/DE presentation remain.
