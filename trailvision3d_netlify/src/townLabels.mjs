// Keep regional towns visible without sending every village through the POI collision budget.
export function orientationTowns(elements) {
 const seen=new Set();
 return elements.filter(p=>p.type==='node' && ['city','town','village'].includes(p.tags?.place) && Number.isFinite(p.lon)&&Number.isFinite(p.lat))
 .map(p=>({name:p.tags['name:pl']||p.tags.name,lon:p.lon,lat:p.lat,kind:p.tags.place,id:p.id}))
 .filter(p=>{const key=p.name?.toLocaleLowerCase();if(!key||seen.has(key))return false;seen.add(key);return true;});
}
export function selectTownLabels(candidates,{width,height,close=false,excludeLeft=0,excludeBottom=0,excludeTop=100}) {
 const boxes=[],selected=[];
 const priority={city:100,town:101,village:102};
 const anchors=['Świeradów-Zdrój','Szklarska Poręba','Karpacz','Jelenia Góra','Harrachov','Liberec','Špindlerův Mlýn','Pec pod Sněžkou','Hejnice','Nové Město pod Smrkem','Piechowice','Mirsk'];
 const rank=c=>{const index=anchors.indexOf(c.name);return index>=0?index:priority[c.kind];};
 for(const c of [...candidates].sort((a,b)=>(rank(a)-rank(b))||(a.distance-b.distance))) {
  if(!close&&c.kind==='village')continue;
  const w=Math.max(60,c.labelWidth??c.name.length*7+20),h=26;
  if(c.x-w/2<excludeLeft+6||c.x+w/2>width-6||c.y-h<excludeTop||c.y>height-excludeBottom-10)continue;
  const box={x:c.x,y:c.y,w,h};
  if(boxes.some(b=>Math.abs(b.x-box.x)<(b.w+w)/2+12&&Math.abs(b.y-box.y)<(b.h+h)/2+10))continue;
  selected.push(c.id);boxes.push(box);
  if(selected.length>=(close?22:14))break;
 }
 return selected;
}
