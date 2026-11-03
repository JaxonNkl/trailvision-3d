import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createCameraRelease,cameraReturnVisible,CAMERA_RELEASE_DISTANCE} from '../src/cameraRelease.mjs';

const pointer=(id,x,y)=>({pointerId:id,clientX:x,clientY:y});

test('a click or a small jitter keeps the camera following the hiker',()=>{
 let releases=0;const gesture=createCameraRelease({release:()=>releases++});
 gesture.down(pointer(1,100,100));gesture.move(pointer(1,103,104));gesture.up(pointer(1,103,104));
 assert.equal(releases,0);
 gesture.down(pointer(1,200,200));gesture.up(pointer(1,200,200));
 assert.equal(releases,0);
});

test('a drag past the threshold releases the camera once per gesture',()=>{
 let releases=0;const gesture=createCameraRelease({release:()=>releases++});
 gesture.down(pointer(1,100,100));gesture.move(pointer(1,100+CAMERA_RELEASE_DISTANCE,100));
 gesture.move(pointer(1,160,140));gesture.move(pointer(1,220,180));
 assert.equal(releases,1);
 gesture.up(pointer(1,220,180));
 gesture.down(pointer(1,10,10));gesture.move(pointer(1,40,10));
 assert.equal(releases,2,'a new gesture can release again after the camera was re-attached');
});

test('a second finger or the mouse wheel releases immediately',()=>{
 let releases=0;const gesture=createCameraRelease({release:()=>releases++});
 gesture.down(pointer(1,100,100));gesture.down(pointer(2,180,100));
 assert.equal(releases,1);
 gesture.up(pointer(1,100,100));gesture.up(pointer(2,180,100));
 gesture.wheel();assert.equal(releases,2);
 gesture.wheel();assert.equal(releases,3);
});

test('movement of an unknown pointer, such as a hover, is ignored',()=>{
 let releases=0;const gesture=createCameraRelease({release:()=>releases++});
 gesture.move(pointer(7,0,0));gesture.move(pointer(7,500,500));
 assert.equal(releases,0);
});

test('the way back to the hiker is offered only while a detached route is playing',()=>{
 const base={freeCamera:true,workspaceMode:'playback',activeRoute:'plan',playing:true};
 assert.equal(cameraReturnVisible(base),true);
 for(const change of [{freeCamera:false},{workspaceMode:'plan'},{activeRoute:null},{playing:false}])
  assert.equal(cameraReturnVisible({...base,...change}),false);
});

test('the map wires the gesture to releaseCamera and the button to the existing follow action',()=>{
 const source=fs.readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.match(source,/createCameraRelease\(\{release:\(\)=>\{tiltGesture=true;if\(!freeCamera\)releaseCamera\(\);else document\.dispatchEvent\(new Event\("atlas:camera-moved"\)\);\}\}\)/);
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','wheel'])assert.ok(source.includes(`"${type}"`),type);
 assert.doesNotMatch(source,/"pointerdown",\s*\(\)\s*=>\s*\{\s*if \(!freeCamera\) releaseCamera\(\);/,'a bare pointerdown no longer detaches the camera');
 assert.match(source,/cameraReturn\.onclick=\(\)=>\{[^}]*el\("follow"\)\.click\(\)/);
});

test('Panorama returns to the opening view and the two framing buttons show which one set the view',()=>{
 const main=fs.readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 const atlas=fs.readFileSync(new URL('../src/atlasUi.ts',import.meta.url),'utf8');
 assert.match(main,/region:\(\)=>returnToOpeningView\(\)/);
 const back=main.slice(main.indexOf('function returnToOpeningView()'),main.indexOf('\n}\n',main.indexOf('function returnToOpeningView()')));
 assert.match(back,/releaseCamera\(\)[\s\S]*showOpeningView\(\)/);
 for(const id of ['map-fit','map-region'])assert.match(atlas,new RegExp(`id="${id}"[^>]*aria-pressed="false"`));
 assert.match(atlas,/addEventListener\('atlas:camera-moved',\(\)=>pressView\(''\)\)/);
 assert.match(atlas,/options\.region\(\);pressView\('map-region'\)/);
 assert.match(atlas,/options\.overview\(\);pressView\('map-fit'\)/);
 const release=main.slice(main.indexOf('function releaseCamera()'),main.indexOf('\n}\n',main.indexOf('function releaseCamera()')));
 assert.match(release,/atlas:camera-moved/,'zoom, location and other manual camera changes clear the pressed state');
});
