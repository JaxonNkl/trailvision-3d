import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {APP_VERSION} from '../src/appVersion.mjs';
import {toGpx} from '../src/routing.mjs';
test('GPX and diagnostic UI obtain the current application version from package metadata',()=>{
 const info=JSON.parse(readFileSync(new URL('../package.json',import.meta.url)));
 assert.equal(APP_VERSION,info.version);
 assert.ok(toGpx([[15,50],[15.01,50.01]]).includes(`creator="TRAILVISION ${info.version}"`));
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.ok(main.includes('RELEASE ${APP_VERSION}'));assert.ok(!main.includes('RELEASE 5.0'));
 const diagnostics=readFileSync(new URL('../src/performancePanel.ts',import.meta.url),'utf8');assert.match(diagnostics,/version:APP_VERSION/);
});
