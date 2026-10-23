import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shouldPeekPlaybackPanel} from '../src/mobilePanelState.mjs';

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
  assert.match(styles,/\.panel:not\(\.sheet-peek\):has\(\.route-field input:not\(:placeholder-shown\)/);
});
