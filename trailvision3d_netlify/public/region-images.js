(()=>{
 const images=[...document.querySelectorAll('img[data-region-image]')];
 if(!images.length)return;
 function load(image){
  const source=image.dataset.src;if(!source)return;
  // The observer already controls proximity; do not apply a second browser delay.
  image.loading='eager';
  if(image.dataset.srcset)image.srcset=image.dataset.srcset;
  image.src=source;delete image.dataset.src;delete image.dataset.srcset;
 }
 if(!('IntersectionObserver' in window)){images.forEach(load);return;}
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){load(entry.target);observer.unobserve(entry.target);}
 },{rootMargin:'240px 0px',threshold:0});
 images.forEach(image=>observer.observe(image));
})();
