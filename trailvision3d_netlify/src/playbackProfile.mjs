// Rasterise the static profile only after geometry, dimensions or elevation
// availability changes. Playback redraws a small cursor over this cached image.
export function createPlaybackProfile(canvas,{createCanvas=()=>document.createElement('canvas'),pixelRatio=()=>Math.min(globalThis.devicePixelRatio||1,2)}={}){
 let key,base,min,max,width,dpr;
 function render(state){
  const nextWidth=canvas.clientWidth||300,nextDpr=pixelRatio();
  const elevated=Boolean(state.active&&state.elevated&&state.points.length);
  if(!key||key.points!==state.points||key.distances!==state.distances||key.total!==state.total||key.active!==state.active||key.elevated!==elevated||width!==nextWidth||dpr!==nextDpr){
   width=nextWidth;dpr=nextDpr;key={points:state.points,distances:state.distances,total:state.total,active:state.active,elevated};
   base=createCanvas();base.width=width*dpr;base.height=110*dpr;
   const c=base.getContext('2d');c.scale(dpr,dpr);
   if(!elevated){c.fillStyle='#b5ccd0';c.font='12px system-ui';c.fillText(state.active?'Brak danych wysokości trasy':'Wybierz GPX lub plan z mapy',8,45);c.fillText('Profil wysokości jest niedostępny.',8,67);}
   else{
    min=Infinity;max=-Infinity;for(const p of state.points){min=Math.min(min,p[2]);max=Math.max(max,p[2]);}min-=40;max+=40;
    const y=h=>96-(h-min)/(max-min)*82;
    c.beginPath();state.points.forEach((p,i)=>{const x=8+state.distances[i]/state.total*(width-16);if(i)c.lineTo(x,y(p[2]));else c.moveTo(x,y(p[2]));});
    c.strokeStyle='#47e6b1';c.lineWidth=2;c.stroke();c.fillStyle='#b5ccd0';c.font='10px system-ui';
    c.fillText(Math.round(max-40)+' m',8,11);c.fillText(Math.round(min+40)+' m',8,107);
   }
  }
  if(canvas.width!==base.width)canvas.width=base.width;if(canvas.height!==base.height)canvas.height=base.height;
  const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,width,110);c.drawImage(base,0,0,width,110);
  if(!elevated)return;
  const x=8+state.fraction*(width-16),y=96-(state.point[2]-min)/(max-min)*82;
  c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fillStyle='#ffb84d';c.fill();
  c.strokeStyle='#ffb84d66';c.lineWidth=1;c.beginPath();c.moveTo(x,10);c.lineTo(x,100);c.stroke();
 }
 return {render};
}
