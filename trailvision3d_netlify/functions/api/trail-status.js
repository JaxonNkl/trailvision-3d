import {trailStatusResponse} from '../../server/trailStatusService.mjs';
export function onRequest(context){return trailStatusResponse(context.request,{cache:caches.default});}
