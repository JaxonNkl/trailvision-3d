import {weatherResponse} from '../../server/weatherService.mjs';
export function onRequest(context){
 return weatherResponse(context.request,{cache:caches.default});
}
