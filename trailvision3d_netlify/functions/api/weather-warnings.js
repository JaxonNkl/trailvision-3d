import {imgwWarningsResponse} from '../../server/imgwWarningsService.mjs';
export function onRequest(context){return imgwWarningsResponse(context.request,{cache:caches.default});}
