import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
// Every public-site stylesheet and script is linked with a content hash, so a fixed
// file reaches visitors at once instead of waiting for their browser cache.
export const VERSIONED_ASSETS=['site.css','site-transitions.css','journey.css','mountain-menu.css','nav-slider.css','mobile-parallax.css','route-cards.css','ux.css',
 'mountain-menu.js','nav-slider.js','mountain-scroll.js','region-images.js','visit-counter.js','route-discovery.js','site-entry.js','site-transitions.js','language-switch.js'];
const versions=new Map(VERSIONED_ASSETS.map(name=>[name,createHash('sha256').update(readFileSync(new URL('../public/'+name,import.meta.url))).digest('hex').slice(0,12)]));
const pattern=new RegExp('(href|src)="/('+VERSIONED_ASSETS.map(name=>name.replace(/[.]/g,'\\.')).join('|')+')"','g');
export function versionPublicAssets(html){
 return html.replace(pattern,(_,attribute,name)=>attribute+'="/'+name+'?v='+versions.get(name)+'"');
}
