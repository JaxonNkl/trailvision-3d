import {getRegion} from './regionCatalog.mjs';
const region=getRegion();
export const REGION_BBOX=[...region.bbox] as [number,number,number,number];
export const REGION_NAME=region.name;
