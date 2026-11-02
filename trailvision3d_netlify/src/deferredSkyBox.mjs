// Near the ground the daytime atmosphere hides the stars, yet Cesium downloads the
// six star cube-map images (about 0.85 MB) on the first rendered frame, competing
// with terrain and imagery on a slow connection. Hold the existing sky box back
// until start-up has finished, or earlier if the camera rises high enough for stars.
export const STARS_VISIBLE_HEIGHT=150000;

export function deferSkyBox(scene){
 const skyBox=scene.skyBox;
 let restored=!skyBox;
 if(skyBox)scene.skyBox=undefined;
 return {
  get restored(){return restored;},
  restore(){
   if(restored)return false;
   restored=true;scene.skyBox=skyBox;scene.requestRender();
   return true;
  },
  restoreAbove(height){return Number.isFinite(height)&&height>=STARS_VISIBLE_HEIGHT?this.restore():false;},
 };
}
