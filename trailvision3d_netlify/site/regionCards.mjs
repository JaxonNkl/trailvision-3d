const widths=[480,960,1440];
export function regionCardImage(id){
 const stem=id==='karkonosze'?'karkonosze':id;
 const src='/images/'+stem+'-card-960.webp';
 const srcset=widths.map(w=>'/images/'+stem+'-card-'+w+'.webp '+w+'w').join(', ');
 const sizes=(id==='swiss-alps'?'(max-width:780px) calc(100vw - 40px), ':'(max-width:780px) calc(50vw - 25px), ')+
  'min(31vw,418px)';
 // A real src is assigned near the viewport; native lazy loading alone eagerly
 // requested every card on the production landing page. The link/copy stay HTML.
 return `<img data-region-image data-src="${src}" data-srcset="${srcset}" sizes="${sizes}" width="1440" height="900" loading="lazy" decoding="async" alt=""><noscript><img src="${src}" alt=""></noscript>`;
}
