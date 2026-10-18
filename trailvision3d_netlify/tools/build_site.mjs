import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {sitePages,homePage,notFoundPage,ORIGIN} from '../site/render.mjs';
const pages=sitePages();
if(process.argv.includes('--source-home')){writeFileSync(new URL('../index.html',import.meta.url),homePage());process.exit(0);}
const root=resolve(import.meta.dirname,'../dist');
for(const [path,html] of pages){const dir=root+path;mkdirSync(dir,{recursive:true});writeFileSync(dir+'index.html',html);}
writeFileSync(root+'/404.html',notFoundPage());
writeFileSync(root+'/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...pages.keys()].map(path=>'<url><loc>'+ORIGIN+path+'</loc></url>').join('')+'</urlset>\n');
writeFileSync(root+'/robots.txt','User-agent: *\nAllow: /\n\nSitemap: '+ORIGIN+'/sitemap.xml\n');
console.log('SEO: '+pages.size+' static pages, sitemap, robots and real 404 page');
