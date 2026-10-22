import {trailRestrictionsResponse} from '../../server/trailRestrictionsService.mjs';
export const onRequestGet=({request})=>trailRestrictionsResponse(request,{cache:globalThis.caches?.default});
