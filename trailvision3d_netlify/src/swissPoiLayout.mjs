// Label anchor is the ground point; the text is drawn above it.
/**
 * @param {{x:number,y:number,w:number,h:number}} label
 * @param {{width:number,height:number,exclusions?:Array<{left:number,right:number,top:number,bottom:number}>}} viewport
 */
export function swissLabelFits({x,y,w,h},{width,height,exclusions=[]}){
 const box={left:x-w/2,right:x+w/2,top:y-h,bottom:y};
 return box.left>=6&&box.right<=width-6&&box.top>=90&&box.bottom<=height-12&&!exclusions.some(r=>box.left<r.right+6&&box.right>r.left-6&&box.top<r.bottom+6&&box.bottom>r.top-6);
}
