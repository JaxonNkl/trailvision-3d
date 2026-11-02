/** Stable map area: reserve the phone's collapsed card, not its animated height. */
export function playbackViewport({width,height,mobile=false,panelRight=0,toolsBottom=0,bottomInset=160}) {
  width=Math.max(1,width);height=Math.max(1,height);
  const left=mobile?16:Math.min(width*.55,Math.max(16,panelRight+20));
  const right=Math.max(left+1,width-16);
  const top=Math.min(height*.4,Math.max(16,toolsBottom+16));
  const bottom=Math.max(top+1,height-(mobile?bottomInset:24));
  return {width,height,x:(left+right)/2,y:(top+bottom)/2,
    fit:Math.max(width/(right-left),height/(bottom-top))};
}
export function cameraPlaneOffset(frame,range,fovy) {
  const metresPerPixel=2*range*Math.tan(fovy/2)/frame.height;
  return {right:-(frame.x-frame.width/2)*metresPerPixel,
    up:(frame.y-frame.height/2)*metresPerPixel};
}
export const PLAYBACK_INK={line:'#a0f0df',outline:'#10241f',width:9,outlineWidth:3};
