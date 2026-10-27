import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shouldPeekPlaybackPanel,panelAfterBreakpoint,dismissPanelKeyboard} from '../src/mobilePanelState.mjs';

const atlasUi=readFileSync(new URL('../src/atlasUi.ts',import.meta.url),'utf8');
const styles=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');

test('mobile route activation collapses the route chooser and desktop stays unchanged',()=>{
  for(const region of ['karkonosze-izery','tatry','bieszczady','swiss-alps']){
    assert.equal(shouldPeekPlaybackPanel('playback',true),true,region);
    assert.equal(shouldPeekPlaybackPanel('plan',true),false,region);
    assert.equal(shouldPeekPlaybackPanel('discover',true),false,region);
    assert.equal(shouldPeekPlaybackPanel('playback',false),false,region);
  }
  assert.match(atlasUi,/shouldPeekPlaybackPanel\(next,matchMedia\('\(max-width:700px\)'\)\.matches\)\)sheet\(false\)/);
  assert.match(styles,/\.panel:not\(\.sheet-peek\):not\(\.plan-sheet-summary\):has\(\.route-field input:not\(:placeholder-shown\)/);
});

test('breakpoint changes preserve expanded or minimized intent in both directions',()=>{
 for(const expanded of [true,false]){
  const desktop=panelAfterBreakpoint(false,expanded),mobile=panelAfterBreakpoint(true,!desktop.collapsed);
  assert.deepEqual(desktop,{peek:false,collapsed:!expanded});assert.deepEqual(mobile,{peek:!expanded,collapsed:false});
  assert.deepEqual(panelAfterBreakpoint(false,!mobile.peek),desktop);
 }
});
test('closing a panel blurs only its editable field, preserving outside and button focus',()=>{
 let blurred=0;const field={matches:()=>true,blur:()=>blurred++},button={matches:()=>false,blur:()=>blurred++};
 const panel={contains:node=>node===field||node===button};
 dismissPanelKeyboard(panel,{activeElement:field});assert.equal(blurred,1);
 dismissPanelKeyboard(panel,{activeElement:button});dismissPanelKeyboard(panel,{activeElement:{matches:()=>true,blur:()=>blurred++}});dismissPanelKeyboard(panel,{activeElement:null});assert.equal(blurred,1);
});
