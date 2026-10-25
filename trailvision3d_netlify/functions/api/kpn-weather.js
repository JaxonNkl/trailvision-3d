import {kpnWeatherResponse} from '../../server/kpnWeatherService.mjs';
export function onRequest(context){return kpnWeatherResponse(context.request,{cache:caches.default});}
