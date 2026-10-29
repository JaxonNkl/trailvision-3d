import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const files=['site.css','site-transitions.css','journey.css','mountain-menu.css','mountain-menu.js','mountain-scroll.js','mobile-parallax.css'];
const versions=new Map(files.map(name=>[name,createHash('sha256').update(readFileSync(new URL('../public/'+name,import.meta.url))).digest('hex').slice(0,12)]));
export function versionPublicAssets(html){
 return html.replace(/(href|src)="\/(site\.css|site-transitions\.css|journey\.css|mountain-menu\.css|mountain-menu\.js|mountain-scroll\.js|mobile-parallax\.css)"/g,(_,attribute,name)=>attribute+'="/'+name+'?v='+versions.get(name)+'"');
}
