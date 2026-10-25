// Bounded HTML text overlay: only selected names get DOM nodes. Text is never
// rasterised into the WebGL framebuffer or affected by its resolution scale.
export function createCrispLabels({root,project,onSelect,createElement=tag=>document.createElement(tag)}){
 const rows=new Map();
 root.className='map-label-overlay';if(!onSelect)root.setAttribute('aria-hidden','true');
 function set(entity,options,visible){
  let row=rows.get(entity);
  if(!visible){if(row){row.node.remove();rows.delete(entity);}return;}
  if(!row){const node=createElement(onSelect?'button':'span');if(onSelect){node.type='button';node.addEventListener('click',event=>onSelect(entity,event));}node.className='map-label-text';node.setAttribute('translate','no');node.hidden=true;root.append(node);row={node,options};rows.set(entity,row);}else row.options=options;
 }
 function update(){
  for(const [entity,row] of rows){
   const value=project(entity,row.options);
   row.node.hidden=!value;
   if(!value)continue;
   if(row.node.textContent!==value.text)row.node.textContent=value.text;
   if(row.node.style.font!==value.font)row.node.style.font=value.font;
   const left=Math.round(value.x)+'px',top=Math.round(value.y)+'px';
   if(row.node.style.left!==left)row.node.style.left=left;
   if(row.node.style.top!==top)row.node.style.top=top;
   row.node.dataset.anchor=value.bottom?'bottom':'center';
  }
 }
 return {set,update,size:()=>rows.size,dispose(){for(const row of rows.values())row.node.remove();rows.clear();root.remove();}};
}
