// Keep searchable POIs, but allocate Cesium label properties only for the few
// selected labels. A WeakMap does not retain removed entities or their options.
export function createDeferredLabels({setVisible,present}){
 const options=new WeakMap();
 return {
  register(entity,label){options.set(entity,label);},
  supports(entity){return !!entity.label||options.has(entity);},
  text(entity,time){
   const value=entity.label?.text??options.get(entity)?.text;
   return typeof value==='string'?value:value?.getValue(time)||'';
  },
  font(entity,time){
   const value=entity.label?.font??options.get(entity)?.font;
   return typeof value==='string'?value:value?.getValue(time);
  },
  set(entity,visible){
   const label=options.get(entity);
   if(present){present(entity,label??entity.label,visible);return;}
   if(label){
    if(!visible){if(entity.label)entity.label=undefined;return;}
    if(!entity.label)entity.label=label;
   }
   if(entity.label)setVisible(entity.label,visible);
  },
 };
}
